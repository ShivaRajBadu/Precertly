import type { Metadata } from "next";
import { can, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { disableUserAction, inviteAction } from "@/app/actions/settings";
import { requireMfaAction, resetLinkAction, resetMfaAction } from "@/app/actions/security";
import { ActionForm, Submit } from "@/components/action-form";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [[practice], team, invites, [usage]] = await Promise.all([
    sql<{ name: string; specialty: string; state: string | null; require_mfa: boolean }[]>`
      select name, specialty, state, require_mfa from practices where id = ${user.practiceId}`,
    sql<{ id: string; name: string; email: string; role: string; can_sign: boolean; disabled_at: Date | null; mfa: boolean }[]>`
      select id, name, email, role, can_sign, disabled_at, totp_enabled_at is not null as mfa from users where practice_id = ${user.practiceId} order by disabled_at nulls first, name`,
    sql<{ email: string; role: string; expires_at: Date }[]>`
      select email, role, expires_at from invites where practice_id = ${user.practiceId} and accepted_at is null and expires_at > now() order by created_at desc`,
    sql<{ cases: number; runs: number }[]>`
      select (select count(*)::int from cases where practice_id = ${user.practiceId} and created_at > date_trunc('month', now())) as cases,
             (select count(*)::int from analysis_runs r join cases c on c.id = r.case_id where c.practice_id = ${user.practiceId} and r.created_at > date_trunc('month', now())) as runs`,
  ]);
  const manage = can(user, "team.manage");

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-extrabold">Settings</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="text-xl font-bold">Practice</h2>
          <dl className="mt-3 grid grid-cols-[8rem_minmax(0,1fr)] gap-y-2 text-[15px]">
            <dt className="text-mute">Name</dt><dd>{practice.name}</dd>
            <dt className="text-mute">Specialty</dt><dd className="capitalize">{practice.specialty.replace("_", " and ")}</dd>
            <dt className="text-mute">State</dt><dd>{practice.state ?? "-"}</dd>
            <dt className="text-mute">This month</dt><dd>{usage.cases} cases · {usage.runs} AI runs</dd>
          </dl>
        </section>

        <section className="card">
          <h2 className="text-xl font-bold">Security</h2>
          <p className="mt-2 text-[15px]">Two-factor sign-in is <b>{practice.require_mfa ? "required" : "optional"}</b> for members. {team.filter((m) => !m.disabled_at && !m.mfa).length} active member(s) haven&apos;t set it up.</p>
          <p className="muted mt-1">Sessions end after 30 minutes without activity. Every view of patient data is in the audit log.</p>
          {user.role === "owner" && (
            <ActionForm action={requireMfaAction} className="mt-4 flex flex-wrap items-center gap-3">
              <label className="flex min-h-11 items-center gap-2 text-[15px]"><input type="checkbox" name="require" defaultChecked={practice.require_mfa} className="size-4" /> Require two-factor sign-in for everyone</label>
              <Submit className="btn-ghost">Save</Submit>
            </ActionForm>
          )}
        </section>
      </div>

      <section className="card">
        <h2 className="text-xl font-bold">Team</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-[15px]">
            <thead className="text-sm text-mute"><tr><th className="py-2 pr-4 font-semibold">Name</th><th className="py-2 pr-4 font-semibold">Email</th><th className="py-2 pr-4 font-semibold">Role</th><th className="py-2 pr-4 font-semibold">Signs letters</th><th className="py-2 pr-4 font-semibold">Two-factor</th><th /></tr></thead>
            <tbody>
              {team.map((m) => (
                <tr key={m.id} className={`border-t border-line ${m.disabled_at ? "opacity-50" : ""}`}>
                  <td className="py-2 pr-4">{m.name}</td>
                  <td className="py-2 pr-4 break-all">{m.email}</td>
                  <td className="py-2 pr-4 capitalize">{m.role}{m.disabled_at ? " (removed)" : ""}</td>
                  <td className="py-2 pr-4">{m.can_sign ? "Yes" : "No"}</td>
                  <td className="py-2 pr-4">{m.mfa ? "On" : <span className="text-amber-700">Off</span>}</td>
                  <td className="py-2 text-right">
                    {manage && !m.disabled_at && m.id !== user.id && (m.role !== "owner" || user.role === "owner") && (
                      <div className="flex flex-wrap justify-end gap-2">
                        <ActionForm action={resetLinkAction} hidden={{ userId: m.id }} okAsCopy okLabel="Password reset link (valid 24 hours). Send it to them directly:"><Submit className="btn-ghost min-h-9 text-sm">Reset password</Submit></ActionForm>
                        {m.role !== "owner" && m.mfa && <ActionForm action={resetMfaAction} hidden={{ userId: m.id }}><Submit className="btn-ghost min-h-9 text-sm">Reset two-factor</Submit></ActionForm>}
                        {m.role !== "owner" && <ActionForm action={disableUserAction} hidden={{ userId: m.id }}><Submit className="btn-ghost min-h-9 text-sm">Remove access</Submit></ActionForm>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {invites.length > 0 && <p className="muted mt-3">Pending invitations: {invites.map((i) => `${i.email} (${i.role})`).join(", ")}</p>}
        {manage && (
          <ActionForm action={inviteAction} okAsCopy okLabel="Invitation link (valid 7 days). Send it to your colleague:" className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end">
            <div>
              <label className="label" htmlFor="inv-email">Invite by email</label>
              <input className="input" id="inv-email" name="email" type="email" required />
            </div>
            <div>
              <label className="label" htmlFor="inv-role">Role</label>
              <select className="input" id="inv-role" name="role" defaultValue="coordinator">
                <option value="coordinator">PA coordinator</option>
                <option value="clinician">Clinician (signs)</option>
                <option value="manager">Practice manager</option>
              </select>
            </div>
            <Submit pendingText="Creating…">Create invite</Submit>
          </ActionForm>
        )}
      </section>
    </div>
  );
}
