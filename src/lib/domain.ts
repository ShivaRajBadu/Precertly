// Pure business rules. No I/O here, so everything is unit-tested in domain.test.ts.

export type EvidenceStatus = "met" | "not_met" | "unclear" | "not_applicable";

export type Criterion = {
  id: string;
  text: string;
  /** Criteria sharing a group are alternatives: at least one must be met. */
  group?: string;
  /** Conditional criteria apply only in some situations (e.g. repeat injections). */
  conditional?: boolean;
};

export type Citation = { document_id: string; page: number; quote: string; verified: boolean };

export type CriterionResult = { criterion_id: string; status: EvidenceStatus };

export type CaseStatus =
  | "draft" | "needs_info" | "ready_for_review" | "signed" | "submitted"
  | "approved" | "denied" | "appeal_signed" | "appeal_submitted" | "closed";

// ---------- Criteria evaluation ----------

export function evaluateCriteria(criteria: Criterion[], results: CriterionResult[]) {
  const byId = new Map(results.map((r) => [r.criterion_id, r.status]));
  const gaps: string[] = [];
  const groups = new Map<string, Criterion[]>();
  for (const c of criteria) {
    if (c.group) {
      groups.set(c.group, [...(groups.get(c.group) ?? []), c]);
      continue;
    }
    const s = byId.get(c.id) ?? "unclear";
    if (s === "met") continue;
    if (s === "not_applicable" && c.conditional) continue;
    gaps.push(c.id);
  }
  for (const members of groups.values()) {
    const anyMet = members.some((m) => byId.get(m.id) === "met");
    if (!anyMet) gaps.push(...members.map((m) => m.id));
  }
  return { allMet: gaps.length === 0, gaps };
}

// ---------- Quote verification (guards against hallucinated evidence) ----------

export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^a-z0-9%./:'"-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A quote is verified only if it appears (after normalising whitespace and punctuation) on the cited page.
 *  Quotes containing an ellipsis are checked fragment by fragment, in order. */
export function verifyQuote(quote: string, pageText: string): boolean {
  const page = normalizeText(pageText);
  const fragments = quote
    .split(/\.\.\.|…/)
    .map(normalizeText)
    .filter((f) => f.length > 0);
  if (fragments.length === 0) return false;
  if (fragments.join(" ").length < 8) return false; // too short to be meaningful evidence
  let from = 0;
  for (const f of fragments) {
    const at = page.indexOf(f, from);
    if (at === -1) return false;
    from = at + f.length;
  }
  return true;
}

/** A criterion can only stay "met" if at least one of its citations was verified against the chart. */
export function reconcileStatus(status: EvidenceStatus, citations: Citation[]): EvidenceStatus {
  if (status === "met" && !citations.some((c) => c.verified)) return "unclear";
  return status;
}

// ---------- Letters ----------

const PLACEHOLDER = /\[\[NEEDS INPUT:([^\]]*)\]\]/g;

export function findPlaceholders(body: string): string[] {
  return [...body.matchAll(PLACEHOLDER)].map((m) => m[1].trim());
}

// ---------- Deadlines ----------
// CMS-0057-F (effective Jan 1, 2026) requires impacted payers (Medicare Advantage, Medicaid, CHIP,
// QHPs on the federal exchanges) to decide within 72 hours for expedited and 7 calendar days for
// standard requests. Commercial and state-regulated plans may differ; we track the federal timeframe.

export function decisionDueAt(submittedAt: Date, urgency: "standard" | "urgent"): Date {
  const hours = urgency === "urgent" ? 72 : 7 * 24;
  return new Date(submittedAt.getTime() + hours * 3600_000);
}

export type DeadlineState = "none" | "ok" | "soon" | "overdue";

export function deadlineState(due: Date | null, now = new Date()): DeadlineState {
  if (!due) return "none";
  const left = due.getTime() - now.getTime();
  if (left < 0) return "overdue";
  if (left < 24 * 3600_000) return "soon";
  return "ok";
}

// ---------- Workflow ----------

const TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
  draft: ["needs_info", "ready_for_review", "closed"],
  needs_info: ["needs_info", "ready_for_review", "closed"],
  ready_for_review: ["needs_info", "ready_for_review", "signed", "closed"],
  signed: ["submitted", "ready_for_review", "needs_info"],
  submitted: ["approved", "denied", "closed"],
  approved: ["closed"],
  denied: ["appeal_signed", "closed"],
  appeal_signed: ["appeal_submitted", "denied"],
  appeal_submitted: ["approved", "denied", "closed"],
  closed: [],
};

export function canTransition(from: CaseStatus, to: CaseStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export const STATUS_LABEL: Record<CaseStatus, string> = {
  draft: "Draft",
  needs_info: "Needs information",
  ready_for_review: "Ready for clinician review",
  signed: "Signed, ready to submit",
  submitted: "Submitted, awaiting decision",
  approved: "Approved",
  denied: "Denied",
  appeal_signed: "Appeal signed",
  appeal_submitted: "Appeal submitted",
  closed: "Closed",
};

export function nextCaseRef(lastNumber: number | null): string {
  return `PA-${(lastNumber ?? 10000) + 1}`;
}
