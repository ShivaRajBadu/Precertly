"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { env } from "@/lib/env";
import { audit } from "@/lib/audit";
import {
  SESSION_COOKIE, destroySession, getPendingMfa, hashPassword, rateLimit, requirePermission, requireUser, validatePassword,
} from "@/lib/auth";
import { decrypt, encrypt, randomToken, sha256 } from "@/lib/crypto";
import { generateSecret, verifyTotp } from "@/lib/totp";
import type { FormState } from "./auth";

const MAX_MFA_FAILURES = 5;

/** Second sign-in step: the code from the authenticator app. */
export async function verifyMfaAction(_: FormState, form: FormData): Promise<FormState> {
  const pending = await getPendingMfa();
  if (!pending) redirect("/login");
  if (!(await rateLimit(`mfa:${pending.userId}`, 10, 15 * 60))) return { error: "Too many attempts. Wait 15 minutes." };
  const [u] = await sql<{ totp_secret_enc: string | null; totp_last_step: string | null }[]>`
    select totp_secret_enc, totp_last_step from users where id = ${pending.userId}`;
  const step = u?.totp_secret_enc
    ? verifyTotp(decrypt(u.totp_secret_enc), String(form.get("code") ?? ""), u.totp_last_step === null ? null : Number(u.totp_last_step))
    : null;
  if (step === null) {
    await audit({ practiceId: pending.practiceId, userId: pending.userId }, "auth.mfa_failed");
    if (pending.failures + 1 >= MAX_MFA_FAILURES) {
      await destroySession();
      redirect("/login");
    }
    await sql`update sessions set mfa_failures = mfa_failures + 1 where id = ${pending.sessionId}`;
    return { error: "That code didn't match. Use the current 6-digit code from your authenticator app." };
  }
  await sql`update users set totp_last_step = ${step} where id = ${pending.userId}`;
  await sql`update sessions set mfa_pending = false, mfa_failures = 0, last_seen_at = now(),
    expires_at = now() + make_interval(hours => ${env().SESSION_MAX_HOURS}) where id = ${pending.sessionId}`;
  await audit({ practiceId: pending.practiceId, userId: pending.userId }, "auth.mfa_verified");
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/app") ? next : "/app");
}

/** Creates a new secret, held as "pending" until the user proves they scanned it. */
export async function startMfaSetupAction(): Promise<FormState> {
  const user = await requireUser();
  await sql`update users set totp_pending_secret_enc = ${encrypt(generateSecret())} where id = ${user.id}`;
  revalidatePath("/security");
  return { ok: "Scan the code below." };
}

export async function confirmMfaSetupAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const [u] = await sql<{ totp_pending_secret_enc: string | null }[]>`select totp_pending_secret_enc from users where id = ${user.id}`;
  if (!u?.totp_pending_secret_enc) return { error: "Start the setup again." };
  const secret = decrypt(u.totp_pending_secret_enc);
  const step = verifyTotp(secret, String(form.get("code") ?? ""), null);
  if (step === null) return { error: "That code didn't match. Check the time on your phone is set automatically, then try the current code." };
  await sql`update users set totp_secret_enc = ${encrypt(secret)}, totp_pending_secret_enc = null,
    totp_enabled_at = now(), totp_last_step = ${step} where id = ${user.id}`;
  // End every other session so old devices must sign in again with the second factor.
  const current = sha256((await cookies()).get(SESSION_COOKIE)?.value ?? "");
  await sql`delete from sessions where user_id = ${user.id} and id <> ${current}`;
  await audit({ practiceId: user.practiceId, userId: user.id }, "auth.mfa_enabled", "user", user.id);
  redirect("/app");
}

export async function disableMfaAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.practiceRequiresMfa) return { error: "Your practice requires two-factor sign-in." };
  const [u] = await sql<{ totp_secret_enc: string | null }[]>`select totp_secret_enc from users where id = ${user.id}`;
  if (!u?.totp_secret_enc || verifyTotp(decrypt(u.totp_secret_enc), String(form.get("code") ?? ""), null) === null) {
    return { error: "Enter a current code to turn off two-factor sign-in." };
  }
  await sql`update users set totp_secret_enc = null, totp_enabled_at = null, totp_last_step = null where id = ${user.id}`;
  await audit({ practiceId: user.practiceId, userId: user.id }, "auth.mfa_disabled", "user", user.id);
  revalidatePath("/security");
  return { ok: "Two-factor sign-in is off." };
}

export async function requireMfaAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requirePermission("team.manage");
  if (user.role !== "owner") return { error: "Only the practice owner can change this." };
  const on = form.get("require") === "on";
  await sql`update practices set require_mfa = ${on} where id = ${user.practiceId}`;
  await audit({ practiceId: user.practiceId, userId: user.id }, "practice.update", "practice", user.practiceId, { requireMfa: on });
  revalidatePath("/app/settings");
  return { ok: on ? "Every member must use two-factor sign-in." : "Two-factor sign-in is now optional." };
}

/** Without an email provider, managers hand members a one-time reset link (valid 24 hours). */
export async function resetLinkAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requirePermission("team.manage");
  const id = String(form.get("userId"));
  const [target] = await sql<{ id: string; role: string }[]>`select id, role from users where id = ${id} and practice_id = ${user.practiceId} and disabled_at is null`;
  if (!target) return { error: "User not found." };
  if (target.role === "owner" && user.role !== "owner") return { error: "Only the owner can reset the owner's password." };
  const token = randomToken();
  await sql`insert into password_resets (token_hash, user_id, created_by, expires_at) values (${sha256(token)}, ${id}, ${user.id}, now() + interval '24 hours')`;
  await audit({ practiceId: user.practiceId, userId: user.id }, "user.reset_link", "user", id);
  return { ok: `${env().APP_URL}/reset/${token}` };
}

export async function resetMfaAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requirePermission("team.manage");
  const id = String(form.get("userId"));
  if (id === user.id) return { error: "Use your own security page to change your two-factor device." };
  const res = await sql`update users set totp_secret_enc = null, totp_pending_secret_enc = null, totp_enabled_at = null, totp_last_step = null
    where id = ${id} and practice_id = ${user.practiceId} and role <> 'owner'`;
  if (res.count === 0) return { error: "User not found, or is the owner." };
  await sql`delete from sessions where user_id = ${id}`;
  await audit({ practiceId: user.practiceId, userId: user.id }, "user.mfa_reset", "user", id);
  revalidatePath("/app/settings");
  return { ok: "Two-factor reset. They'll set it up again at next sign-in." };
}

export async function resetPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  const pwError = validatePassword(password);
  if (pwError) return { error: pwError };
  const [r] = await sql<{ user_id: string; practice_id: string }[]>`
    select r.user_id, u.practice_id from password_resets r join users u on u.id = r.user_id
    where r.token_hash = ${sha256(token)} and r.used_at is null and r.expires_at > now() and u.disabled_at is null`;
  if (!r) return { error: "This link has expired or was already used. Ask your practice manager for a new one." };
  const hash = await hashPassword(password);
  await sql.begin(async (tx) => {
    await tx`update users set password_hash = ${hash}, failed_logins = 0, locked_until = null where id = ${r.user_id}`;
    await tx`update password_resets set used_at = now() where token_hash = ${sha256(token)}`;
    await tx`delete from sessions where user_id = ${r.user_id}`;
  });
  await audit({ practiceId: r.practice_id, userId: r.user_id }, "auth.password_reset", "user", r.user_id);
  redirect("/login?reset=1");
}
