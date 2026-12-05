import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { caseCounts, listCases } from "@/lib/cases";
import { deadlineState } from "@/lib/domain";
import { DeadlineChip, StatusBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Queue" };

export default async function QueuePage({ searchParams }: { searchParams: Promise<{ view?: string; q?: string }> }) {
  const user = await requireUser();
  const { view, q } = await searchParams;
  const [all, counts] = await Promise.all([listCases(user, view === "all" ? "all" : "open"), caseCounts(user)]);
  const needle = (q ?? "").toLowerCase().trim();
  const cases = needle ? all.filter((c) => [c.patientName, c.ref, c.cptCode, c.payerName, c.serviceDesc].some((v) => v.toLowerCase().includes(needle))) : all;
  const overdue = all.filter((c) => deadlineState(c.decisionDueAt) === "overdue").length;

  const tiles = [
    { label: "Need information", n: counts.needs_info ?? 0, tone: "text-amber-700" },
    { label: "Ready for clinician review", n: counts.ready_for_review ?? 0, tone: "text-cobalt" },
    { label: "Awaiting payer decision", n: (counts.submitted ?? 0) + (counts.appeal_submitted ?? 0), tone: "text-violet-700" },
    { label: "Denied, appeal possible", n: counts.denied ?? 0, tone: "text-red-700" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold">Prior auth queue</h1>
          <p className="muted mt-1">{overdue > 0 ? `${overdue} case${overdue > 1 ? "s are" : " is"} past the payer's decision deadline. Call the payer.` : "Sorted by payer decision deadline."}</p>
        </div>
        <Link href="/app/cases/new" className="btn-primary">New case</Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="card">
            <div className={`font-display text-4xl font-extrabold ${t.tone}`}>{t.n}</div>
            <div className="muted mt-1">{t.label}</div>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden p-0">
        <form className="flex flex-wrap items-center gap-3 border-b border-line p-4" role="search">
          <input className="input max-w-sm" name="q" defaultValue={q} placeholder="Search patient, case, CPT or payer" aria-label="Search cases" />
          <select className="input w-auto" name="view" defaultValue={view ?? "open"} aria-label="Which cases">
            <option value="open">Open cases</option>
            <option value="all">All cases</option>
          </select>
          <button className="btn-ghost">Apply</button>
        </form>
        {cases.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-lg font-semibold">No cases here yet.</p>
            <p className="muted mt-1">Create a case, upload the chart, and Precertly will check it against the payer&apos;s criteria.</p>
            <Link href="/app/cases/new" className="btn-blue mt-4">Create the first case</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[15px]">
              <thead className="bg-soft text-sm text-mute">
                <tr>
                  <th className="px-4 py-3 font-semibold">Case</th>
                  <th className="px-4 py-3 font-semibold">Patient</th>
                  <th className="px-4 py-3 font-semibold">Service</th>
                  <th className="px-4 py-3 font-semibold">Payer</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Decision due</th>
                </tr>
              </thead>
              <tbody>
                {cases.map((c) => (
                  <tr key={c.id} className="border-t border-line hover:bg-soft/60">
                    <td className="px-4 py-3 font-semibold"><Link className="text-cobalt underline-offset-2 hover:underline" href={`/app/cases/${c.id}`}>{c.ref}</Link>{c.urgency === "urgent" && <span className="ml-2 rounded bg-stamp px-1.5 py-0.5 text-xs text-white">Urgent</span>}</td>
                    <td className="px-4 py-3">{c.patientName}</td>
                    <td className="px-4 py-3"><span className="font-semibold">{c.cptCode}</span> <span className="muted">{c.serviceDesc}</span>{c.gaps > 0 && c.status === "needs_info" && <div className="text-xs text-amber-800">{c.gaps} item{c.gaps > 1 ? "s" : ""} missing</div>}</td>
                    <td className="px-4 py-3">{c.payerName}</td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3"><DeadlineChip due={c.decisionDueAt} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
