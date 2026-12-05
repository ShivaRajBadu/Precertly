import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { sql } from "@/lib/db";
import { fmtDateTime } from "@/components/ui";

export const metadata: Metadata = { title: "Audit log" };

export default async function AuditPage() {
  const user = await requirePermission("audit.view");
  const rows = await sql<{ id: string; created_at: Date; action: string; entity: string | null; entity_id: string | null; ip: string | null; name: string | null }[]>`
    select a.id, a.created_at, a.action, a.entity, a.entity_id, a.ip, u.name
    from audit_log a left join users u on u.id = a.user_id
    where a.practice_id = ${user.practiceId} order by a.created_at desc limit 500`;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-extrabold">Audit log</h1>
        <p className="muted mt-1">Every view of patient data, upload, AI run, signature and submission. Latest 500 events; the full log is retained for six years.</p>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-[15px]">
          <thead className="bg-soft text-sm text-mute"><tr><th className="px-4 py-3 font-semibold">When</th><th className="px-4 py-3 font-semibold">Who</th><th className="px-4 py-3 font-semibold">Action</th><th className="px-4 py-3 font-semibold">Record</th><th className="px-4 py-3 font-semibold">IP</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="whitespace-nowrap px-4 py-2">{fmtDateTime(r.created_at)}</td>
                <td className="px-4 py-2">{r.name ?? "System"}</td>
                <td className="px-4 py-2 font-mono text-sm">{r.action}</td>
                <td className="px-4 py-2 text-sm text-mute">{r.entity}{r.entity_id ? ` ${r.entity_id.slice(0, 8)}` : ""}</td>
                <td className="px-4 py-2 text-sm text-mute">{r.ip ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
