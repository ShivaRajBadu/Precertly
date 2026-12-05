import Link from "next/link";
import type { Metadata } from "next";
import QRCode from "qrcode";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { decrypt } from "@/lib/crypto";
import { otpauthUri } from "@/lib/totp";
import { confirmMfaSetupAction, disableMfaAction, startMfaSetupAction } from "@/app/actions/security";
import { logout } from "@/app/actions/auth";
import { ActionForm, Submit } from "@/components/action-form";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Two-factor sign-in" };

export default async function SecurityPage() {
  const user = await requireUser();
  const [u] = await sql<{ totp_pending_secret_enc: string | null; totp_enabled_at: Date | null }[]>`
    select totp_pending_secret_enc, totp_enabled_at from users where id = ${user.id}`;
  const pending = u.totp_pending_secret_enc ? decrypt(u.totp_pending_secret_enc) : null;
  const qr = pending ? await QRCode.toString(otpauthUri(pending, user.email), { type: "svg", margin: 1, width: 220 }) : null;
  const forced = user.practiceRequiresMfa && !user.mfaEnabled;

  return (
    <main className="min-h-screen bg-soft">
      <header className="bg-cobalt-deep px-4 py-3 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Logo light href={forced ? "/security" : "/app"} />
          <form action={logout}><button className="rounded-md px-3 py-2 text-sm hover:bg-white/10">Sign out</button></form>
        </div>
      </header>
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        <div>
          <h1 className="text-4xl font-extrabold">Two-factor sign-in</h1>
          <p className="muted mt-2 max-w-[60ch]">
            {forced
              ? `${user.practiceName} requires a second step at sign-in to protect patient information. Set it up once; it takes about a minute.`
              : "A code from your phone at each sign-in keeps patient information safe even if a password leaks."}
          </p>
        </div>

        {user.mfaEnabled ? (
          <section className="card space-y-4">
            <p className="text-[15px]"><b className="text-ok">On.</b> Enabled {u.totp_enabled_at ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(u.totp_enabled_at) : ""}. To move to a new phone, ask your practice manager to reset it, then set it up again.</p>
            {!user.practiceRequiresMfa && (
              <ActionForm action={disableMfaAction} className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="label" htmlFor="off-code">Current code</label>
                  <input className="input w-40 font-mono" id="off-code" name="code" inputMode="numeric" maxLength={7} required />
                </div>
                <Submit className="btn-ghost">Turn off</Submit>
              </ActionForm>
            )}
            <Link href="/app" className="btn-blue">Back to the queue</Link>
          </section>
        ) : !pending ? (
          <section className="card space-y-3">
            <p className="text-[15px]">You&apos;ll need an authenticator app such as Google Authenticator, Microsoft Authenticator, 1Password or Authy.</p>
            <ActionForm action={startMfaSetupAction} showOk={false}><Submit className="btn-primary">Set up two-factor sign-in</Submit></ActionForm>
          </section>
        ) : (
          <section className="card grid gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
            <div>
              <div className="rounded-lg border border-line bg-white p-2" dangerouslySetInnerHTML={{ __html: qr! }} aria-label="QR code for your authenticator app" />
              <p className="muted mt-2 break-all">Can&apos;t scan? Enter this key: <span className="font-mono text-ink">{pending.match(/.{1,4}/g)!.join(" ")}</span></p>
            </div>
            <div>
              <ol className="list-decimal space-y-2 pl-5 text-[15px]">
                <li>Open your authenticator app and add an account.</li>
                <li>Scan the QR code, or type the key.</li>
                <li>Enter the 6-digit code it shows.</li>
              </ol>
              <ActionForm action={confirmMfaSetupAction} className="mt-4 flex flex-wrap items-end gap-3">
                <div>
                  <label className="label" htmlFor="code">6-digit code</label>
                  <input className="input w-44 text-center font-mono text-xl tracking-[0.3em]" id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required />
                </div>
                <Submit className="btn-primary" pendingText="Checking…">Turn on</Submit>
              </ActionForm>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
