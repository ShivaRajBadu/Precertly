"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sql } from "@/lib/db";
import { env } from "@/lib/env";
import { audit } from "@/lib/audit";
import { createSession, destroySession, getUser, hashPassword, rateLimit, validatePassword, verifyLogin } from "@/lib/auth";
import { sha256 } from "@/lib/crypto";

export type FormState = { error?: string; ok?: string } | undefined;

async function clientInfo() {
  const h = await headers();
  return { ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null, ua: h.get("user-agent") };
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").toLowerCase().trim();
  const password = String(form.get("password") ?? "");
  const { ip, ua } = await clientInfo();
  if (!(await rateLimit(`login:${ip ?? "unknown"}`, 20, 15 * 60))) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const res = await verifyLogin(email, password);
  if (!res.ok) {
    await audit({}, res.reason === "locked" ? "auth.locked" : "auth.login_failed", "user", undefined, { emailHash: sha256(email).slice(0, 16) });
    return { error: res.reason === "locked" ? "This account is locked for 15 minutes after repeated failed sign-ins." : "Email or password is incorrect." };
  }
  const next = String(form.get("next") ?? "");
  if (res.mfa) {
    await createSession(res.userId, ip, ua, true);
    redirect(`/login/verify${next.startsWith("/app") ? `?next=${encodeURIComponent(next)}` : ""}`);
  }
  await createSession(res.userId, ip, ua);
  await audit({ practiceId: res.practiceId, userId: res.userId }, "auth.login");
  redirect(next.startsWith("/app") ? next : "/app");
}

export async function logout() {
  const user = await getUser();
  if (user) await audit({ practiceId: user.practiceId, userId: user.id }, "auth.logout");
  await destroySession();
  redirect("/login");
}

const SignupSchema = z.object({
  practice: z.string().trim().min(2).max(120),
  specialty: z.enum(["orthopedics", "spine_pain", "wound_care", "imaging", "other"]),
  state: z.string().trim().length(2),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  password: z.string(),
  clinician: z.enum(["yes", "no"]),
  baa: z.literal("on"),
});

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  if (env().ALLOW_SIGNUP !== "true") return { error: "Sign-up is by invitation during the pilot." };
  const { ip, ua } = await clientInfo();
  if (!(await rateLimit(`signup:${ip ?? "unknown"}`, 5, 3600))) return { error: "Too many sign-ups from this network. Try again later." };
  const parsed = SignupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { error: field === "baa" ? "You must accept the Business Associate Agreement to continue." : `Check the ${String(field)} field.` };
  }
  const d = parsed.data;
  const pwError = validatePassword(d.password);
  if (pwError) return { error: pwError };
  const [exists] = await sql`select 1 from users where email = ${d.email}`;
  if (exists) return { error: "An account with this email already exists. Sign in instead." };
  const hash = await hashPassword(d.password);
  const { userId, practiceId } = await sql.begin(async (tx) => {
    const [p] = await tx<{ id: string }[]>`insert into practices (name, specialty, state) values (${d.practice}, ${d.specialty}, ${d.state.toUpperCase()}) returning id`;
    const [u] = await tx<{ id: string }[]>`
      insert into users (practice_id, email, name, password_hash, role, can_sign)
      values (${p.id}, ${d.email}, ${d.name}, ${hash}, 'owner', ${d.clinician === "yes"}) returning id`;
    return { userId: u.id, practiceId: p.id };
  });
  await audit({ practiceId, userId }, "auth.signup", "practice", practiceId, { baaAcceptedVersion: "2026-12" });
  await createSession(userId, ip, ua);
  redirect("/app");
}

export async function acceptInvite(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (name.length < 2) return { error: "Enter your full name." };
  const pwError = validatePassword(password);
  if (pwError) return { error: pwError };
  const [inv] = await sql<{ practice_id: string; email: string; role: string; can_sign: boolean }[]>`
    select practice_id, email, role, can_sign from invites
    where token_hash = ${sha256(token)} and accepted_at is null and expires_at > now()`;
  if (!inv) return { error: "This invitation has expired or was already used. Ask your practice manager for a new one." };
  const [exists] = await sql`select 1 from users where email = ${inv.email}`;
  if (exists) return { error: "An account with this email already exists." };
  const hash = await hashPassword(password);
  const userId = await sql.begin(async (tx) => {
    const [u] = await tx<{ id: string }[]>`
      insert into users (practice_id, email, name, password_hash, role, can_sign)
      values (${inv.practice_id}, ${inv.email}, ${name}, ${hash}, ${inv.role}, ${inv.can_sign}) returning id`;
    await tx`update invites set accepted_at = now() where token_hash = ${sha256(token)}`;
    return u.id;
  });
  await audit({ practiceId: inv.practice_id, userId }, "user.join", "user", userId);
  const { ip, ua } = await clientInfo();
  await createSession(userId, ip, ua);
  redirect("/app");
}
