import { headers } from "next/headers";
import { sql } from "./db";

export type AuditAction =
  | "auth.login" | "auth.login_failed" | "auth.logout" | "auth.signup" | "auth.locked"
  | "auth.mfa_verified" | "auth.mfa_failed" | "auth.mfa_enabled" | "auth.mfa_disabled" | "auth.password_reset"
  | "user.reset_link" | "user.mfa_reset" | "practice.update"
  | "user.invite" | "user.join" | "user.disable"
  | "patient.create" | "case.create" | "case.view" | "case.packet" | "case.update" | "case.decision"
  | "document.upload" | "document.view"
  | "ai.evidence" | "ai.letter" | "ai.ocr"
  | "evidence.override"
  | "letter.edit" | "letter.sign"
  | "submission.create" | "submission.update";

type Who = { practiceId?: string | null; userId?: string | null };

// Never put PHI in `meta`: store ids and counts only.
export async function audit(who: Who, action: AuditAction, entity?: string, entityId?: string, meta: Record<string, unknown> = {}) {
  let ip: string | null = null;
  try {
    const h = await headers();
    ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  } catch {
    // Called outside a request (scripts, webhooks without headers).
  }
  await sql`
    insert into audit_log (practice_id, user_id, action, entity, entity_id, ip, meta)
    values (${who.practiceId ?? null}, ${who.userId ?? null}, ${action}, ${entity ?? null}, ${entityId ?? null}, ${ip}, ${sql.json(meta as never)})`;
}
