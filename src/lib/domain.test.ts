import { describe, expect, it } from "vitest";
import {
  canTransition, deadlineState, decisionDueAt, evaluateCriteria, findPlaceholders,
  nextCaseRef, reconcileStatus, verifyQuote, type Criterion,
} from "./domain";

const criteria: Criterion[] = [
  { id: "radicular", text: "Radicular pain" },
  { id: "pt", text: "Failed PT", group: "conservative" },
  { id: "meds", text: "Failed meds", group: "conservative" },
  { id: "repeat", text: "Prior relief >= 50%", conditional: true },
];

describe("evaluateCriteria", () => {
  it("passes when required are met, one of a group is met, and conditional is N/A", () => {
    const r = evaluateCriteria(criteria, [
      { criterion_id: "radicular", status: "met" },
      { criterion_id: "pt", status: "not_met" },
      { criterion_id: "meds", status: "met" },
      { criterion_id: "repeat", status: "not_applicable" },
    ]);
    expect(r).toEqual({ allMet: true, gaps: [] });
  });

  it("reports missing required and unmet groups", () => {
    const r = evaluateCriteria(criteria, [{ criterion_id: "radicular", status: "unclear" }]);
    expect(r.allMet).toBe(false);
    expect(r.gaps).toEqual(["radicular", "repeat", "pt", "meds"]);
  });

  it("does not let N/A excuse a non-conditional criterion", () => {
    const r = evaluateCriteria([{ id: "a", text: "A" }], [{ criterion_id: "a", status: "not_applicable" }]);
    expect(r.gaps).toEqual(["a"]);
  });
});

describe("verifyQuote", () => {
  const page = "Assessment:  Patient reports   radicular pain down the left leg for 14 weeks.\nCompleted 8 weeks of PT.";
  it("matches despite whitespace and case differences", () => {
    expect(verifyQuote("radicular pain down the LEFT leg for 14 weeks", page)).toBe(true);
  });
  it("matches ellipsis fragments in order", () => {
    expect(verifyQuote("radicular pain ... 8 weeks of PT", page)).toBe(true);
    expect(verifyQuote("8 weeks of PT ... radicular pain", page)).toBe(false);
  });
  it("rejects invented text and tiny quotes", () => {
    expect(verifyQuote("failed epidural injection in 2024", page)).toBe(false);
    expect(verifyQuote("PT", page)).toBe(false);
  });
  it("tolerates smart quotes and dashes", () => {
    expect(verifyQuote("pain — left", "pain - left side")).toBe(true);
  });
});

describe("reconcileStatus", () => {
  it("downgrades met without a verified citation", () => {
    expect(reconcileStatus("met", [{ document_id: "d", page: 1, quote: "x", verified: false }])).toBe("unclear");
    expect(reconcileStatus("met", [{ document_id: "d", page: 1, quote: "x", verified: true }])).toBe("met");
    expect(reconcileStatus("not_met", [])).toBe("not_met");
  });
});

describe("letters", () => {
  it("finds placeholders", () => {
    expect(findPlaceholders("Dear [[NEEDS INPUT: reviewer name]], see [[NEEDS INPUT:BMI]]")).toEqual(["reviewer name", "BMI"]);
    expect(findPlaceholders("All done.")).toEqual([]);
  });
});

describe("deadlines", () => {
  const t = new Date("2026-12-01T12:00:00Z");
  it("uses 72h for urgent and 7 days for standard", () => {
    expect(decisionDueAt(t, "urgent").toISOString()).toBe("2026-12-04T12:00:00.000Z");
    expect(decisionDueAt(t, "standard").toISOString()).toBe("2026-12-08T12:00:00.000Z");
  });
  it("classifies deadline state", () => {
    expect(deadlineState(null, t)).toBe("none");
    expect(deadlineState(new Date("2026-12-01T11:00:00Z"), t)).toBe("overdue");
    expect(deadlineState(new Date("2026-12-01T20:00:00Z"), t)).toBe("soon");
    expect(deadlineState(new Date("2026-12-05T20:00:00Z"), t)).toBe("ok");
  });
});

describe("workflow", () => {
  it("only allows valid transitions", () => {
    expect(canTransition("ready_for_review", "signed")).toBe(true);
    expect(canTransition("draft", "submitted")).toBe(false);
    expect(canTransition("denied", "appeal_signed")).toBe(true);
    expect(canTransition("closed", "draft")).toBe(false);
  });
  it("generates case refs", () => {
    expect(nextCaseRef(null)).toBe("PA-10001");
    expect(nextCaseRef(10417)).toBe("PA-10418");
  });
});
