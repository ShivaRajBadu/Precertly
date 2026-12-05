import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getPendingMfa } from "@/lib/auth";
import { verifyMfaAction } from "@/app/actions/security";
import { ActionForm, Submit } from "@/components/action-form";
import { AuthShell } from "@/components/logo";

export const metadata: Metadata = { title: "Two-factor sign-in" };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (!(await getPendingMfa())) redirect("/login");
  const { next } = await searchParams;
  return (
    <AuthShell title="Enter your code">
      <p className="muted mb-4">Open your authenticator app and enter the 6-digit code for Precertly.</p>
      <ActionForm action={verifyMfaAction} hidden={{ next: next ?? "" }} className="space-y-4">
        <div>
          <label className="label" htmlFor="code">Authentication code</label>
          <input className="input text-center font-mono text-2xl tracking-[0.4em]" id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus />
        </div>
        <Submit className="btn-blue w-full" pendingText="Checking…">Verify</Submit>
      </ActionForm>
      <p className="muted mt-6">Lost your phone? Ask your practice manager to reset your two-factor sign-in.</p>
    </AuthShell>
  );
}
