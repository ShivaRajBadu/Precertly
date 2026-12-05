import type { Metadata } from "next";
import { sql } from "@/lib/db";
import { sha256 } from "@/lib/crypto";
import { resetPasswordAction } from "@/app/actions/security";
import { ActionForm, Submit } from "@/components/action-form";
import { AuthShell } from "@/components/logo";

export const metadata: Metadata = { title: "Reset password" };

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [r] = await sql<{ email: string }[]>`
    select u.email from password_resets r join users u on u.id = r.user_id
    where r.token_hash = ${sha256(token)} and r.used_at is null and r.expires_at > now() and u.disabled_at is null`;
  if (!r) return <AuthShell title="Link expired"><p className="muted">This reset link has expired or was already used. Ask your practice manager for a new one.</p></AuthShell>;
  return (
    <AuthShell title="Choose a new password">
      <p className="muted mb-4">For {r.email}. All other sessions will be signed out.</p>
      <ActionForm action={resetPasswordAction} hidden={{ token }} className="space-y-4">
        <div>
          <label className="label" htmlFor="password">New password</label>
          <input className="input" id="password" name="password" type="password" minLength={12} required autoComplete="new-password" />
          <p className="muted mt-1">At least 12 characters, with letters and a number.</p>
        </div>
        <Submit className="btn-primary w-full">Save password</Submit>
      </ActionForm>
    </AuthShell>
  );
}
