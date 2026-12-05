// End-to-end workflow against a real Postgres (DATABASE_URL), with Claude mocked.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "127.0.0.1" }),
  cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }),
}));
vi.mock("next/navigation", () => ({ redirect: () => { throw new Error("redirect"); } }));

const ai = vi.hoisted(() => ({
  extractEvidence: vi.fn(),
  draftLetter: vi.fn(),
  transcribePdf: vi.fn(),
}));
vi.mock("./ai", async (orig) => ({ ...(await orig<typeof import("./ai")>()), ...ai }));

const run = Boolean(process.env.DATABASE_URL && process.env.PHI_ENCRYPTION_KEY);

describe.skipIf(!run)("prior auth workflow", async () => {
  const { sql } = await import("./db");
  const cases = await import("./cases");
  type User = import("./auth").SessionUser;
  let owner: User, coordinator: User, outsider: User, caseId: string;

  async function makePractice(name: string, role: "owner" | "coordinator", canSign: boolean): Promise<User> {
    const [p] = await sql<{ id: string }[]>`insert into practices (name) values (${name}) returning id`;
    const email = `${role}-${Math.random().toString(36).slice(2)}@test.local`;
    const [u] = await sql<{ id: string }[]>`insert into users (practice_id, email, name, password_hash, role, can_sign)
      values (${p.id}, ${email}, ${name + " " + role}, 'x', ${role}, ${canSign}) returning id`;
    return { id: u.id, practiceId: p.id, practiceName: name, plan: "trial", email, name, role, canSign, mfaEnabled: true, practiceRequiresMfa: true };
  }

  beforeAll(async () => {
    owner = await makePractice("Test Ortho", "owner", true);
    const [u] = await sql<{ id: string }[]>`insert into users (practice_id, email, name, password_hash, role, can_sign)
      values (${owner.practiceId}, ${"coord-" + Date.now() + "@test.local"}, 'Coord', 'x', 'coordinator', false) returning id`;
    coordinator = { ...owner, id: u.id, role: "coordinator", canSign: false };
    outsider = await makePractice("Other Clinic", "owner", true);
  });

  afterAll(async () => {
    await sql`delete from cases where practice_id in (${owner.practiceId}, ${outsider.practiceId})`;
    await sql`delete from practices where id in (${owner.practiceId}, ${outsider.practiceId})`;
  });

  it("creates a case and matches the baseline policy by CPT", async () => {
    caseId = await cases.createCase(owner, {
      patientName: "Jane Synthetic", patientDob: "1960-01-01", memberId: "M123", payerId: "sample-ma",
      cptCode: "62323", icd10: ["M54.16"], serviceDesc: "Lumbar ESI", urgency: "standard", orderingUserId: owner.id,
    });
    const c = await cases.getCase(owner, caseId);
    expect(c?.policy?.title).toBe("Lumbar epidural steroid injection");
    expect(c?.ref).toMatch(/^PA-\d+$/);
    expect(c?.patient.name).toBe("Jane Synthetic");
    const [raw] = await sql<{ name_enc: string }[]>`select name_enc from patients p join cases c on c.patient_id = p.id where c.id = ${caseId}`;
    expect(raw.name_enc).not.toContain("Jane"); // PHI is encrypted at rest
  });

  it("isolates tenants", async () => {
    expect(await cases.getCase(outsider, caseId)).toBeNull();
    await expect(cases.runEvidence(outsider, caseId)).rejects.toThrow("Case not found");
  });

  it("uploads chart text and stores it encrypted per page", async () => {
    const text = "Patient has radicular pain down the left leg for 14 weeks.\fCompleted 8 weeks of physical therapy without relief.";
    await cases.addDocument(owner, caseId, new File([text], "note.txt", { type: "text/plain" }));
    const c = await cases.getCase(owner, caseId);
    expect(c?.documents).toHaveLength(1);
    expect(c?.documents[0].page_count).toBe(2);
    await expect(cases.addDocument(owner, caseId, new File(["x"], "evil.exe", { type: "application/x-msdownload" }))).rejects.toThrow("PDF");
  });

  it("keeps only verified quotes and downgrades unsupported 'met'", async () => {
    const c = await cases.getCase(owner, caseId);
    const docId = c!.documents[0].id;
    ai.extractEvidence.mockResolvedValueOnce({
      model: "mock", usage: { input_tokens: 1, output_tokens: 1 },
      output: {
        auth_required: "yes", summary: "Supports ESI except imaging.", missing_items: ["MRI report"],
        criteria: c!.policy!.criteria.map((cr) => cr.id === "radicular"
          ? { criterion_id: cr.id, status: "met", rationale: "Documented.", citations: [{ document_id: docId, page: 1, quote: "radicular pain down the left leg" }] }
          : cr.id === "pt"
            ? { criterion_id: cr.id, status: "met", rationale: "Invented.", citations: [{ document_id: docId, page: 2, quote: "twelve weeks of chiropractic care" }] }
            : { criterion_id: cr.id, status: "not_met", rationale: "Not found.", citations: [] }),
      },
    });
    await cases.runEvidence(owner, caseId);
    const after = await cases.getCase(owner, caseId);
    const byId = Object.fromEntries(after!.evidence.map((e) => [e.criterionId, e]));
    expect(byId.radicular.status).toBe("met");
    expect(byId.radicular.citations[0].verified).toBe(true);
    expect(byId.pt.status).toBe("unclear");       // hallucinated quote rejected
    expect(byId.pt.citations).toHaveLength(0);
    expect(after!.status).toBe("needs_info");
    expect(after!.missingItems).toEqual(["MRI report"]);
  });

  it("blocks signing with placeholders or without rights, then signs and submits", async () => {
    ai.draftLetter.mockResolvedValueOnce({ model: "mock", usage: { input_tokens: 1, output_tokens: 1 }, text: "Dear reviewer,\n[[NEEDS INPUT: MRI date]]\nSincerely" });
    await cases.generateLetter(owner, caseId, "necessity");
    let c = await cases.getCase(owner, caseId);
    const letter = c!.letters[0];
    await expect(cases.signLetter(owner, caseId, letter.id, true)).rejects.toThrow("missing item");
    await cases.saveLetter(owner, caseId, letter.id, "Dear reviewer,\nMRI 10/22/2026 shows stenosis.\nSincerely");
    await expect(cases.signLetter(coordinator, caseId, letter.id, true)).rejects.toThrow("signing rights");
    await expect(cases.signLetter(owner, caseId, letter.id, false)).rejects.toThrow("Confirm");

    // Evidence still has gaps, so the case is needs_info; the clinician overrides after reviewing the MRI.
    for (const e of c!.evidence.filter((x) => x.status !== "met")) await cases.overrideEvidence(owner, caseId, e.id, "met");
    expect((await cases.getCase(owner, caseId))!.status).toBe("ready_for_review");
    await expect(cases.runEvidence(owner, caseId)).rejects.toThrow(); // a failed AI run surfaces an error...
    expect((await cases.getCase(owner, caseId))!.evidence.every((e) => e.status === "met" || e.status === "not_applicable" || e.overridden)).toBe(true); // ...and keeps the reviewed evidence

    await cases.signLetter(owner, caseId, letter.id, true);
    await expect(cases.saveLetter(owner, caseId, letter.id, "tamper")).rejects.toThrow("Signed letters");
    await cases.submitCase(owner, caseId, "portal_manual", undefined, "PORTAL-123");
    c = await cases.getCase(owner, caseId);
    expect(c!.status).toBe("submitted");
    expect(c!.decisionDueAt!.getTime() - c!.submittedAt!.getTime()).toBe(7 * 24 * 3600_000);
  });

  it("records a denial and drafts an appeal", async () => {
    await cases.recordDecision(owner, caseId, "denied", "DN-9", "Insufficient conservative therapy.");
    ai.draftLetter.mockResolvedValueOnce({ model: "mock", usage: { input_tokens: 1, output_tokens: 1 }, text: "Appeal letter body." });
    await cases.generateLetter(owner, caseId, "appeal");
    const c = await cases.getCase(owner, caseId);
    expect(c!.status).toBe("denied");
    expect(c!.letters.find((l) => l.kind === "appeal")?.body).toBe("Appeal letter body.");
    const call = ai.draftLetter.mock.calls.at(-1)![0];
    expect(call.denialReason).toBe("Insufficient conservative therapy.");
  });

  it("assembles chunked uploads and rejects incomplete ones", async () => {
    const id = await cases.createCase(owner, {
      patientName: "Chunk Synthetic", patientDob: "1970-02-02", memberId: "", payerId: "sample-ppo",
      cptCode: "29881", icd10: [], serviceDesc: "Knee scope", urgency: "standard", orderingUserId: null,
    });
    const text = Buffer.from("Knee locks weekly.\fMRI shows a medial meniscus tear.");
    const parts = [text.subarray(0, 10), text.subarray(10, 30), text.subarray(30)];
    const uploadId = "test-upload-" + Date.now();
    for (const [i, data] of parts.entries()) {
      const done = await cases.addDocumentChunk(owner, id, { uploadId, index: i, total: 3, name: "big.txt", type: "text/plain", data });
      expect(done).toBe(i === 2);
    }
    const c = await cases.getCase(owner, id);
    expect(c!.documents).toHaveLength(1);
    expect(c!.documents[0].page_count).toBe(2);
    const [left] = await sql<{ n: number }[]>`select count(*)::int as n from upload_chunks where upload_id = ${uploadId}`;
    expect(left.n).toBe(0);

    const broken = "test-broken-" + Date.now();
    await cases.addDocumentChunk(owner, id, { uploadId: broken, index: 0, total: 3, name: "x.txt", type: "text/plain", data: parts[0] });
    await expect(cases.addDocumentChunk(owner, id, { uploadId: broken, index: 2, total: 3, name: "x.txt", type: "text/plain", data: parts[2] })).rejects.toThrow("went missing");
    await expect(cases.addDocumentChunk(outsider, id, { uploadId: "test-outsider-0000", index: 0, total: 1, name: "x.txt", type: "text/plain", data: parts[0] })).rejects.toThrow("Case not found");
  });

  it("transcribes scanned PDFs and marks failures", async () => {
    const { PDFDocument } = await import("pdf-lib");
    const blank = await PDFDocument.create();
    blank.addPage([612, 792]);
    const scan = Buffer.from(await blank.save());
    const id = (await cases.listCases(owner, "open")).find((x) => x.serviceDesc === "Knee scope")!.id;

    ai.transcribePdf.mockResolvedValueOnce({ model: "mock", usage: { input_tokens: 1, output_tokens: 1 }, pages: [{ page: 1, text: "Handwritten: knee gives way." }] });
    await cases.addDocument(owner, id, { name: "scan.pdf", type: "application/pdf", data: scan });
    let c = await cases.getCase(owner, id);
    const ok = c!.documents.find((d) => d.filename === "scan.pdf")!;
    expect(ok.status).toBe("ready");
    expect(ok.ocr_used).toBe(true);
    expect(ok.page_count).toBe(1);

    ai.transcribePdf.mockRejectedValueOnce(new Error("boom"));
    await expect(cases.addDocument(owner, id, { name: "bad-scan.pdf", type: "application/pdf", data: scan })).rejects.toThrow("couldn't be transcribed");
    c = await cases.getCase(owner, id);
    expect(c!.documents.find((d) => d.filename === "bad-scan.pdf")!.status).toBe("failed");
    expect(c!.ai.ocr?.error).toContain("couldn't be transcribed");
  });

  it("refuses to start a second run while one is in progress", async () => {
    const [r] = await sql<{ id: string }[]>`insert into analysis_runs (case_id, kind, model, status) values (${caseId}, 'appeal', 'pending', 'running') returning id`;
    await expect(cases.generateLetter(owner, caseId, "appeal")).rejects.toThrow("already running");
    expect((await cases.getCase(owner, caseId))!.busy).toBe(true);
    await sql`delete from analysis_runs where id = ${r.id}`;
  });

  it("builds a submission packet PDF", async () => {
    const { buildPacket } = await import("./packet");
    const { PDFDocument } = await import("pdf-lib");
    const c = await cases.getCase(owner, caseId);
    const packet = await buildPacket(owner, c!);
    expect(Buffer.from(packet.data.subarray(0, 4)).toString()).toBe("%PDF");
    const pdf = await PDFDocument.load(packet.data);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(4); // cover + letter + 2 chart pages
    expect(packet.filename).toMatch(/^PA-\d+-packet\.pdf$/);
  });

  it("writes an audit trail without PHI", async () => {
    const rows = await sql<{ action: string; meta: unknown }[]>`select action, meta from audit_log where practice_id = ${owner.practiceId}`;
    const actions = new Set(rows.map((r) => r.action));
    for (const a of ["case.create", "document.upload", "ai.evidence", "letter.sign", "submission.create", "case.decision", "case.view"]) expect(actions).toContain(a);
    expect(JSON.stringify(rows)).not.toContain("Jane");
  });
});
