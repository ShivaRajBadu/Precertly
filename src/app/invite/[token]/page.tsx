import type { Metadata } from "next";
import { sql } from "@/lib/db";
import { sha256 } from "@/lib/crypto";
import { acceptInvite } from "@/app/actions/auth";
import { ActionForm, Submit } from "@/components/action-form";
import { AuthShell } from "@/components/logo";

export const metadata: Metadata = { title: "Join your practice" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [inv] = await sql<{ email: string; practice: string; role: string }[]>`
    select i.email, p.name as practice, i.role from invites i join practices p on p.id = i.practice_id
    where i.token_hash = ${sha256(token)} and i.accepted_at is null and i.expires_at > now()`;
  if (!inv) {
    return <AuthShell title="Invitation expired"><p className="muted">This link has expired or was already used. Ask your practice manager to send a new one.</p></AuthShell>;
  }
  return (
    <AuthShell title={`Join ${inv.practice}`}>
      <p className="muted mb-4">You were invited as <b>{inv.role}</b> with {inv.email}.</p>
      <ActionForm action={acceptInvite} hidden={{ token }} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input className="input" id="name" name="name" required autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="password">Choose a password</label>
          <input className="input" id="password" name="password" type="password" minLength={12} required autoComplete="new-password" />
        </div>
        <Submit className="btn-primary w-full">Join practice</Submit>
      </ActionForm>
    </AuthShell>
  );
}
