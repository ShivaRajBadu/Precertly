// Calls the configured AI provider with a SYNTHETIC chart to confirm extraction and letters work.
// Usage: npm run ai:smoke   (never put real patient data here)
import { extractEvidence, draftLetter } from "../src/lib/ai";
import { verifyQuote } from "../src/lib/domain";

const pages = [
  { documentId: "doc-1", filename: "ortho_note.txt", page: 1, text: "Orthopedic visit 10/20/2026. 58-year-old with right knee pain for 4 months, mechanical locking and catching episodes weekly. Exam: positive McMurray test, medial joint line tenderness." },
  { documentId: "doc-1", filename: "ortho_note.txt", page: 2, text: "MRI right knee 11/02/2026: complex tear of the posterior horn of the medial meniscus. No advanced osteoarthritis (Kellgren-Lawrence grade 1). Physical therapy 9/1/2026 to 10/15/2026, 6 weeks, without improvement. NSAIDs tried." },
];
const criteria = [
  { id: "c1", text: "Mechanical symptoms (locking, catching, giving way)" },
  { id: "c2", text: "MRI confirms meniscal tear" },
  { id: "c3", text: "At least 4 weeks of failed conservative therapy (PT, NSAIDs or injection)" },
  { id: "c4", text: "No advanced osteoarthritis (Kellgren-Lawrence grade 3-4)" },
];

const t0 = Date.now();
const ev = await extractEvidence({
  payerName: "Sample PPO", policyTitle: "Knee arthroscopy with meniscectomy", policyVersion: "sample", criteria,
  cptCode: "29881", icd10: ["S83.241A"], serviceDesc: "Right knee arthroscopic medial meniscectomy", pages,
});
console.log(`evidence (${ev.model}, ${((Date.now() - t0) / 1000).toFixed(1)}s, ${ev.usage.input_tokens}+${ev.usage.output_tokens} tokens)`);
for (const c of ev.output.criteria) {
  const ok = c.citations.filter((q) => { const p = pages.find((x) => x.documentId === q.document_id && x.page === q.page); return p && verifyQuote(q.quote, p.text); }).length;
  console.log(`  ${c.criterion_id}: ${c.status}  (${ok}/${c.citations.length} quotes verified)`);
}
console.log("  summary:", ev.output.summary);

const t1 = Date.now();
const letter = await draftLetter({
  kind: "necessity", practiceName: "Demo Orthopedics", payerName: "Sample PPO", patientName: "Test Patient", patientDob: "1968-03-14",
  memberId: null, cptCode: "29881", icd10: ["S83.241A"], serviceDesc: "Right knee arthroscopic medial meniscectomy", clinicianName: null,
  policyTitle: "Knee arthroscopy with meniscectomy",
  evidence: ev.output.criteria.map((c) => ({ criterion: criteria.find((x) => x.id === c.criterion_id)?.text ?? c.criterion_id, status: c.status, rationale: c.rationale,
    citations: c.citations.map((q) => ({ filename: "ortho_note.txt", page: q.page, quote: q.quote })) })),
});
console.log(`letter (${letter.model}, ${((Date.now() - t1) / 1000).toFixed(1)}s): ${letter.text.split(/\s+/).length} words, ${(letter.text.match(/\[\[NEEDS INPUT/g) ?? []).length} NEEDS INPUT placeholders`);
console.log(letter.text.slice(0, 400) + "…");
