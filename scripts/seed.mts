// Seeds reference data (payers, baseline criteria) and, outside production, a demo practice
// with synthetic patients. Usage: npm run db:seed   (SEED_DEMO=false to skip the demo practice)
import postgres from "postgres";
import bcrypt from "bcryptjs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { encrypt, sha256 } from "../src/lib/crypto";

// Use the direct (unpooled) connection for schema changes and bulk writes.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const sql = postgres(url, { max: 1, ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : "require" });

// Generic sample payers. Replace with real payers and their published PA fax numbers / FHIR endpoints.
const PAYERS = [
  { id: "sample-ma", name: "Sample Medicare Advantage Plan", lob: "medicare_advantage", fax: "(555) 010-2001" },
  { id: "sample-ppo", name: "Sample Commercial PPO", lob: "commercial", fax: "(555) 010-2002" },
  { id: "sample-mco", name: "Sample Medicaid Managed Care", lob: "medicaid", fax: "(555) 010-2003" },
  { id: "medicare-wiser", name: "Traditional Medicare (WISeR states)", lob: "medicare", fax: null },
];

// Baseline criteria distilled from common payer policy themes. NOT a payer's policy:
// load each payer's published criteria (with source_url) before relying on these.
const POLICIES = [
  {
    title: "Lumbar epidural steroid injection", cpt: ["62321", "62322", "62323", "64483", "64484"],
    criteria: [
      { id: "radicular", text: "Radicular pain in a dermatomal distribution, with the onset and duration documented" },
      { id: "duration", text: "Symptoms present for at least 4 weeks" },
      { id: "pt", text: "At least 4 weeks of physical therapy or a home exercise program, with response documented", group: "conservative" },
      { id: "meds", text: "Trial of NSAIDs or other oral medications, unless contraindicated", group: "conservative" },
      { id: "imaging", text: "MRI or CT findings consistent with the symptoms (e.g. disc herniation or foraminal stenosis at the treated level)" },
      { id: "function", text: "Pain severity (e.g. 0-10 score) or functional limitation documented" },
      { id: "repeat", text: "For a repeat injection: at least 50% relief lasting at least 6 weeks after the prior injection", conditional: true },
    ],
  },
  {
    title: "Knee arthroscopy with meniscectomy", cpt: ["29880", "29881"],
    criteria: [
      { id: "mech", text: "Mechanical symptoms such as locking, catching or giving way" },
      { id: "exam", text: "Physical exam findings consistent with a meniscal tear (e.g. joint line tenderness, positive McMurray)" },
      { id: "mri", text: "MRI confirming a meniscal tear" },
      { id: "conservative", text: "At least 6 weeks of conservative treatment (PT, NSAIDs, activity modification), unless the knee is locked" },
      { id: "oa", text: "No advanced osteoarthritis on imaging (Kellgren-Lawrence grade below 3)" },
    ],
  },
  {
    title: "Lumbar spine MRI", cpt: ["72148", "72149", "72158"],
    criteria: [
      { id: "red_flags", text: "Red flag present: suspected cauda equina, malignancy, infection, fracture or progressive neurological deficit", group: "indication" },
      { id: "failed_6wk", text: "Low back pain for at least 6 weeks despite conservative treatment", group: "indication" },
      { id: "surgical", text: "Pre-procedural planning for injection or surgery", group: "indication" },
      { id: "exam", text: "Neurological exam documented" },
    ],
  },
  {
    title: "Spinal cord stimulator trial", cpt: ["63650", "63655"],
    criteria: [
      { id: "chronic", text: "Chronic neuropathic pain for at least 6 months" },
      { id: "failed", text: "Failure of conservative treatment, including medications and physical therapy" },
      { id: "psych", text: "Psychological evaluation clearing the patient for the procedure" },
      { id: "surgery", text: "Patient is not a candidate for, or has failed, corrective surgery" },
      { id: "substance", text: "No active untreated substance use disorder" },
    ],
  },
  {
    title: "Skin substitute for chronic ulcer", cpt: ["15271", "15272", "15273", "15275"],
    criteria: [
      { id: "ulcer_type", text: "Diabetic foot ulcer or venous leg ulcer, with location and size documented" },
      { id: "standard_care", text: "At least 4 weeks of standard wound care with less than 50% reduction in wound area" },
      { id: "circulation", text: "Adequate arterial circulation documented (e.g. ABI of 0.65 or greater)" },
      { id: "offload", text: "Offloading (DFU) or compression (VLU) in place" },
      { id: "infection", text: "No active infection or osteomyelitis at the wound" },
    ],
  },
];

const CHART = [
  `CLINIC VISIT NOTE - 11/18/2026
Chief complaint: Low back pain radiating to the left leg.
HPI: 67-year-old with radicular pain down the left leg into the lateral calf and dorsum of the foot, L5 distribution, onset approximately 14 weeks ago after lifting. Pain 7/10 at worst, worse with sitting. Difficulty walking more than one block.
Treatment to date: Completed 8 weeks of physical therapy (2x/week) with minimal improvement. Naproxen 500 mg BID for 6 weeks with partial relief; gabapentin 300 mg TID started 10/01/2026.
Exam: Positive straight leg raise on the left at 40 degrees. Decreased sensation over the left L5 dermatome. Strength 5/5 except EHL 4+/5 left. Reflexes symmetric.
Assessment: Lumbar radiculopathy, left L5 (M54.16). Foraminal stenosis L4-L5 (M48.061).
Plan: Left L4-L5 transforaminal epidural steroid injection. No prior spinal injections.`,
  `MRI LUMBAR SPINE WITHOUT CONTRAST - 10/22/2026
Findings: At L4-L5 there is a left foraminal disc protrusion with moderate to severe left foraminal stenosis and contact of the exiting left L4 nerve root. Mild facet arthropathy. No fracture.
Impression: Left L4-L5 foraminal disc protrusion with moderate to severe left foraminal stenosis.`,
];

async function main() {
  for (const p of PAYERS) {
    await sql`insert into payers (id, name, line_of_business, pa_fax) values (${p.id}, ${p.name}, ${p.lob}, ${p.fax})
      on conflict (id) do update set name = excluded.name, line_of_business = excluded.line_of_business, pa_fax = excluded.pa_fax`;
  }
  for (const p of POLICIES) {
    const [exists] = await sql`select id from policies where title = ${p.title} and payer_id is null`;
    if (exists) {
      await sql`update policies set cpt_codes = ${p.cpt}, criteria = ${sql.json(p.criteria)} where id = ${exists.id}`;
    } else {
      await sql`insert into policies (payer_id, title, cpt_codes, version, criteria, is_sample)
        values (null, ${p.title}, ${p.cpt}, '2026.12-baseline', ${sql.json(p.criteria)}, true)`;
    }
  }
  console.log(`seeded ${PAYERS.length} payers, ${POLICIES.length} baseline policies`);

  // Demo practice only on local databases: never put demo accounts in Neon or any shared database.
  const local = /@(localhost|127\.0\.0\.1|db)[:/]/.test(url!);
  if (!local || process.env.NODE_ENV === "production" || process.env.SEED_DEMO === "false") return;
  const [existing] = await sql`select id from users where email = 'demo@precertly.test'`;
  if (existing) { console.log("demo practice already exists"); return; }

  const hash = await bcrypt.hash("demo-password-2026", 12);
  const [practice] = await sql`insert into practices (name, specialty, state) values ('Lone Star Spine & Pain (demo)', 'spine_pain', 'TX') returning id`;
  const [owner] = await sql`insert into users (practice_id, email, name, password_hash, role, can_sign, npi)
    values (${practice.id}, 'demo@precertly.test', 'Dr. Lena Moreno', ${hash}, 'owner', true, '1234567893') returning id`;
  await sql`insert into users (practice_id, email, name, password_hash, role, can_sign)
    values (${practice.id}, 'coordinator@precertly.test', 'Sam Ortiz', ${hash}, 'coordinator', false)`;
  const [patient] = await sql`insert into patients (practice_id, name_enc, dob_enc, member_id_enc)
    values (${practice.id}, ${encrypt("John Testpatient")}, ${encrypt("1959-03-14")}, ${encrypt("XMA000112233")}) returning id`;
  const [policy] = await sql`select id from policies where '64483' = any(cpt_codes) limit 1`;
  const [c] = await sql`insert into cases (practice_id, ref, patient_id, payer_id, policy_id, cpt_code, icd10_codes, service_desc, ordering_user_id, created_by, auth_required)
    values (${practice.id}, 'PA-10001', ${patient.id}, 'sample-ma', ${policy.id}, '64483', ${["M54.16", "M48.061"]},
            'Left L4-L5 transforaminal epidural steroid injection', ${owner.id}, ${owner.id}, 'yes') returning id`;
  const pages = CHART;
  const body = pages.join("\f");
  const key = `${practice.id}/demo-chart.txt`;
  const dir = process.env.STORAGE_LOCAL_DIR ?? "./.data/uploads";
  await mkdir(path.join(dir, practice.id), { recursive: true });
  await writeFile(path.join(dir, key), body, { mode: 0o600 });
  const [doc] = await sql`insert into documents (case_id, practice_id, filename, mime, size_bytes, sha256, storage_key, page_count, uploaded_by)
    values (${c.id}, ${practice.id}, 'visit-note-and-mri.txt', 'text/plain', ${Buffer.byteLength(body)}, ${sha256(body)}, ${key}, ${pages.length}, ${owner.id}) returning id`;
  for (const [i, text] of pages.entries()) {
    await sql`insert into document_pages (document_id, page_no, text_enc) values (${doc.id}, ${i + 1}, ${encrypt(text)})`;
  }
  console.log("demo practice: demo@precertly.test / demo-password-2026 (all patient data is synthetic)");
}

await main();
await sql.end();
