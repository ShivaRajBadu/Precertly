"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { env } from "@/lib/env";
import { audit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { randomToken, sha256 } from "@/lib/crypto";
import type { FormState } from "./auth";

const Invite = z.object({
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(["manager", "coordinator", "clinician"]),
  canSign: z.enum(["on"]).optional(),
});

/** Creates a 7-day invite link. Until transactional email is configured, the manager shares it directly. */
export async function inviteAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requirePermission("team.manage");
  const parsed = Invite.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Enter a valid email and role." };
  const [exists] = await sql`select 1 from users where email = ${parsed.data.email}`;
  if (exists) return { error: "That email already has an account." };
  const token = randomToken();
  await sql`insert into invites (token_hash, practice_id, email, role, can_sign, invited_by, expires_at)
    values (${sha256(token)}, ${user.practiceId}, ${parsed.data.email}, ${parsed.data.role},
            ${parsed.data.role === "clinician" || parsed.data.canSign === "on"}, ${user.id}, now() + interval '7 days')`;
  await audit({ practiceId: user.practiceId, userId: user.id }, "user.invite", "invite", undefined, { role: parsed.data.role });
  revalidatePath("/app/settings");
  return { ok: `${env().APP_URL}/invite/${token}` };
}

export async function disableUserAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requirePermission("team.manage");
  const id = String(form.get("userId"));
  if (id === user.id) return { error: "You can't disable your own account." };
  const res = await sql`update users set disabled_at = now() where id = ${id} and practice_id = ${user.practiceId} and role <> 'owner'`;
  if (res.count === 0) return { error: "User not found, or is the practice owner." };
  await sql`delete from sessions where user_id = ${id}`;
  await audit({ practiceId: user.practiceId, userId: user.id }, "user.disable", "user", id);
  revalidatePath("/app/settings");
  return { ok: "Access removed and sessions ended." };
}
