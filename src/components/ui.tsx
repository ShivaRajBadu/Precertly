import { deadlineState, STATUS_LABEL, type CaseStatus } from "@/lib/domain";

const STATUS_STYLE: Record<CaseStatus, string> = {
  draft: "bg-slate-100 text-slate-700",
  needs_info: "bg-amber-100 text-amber-900",
  ready_for_review: "bg-blue-100 text-blue-900",
  signed: "bg-indigo-100 text-indigo-900",
  submitted: "bg-violet-100 text-violet-900",
  approved: "bg-emerald-100 text-emerald-900",
  denied: "bg-red-100 text-red-900",
  appeal_signed: "bg-indigo-100 text-indigo-900",
  appeal_submitted: "bg-violet-100 text-violet-900",
  closed: "bg-slate-100 text-slate-600",
};

export function StatusBadge({ status }: { status: CaseStatus }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
export const fmtDate = (d: Date) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(d);
export const fmtDateTime = (d: Date) => fmt.format(d);

export function DeadlineChip({ due }: { due: Date | null }) {
  const s = deadlineState(due);
  if (s === "none" || !due) return <span className="muted">-</span>;
  const cls = s === "overdue" ? "text-red-700 font-semibold" : s === "soon" ? "text-amber-700 font-semibold" : "text-ink";
  return <span className={`whitespace-nowrap ${cls}`}>{s === "overdue" ? "Overdue · " : ""}{fmt.format(due)}</span>;
}

export function EvidenceDot({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    met: ["bg-ok", "Met"],
    not_met: ["bg-red-600", "Not met"],
    unclear: ["bg-amber-500", "Unclear"],
    not_applicable: ["bg-slate-400", "N/A"],
  };
  const [c, label] = map[status] ?? map.unclear;
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold"><span className={`size-2.5 rounded-full ${c}`} />{label}</span>;
}
