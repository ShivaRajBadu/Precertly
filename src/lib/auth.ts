import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "./db";
import { env } from "./env";
import { randomToken, sha256 } from "./crypto";

export const SESSION_COOKIE = "pc_session";
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
let dummyHash: string | undefined;

export type Role = "owner" | "manager" | "coordinator" | "clinician";

export type SessionUser = {
  id: string;
  practiceId: string;
  practiceName: string;
  plan: string;
  email: string;
  name: string;
  role: Role;
  canSign: boolean;
  mfaEnabled: boolean;
  practiceRequiresMfa: boolean;
};

export const PERMISSIONS = {
  "case.edit": ["owner", "manager", "coordinator", "clinician"],
  "letter.sign": ["owner", "clinician", "manager", "coordinator"], // also requires users.can_sign
  "team.manage": ["owner", "manager"],
  "audit.view": ["owner", "manager"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(user: Pick<SessionUser, "role" | "canSign">, permission: Permission): boolean {
  if (permission === "letter.sign" && !user.canSign) return false;
  return (PERMISSIONS[permission] as readonly Role[]).includes(user.role);
}

export function validatePassword(pw: string): string | null {
  if (pw.length < 12) return "Use at least 12 characters.";
  if (!/[a-z]/i.test(pw) || !/[0-9]/.test(pw)) return "Use letters and at least one number.";
  return null;
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}

export async function verifyLogin(email: string, password: string):
  Promise<{ ok: true; userId: string; practiceId: string; mfa: boolean } | { ok: false; reason: "invalid" | "locked" }> {
  const [user] = await sql<{ id: string; practice_id: string; password_hash: string; failed_logins: number; locked_until: Date | null; disabled_at: Date | null; totp_enabled_at: Date | null }[]>`
    select id, practice_id, password_hash, failed_logins, locked_until, disabled_at, totp_enabled_at from users where email = ${email.toLowerCase().trim()}`;
  if (!user || user.disabled_at) {
    dummyHash ??= await bcrypt.hash("not-a-real-password", 12);
    await bcrypt.compare(password, dummyHash); // equalise timing so unknown emails aren't detectable
    return { ok: false, reason: "invalid" };
  }
  if (user.locked_until && user.locked_until > new Date()) return { ok: false, reason: "locked" };
  const good = await bcrypt.compare(password, user.password_hash);
  if (!good) {
    const failed = user.failed_logins + 1;
    const lock = failed >= MAX_FAILED_LOGINS;
    await sql`update users set failed_logins = ${lock ? 0 : failed},
      locked_until = ${lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null} where id = ${user.id}`;
    return { ok: false, reason: lock ? "locked" : "invalid" };
  }
  await sql`update users set failed_logins = 0, locked_until = null where id = ${user.id}`;
  return { ok: true, userId: user.id, practiceId: user.practice_id, mfa: Boolean(user.totp_enabled_at) };
}

export async function createSession(userId: string, ip: string | null, userAgent: string | null, mfaPending = false) {
  const token = randomToken();
  const expires = new Date(Date.now() + env().SESSION_MAX_HOURS * 3600_000);
  await sql`insert into sessions (id, user_id, expires_at, ip, user_agent, mfa_pending)
    values (${sha256(token)}, ${userId}, ${mfaPending ? new Date(Date.now() + 10 * 60_000) : expires}, ${ip}, ${userAgent?.slice(0, 300) ?? null}, ${mfaPending})`;
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env().NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await sql`delete from sessions where id = ${sha256(token)}`;
  jar.delete(SESSION_COOKIE);
}

type SessionRow = {
  session_id: string; user_id: string; practice_id: string; practice_name: string; plan: string; email: string; name: string;
  role: Role; can_sign: boolean; last_seen_at: Date; expires_at: Date; disabled_at: Date | null;
  mfa_pending: boolean; mfa_failures: number; totp_enabled_at: Date | null; require_mfa: boolean;
};

async function loadSession(): Promise<SessionRow | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const id = sha256(token);
  const idleCutoff = new Date(Date.now() - env().SESSION_IDLE_MINUTES * 60_000);
  const [row] = await sql<SessionRow[]>`
    select s.id as session_id, s.user_id, u.practice_id, p.name as practice_name, p.plan, u.email, u.name, u.role, u.can_sign,
           s.last_seen_at, s.expires_at, u.disabled_at, s.mfa_pending, s.mfa_failures, u.totp_enabled_at, p.require_mfa
    from sessions s join users u on u.id = s.user_id join practices p on p.id = u.practice_id
    where s.id = ${id}`;
  if (!row || row.disabled_at || row.expires_at < new Date() || row.last_seen_at < idleCutoff) {
    if (row) await sql`delete from sessions where id = ${id}`;
    return null;
  }
  return row;
}

/** Returns the signed-in user, enforcing absolute and idle session timeouts and completed two-factor sign-in. */
export async function getUser(): Promise<SessionUser | null> {
  const row = await loadSession();
  if (!row || row.mfa_pending) return null;
  // Slide the idle window at most once a minute to limit writes.
  if (Date.now() - row.last_seen_at.getTime() > 60_000) {
    await sql`update sessions set last_seen_at = now() where id = ${row.session_id}`;
  }
  return {
    id: row.user_id, practiceId: row.practice_id, practiceName: row.practice_name, plan: row.plan,
    email: row.email, name: row.name, role: row.role, canSign: row.can_sign,
    mfaEnabled: Boolean(row.totp_enabled_at), practiceRequiresMfa: row.require_mfa,
  };
}

/** A session that passed the password step and is waiting for its two-factor code. */
export async function getPendingMfa(): Promise<{ sessionId: string; userId: string; practiceId: string; failures: number } | null> {
  const row = await loadSession();
  if (!row || !row.mfa_pending) return null;
  return { sessionId: row.session_id, userId: row.user_id, practiceId: row.practice_id, failures: row.mfa_failures };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/** Like requireUser, but sends members of practices that require two-factor to set it up first. */
export async function requireUserWithMfa(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.practiceRequiresMfa && !user.mfaEnabled) redirect("/security");
  return user;
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireUser();
  if (user.practiceRequiresMfa && !user.mfaEnabled) throw new Error("You don't have permission to do that until two-factor sign-in is set up.");
  if (!can(user, permission)) throw new Error("You don't have permission to do that.");
  return user;
}

/** Fixed-window rate limit stored in Postgres, so it works across instances. */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const [row] = await sql<{ count: number }[]>`
    insert into rate_limits (key, count, window_start) values (${key}, 1, now())
    on conflict (key) do update set
      count = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then 1 else rate_limits.count + 1 end,
      window_start = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then now() else rate_limits.window_start end
    returning count`;
  return row.count <= limit;
}
