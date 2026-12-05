import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { Criterion } from "@/lib/domain";

export const metadata: Metadata = { title: "Policies" };

export default async function PoliciesPage() {
  await requireUser();
  const policies = await sql<{ id: string; title: string; cpt_codes: string[]; version: string; payer: string | null; criteria: Criterion[]; is_sample: boolean; source_url: string | null }[]>`
    select po.id, po.title, po.cpt_codes, po.version, py.name as payer, po.criteria, po.is_sample, po.source_url
    from policies po left join payers py on py.id = po.payer_id order by po.title, py.name nulls first`;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-extrabold">Payer criteria</h1>
        <p className="muted mt-1 max-w-[70ch]">The evidence check compares the chart against these criteria. Baseline criteria apply when a payer has no specific policy loaded. Always confirm against the payer&apos;s current published policy.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {policies.map((p) => (
          <section key={p.id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="text-lg font-bold">{p.title}</h2>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.is_sample ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}>{p.is_sample ? "Baseline, verify" : "Payer published"}</span>
            </div>
            <p className="muted mt-1">{p.payer ?? "All payers"} · CPT {p.cpt_codes.join(", ")} · v{p.version}</p>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-[15px]">
              {p.criteria.map((c) => <li key={c.id}>{c.text}{c.group && <span className="text-mute"> (one of group {c.group})</span>}{c.conditional && <span className="text-mute"> (if applicable)</span>}</li>)}
            </ol>
            {p.source_url && <a className="mt-3 inline-block text-sm text-cobalt underline" href={p.source_url} target="_blank" rel="noreferrer">Source</a>}
          </section>
        ))}
      </div>
    </div>
  );
}
