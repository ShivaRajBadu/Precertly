import { after } from "next/server";
import { sql } from "./db";
import { decrypt, decryptBytes, decryptJson, encrypt, encryptBytes, encryptJson, sha256 } from "./crypto";
import { audit } from "./audit";
import { storage } from "./storage";
import { readPages, ALLOWED_TYPES, MAX_FILE_BYTES } from "./pdf";
import { extractEvidence, draftLetter, transcribePdf, AiError, type ChartPage } from "./ai";
import { sendFax, toE164 } from "./fax";
import {
  canTransition, decisionDueAt, evaluateCriteria, findPlaceholders, nextCaseRef, reconcileStatus, verifyQuote,
  type CaseStatus, type Citation, type Criterion, type EvidenceStatus,
} from "./domain";
import type { SessionUser } from "./auth";
import { can } from "./auth";

// Every query in this file is scoped by practice_id = user.practiceId (tenant isolation).

export class UserError extends Error {}

type RunKind = "evidence" | "letter" | "appeal" | "ocr";
// A run still "running" after this long is treated as failed (the function was stopped).
const RUN_TIMEOUT_SECONDS = 330;

async function startRun(caseId: string, kind: RunKind, userId: string): Promise<string> {
  const [busy] = await sql`select 1 from analysis_runs where case_id = ${caseId} and kind = ${kind} and status = 'running'
    and created_at > now() - make_interval(secs => ${RUN_TIMEOUT_SECONDS})`;
  if (busy) throw new UserError("This is already running. The page updates when it finishes.");
  const [run] = await sql<{ id: string }[]>`
    insert into analysis_runs (case_id, kind, model, status, created_by) values (${caseId}, ${kind}, 'pending', 'running', ${userId}) returning id`;
  return run.id;
}

async function failRun(runId: string, e: unknown, fallback: string): Promise<UserError> {
  const message = e instanceof AiError || e instanceof UserError ? e.message : fallback;
  await sql`update analysis_runs set status = 'failed', error = ${message.slice(0, 300)}, finished_at = now() where id = ${runId}`;
  return new UserError(message);
}

/** Runs work now (tests, scripts) or after the response is sent (the app), so the browser never waits on the model. */
async function dispatch(background: boolean, job: () => Promise<void>) {
  if (!background) return job();
  after(() => job().catch(() => { /* failure is recorded on the run */ }));
}

// ---------------- Reads ----------------

export type CaseListItem = {
  id: string; ref: string; patientName: string; payerName: string; cptCode: string; serviceDesc: string;
  status: CaseStatus; urgency: "standard" | "urgent"; decisionDueAt: Date | null; updatedAt: Date; gaps: number;
};

export async function listCases(user: SessionUser, filter: "open" | "all" = "open"): Promise<CaseListItem[]> {
  const rows = await sql<{
    id: string; ref: string; name_enc: string; payer_name: string; cpt_code: string; service_desc: string;
    status: CaseStatus; urgency: "standard" | "urgent"; decision_due_at: Date | null; updated_at: Date; missing: unknown[];
  }[]>`
    select c.id, c.ref, p.name_enc, py.name as payer_name, c.cpt_code, c.service_desc, c.status, c.urgency,
           c.decision_due_at, c.updated_at, c.missing_items as missing
    from cases c join patients p on p.id = c.patient_id join payers py on py.id = c.payer_id
    where c.practice_id = ${user.practiceId}
      ${filter === "open" ? sql`and c.status not in ('approved', 'closed')` : sql``}
    order by c.decision_due_at asc nulls last, c.updated_at desc
    limit 500`;
  return rows.map((r) => ({
    id: r.id, ref: r.ref, patientName: decrypt(r.name_enc), payerName: r.payer_name, cptCode: r.cpt_code,
    serviceDesc: r.service_desc, status: r.status, urgency: r.urgency, decisionDueAt: r.decision_due_at,
    updatedAt: r.updated_at, gaps: Array.isArray(r.missing) ? r.missing.length : 0,
  }));
}

export async function caseCounts(user: SessionUser) {
  const rows = await sql<{ status: CaseStatus; n: number }[]>`
    select status, count(*)::int as n from cases where practice_id = ${user.practiceId} group by status`;
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<CaseStatus, number>>;
}

export async function getCase(user: SessionUser, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [c] = await sql<{
    id: string; ref: string; status: CaseStatus; urgency: "standard" | "urgent"; auth_required: string;
    cpt_code: string; icd10_codes: string[]; service_desc: string; summary: string | null; missing_items: string[];
    submitted_at: Date | null; decision_due_at: Date | null; decided_at: Date | null; decision_ref: string | null;
    denial_reason: string | null; created_at: Date; updated_at: Date;
    name_enc: string; dob_enc: string; member_id_enc: string | null;
    payer_id: string; payer_name: string; pa_fax: string | null; fhir_pas_endpoint: string | null; portal_url: string | null;
    policy_id: string | null; policy_title: string | null; policy_version: string | null; policy_source: string | null;
    criteria: Criterion[] | null; policy_is_sample: boolean | null;
    ordering_user_id: string | null; ordering_name: string | null;
  }[]>`
    select c.*, p.name_enc, p.dob_enc, p.member_id_enc,
           py.name as payer_name, py.pa_fax, py.fhir_pas_endpoint, py.portal_url,
           po.title as policy_title, po.version as policy_version, po.source_url as policy_source,
           po.criteria, po.is_sample as policy_is_sample, u.name as ordering_name
    from cases c
    join patients p on p.id = c.patient_id
    join payers py on py.id = c.payer_id
    left join policies po on po.id = c.policy_id
    left join users u on u.id = c.ordering_user_id
    where c.id = ${id} and c.practice_id = ${user.practiceId}`;
  if (!c) return null;

  const [documents, evidence, letters, submissions, runs] = await Promise.all([
    sql<{ id: string; filename: string; mime: string; size_bytes: number; page_count: number; ocr_used: boolean; status: "processing" | "ready" | "failed"; error: string | null; created_at: Date }[]>`
      select id, filename, mime, size_bytes, page_count, ocr_used, status, error, created_at from documents
      where case_id = ${id} and practice_id = ${user.practiceId} order by created_at`,
    sql<{ id: string; criterion_id: string; criterion_text: string; status: EvidenceStatus; override_status: EvidenceStatus | null; rationale: string; citations_enc: string }[]>`
      select e.id, e.criterion_id, e.criterion_text, e.status, e.override_status, e.rationale, e.citations_enc
      from evidence e
      where e.case_id = ${id}
        and e.run_id = (select id from analysis_runs where case_id = ${id} and kind = 'evidence' and status = 'done' order by created_at desc limit 1)
      order by e.created_at`,
    sql<{ id: string; kind: "necessity" | "appeal"; body_enc: string; version: number; signed_at: Date | null; signer: string | null; updated_at: Date }[]>`
      select l.id, l.kind, l.body_enc, l.version, l.signed_at, u.name as signer, l.updated_at
      from letters l left join users u on u.id = l.signed_by where l.case_id = ${id} order by l.created_at desc`,
    sql<{ id: string; channel: string; destination: string | null; status: string; external_id: string | null; error: string | null; created_at: Date }[]>`
      select id, channel, destination, status, external_id, error, created_at from submissions where case_id = ${id} order by created_at desc`,
    sql<{ kind: RunKind; status: string; error: string | null; stale: boolean }[]>`
      select distinct on (kind) kind, status, error, created_at < now() - make_interval(secs => ${RUN_TIMEOUT_SECONDS}) as stale
      from analysis_runs where case_id = ${id} order by kind, created_at desc`,
  ]);
  const ai: Partial<Record<RunKind, { running: boolean; error: string | null }>> = {};
  for (const r of runs) {
    const timedOut = r.status === "running" && r.stale;
    ai[r.kind] = {
      running: r.status === "running" && !r.stale,
      error: timedOut ? "This took too long and was stopped. Try again." : r.status === "failed" ? r.error ?? "Something went wrong. Try again." : null,
    };
  }

  await audit({ practiceId: user.practiceId, userId: user.id }, "case.view", "case", id);

  return {
    id: c.id, ref: c.ref, status: c.status, urgency: c.urgency, authRequired: c.auth_required,
    cptCode: c.cpt_code, icd10: c.icd10_codes, serviceDesc: c.service_desc, summary: c.summary,
    missingItems: c.missing_items ?? [], submittedAt: c.submitted_at, decisionDueAt: c.decision_due_at,
    decidedAt: c.decided_at, decisionRef: c.decision_ref, denialReason: c.denial_reason,
    createdAt: c.created_at, updatedAt: c.updated_at,
    patient: { name: decrypt(c.name_enc), dob: decrypt(c.dob_enc), memberId: c.member_id_enc ? decrypt(c.member_id_enc) : null },
    payer: { id: c.payer_id, name: c.payer_name, fax: c.pa_fax, fhir: c.fhir_pas_endpoint, portal: c.portal_url },
    policy: c.policy_id ? { id: c.policy_id, title: c.policy_title!, version: c.policy_version!, source: c.policy_source, criteria: c.criteria ?? [], isSample: Boolean(c.policy_is_sample) } : null,
    orderingName: c.ordering_name,
    documents,
    evidence: evidence.map((e) => ({
      id: e.id, criterionId: e.criterion_id, criterion: e.criterion_text, status: e.override_status ?? e.status,
      aiStatus: e.status, overridden: Boolean(e.override_status), rationale: e.rationale,
      citations: decryptJson<Citation[]>(e.citations_enc),
    })),
    letters: letters.map((l) => ({ id: l.id, kind: l.kind, body: decrypt(l.body_enc), version: l.version, signedAt: l.signed_at, signer: l.signer, updatedAt: l.updated_at })),
    submissions,
    ai,
    busy: Object.values(ai).some((x) => x?.running) || documents.some((d) => d.status === "processing"),
  };
}

export type CaseDetail = NonNullable<Awaited<ReturnType<typeof getCase>>>;

export async function listPayers() {
  return sql<{ id: string; name: string; line_of_business: string }[]>`select id, name, line_of_business from payers order by name`;
}

export async function listClinicians(user: SessionUser) {
  return sql<{ id: string; name: string }[]>`
    select id, name from users where practice_id = ${user.practiceId} and disabled_at is null and (role = 'clinician' or can_sign) order by name`;
}

async function findPolicy(payerId: string, cpt: string) {
  const [p] = await sql<{ id: string }[]>`
    select id from policies where ${cpt} = any(cpt_codes) and (payer_id = ${payerId} or payer_id is null)
    order by (payer_id is null), effective_date desc nulls last limit 1`;
  return p?.id ?? null;
}

// ---------------- Writes ----------------

async function setStatus(caseId: string, practiceId: string, to: CaseStatus) {
  const [c] = await sql<{ status: CaseStatus }[]>`select status from cases where id = ${caseId} and practice_id = ${practiceId} for update`;
  if (!c) throw new UserError("Case not found.");
  if (c.status !== to && !canTransition(c.status, to)) throw new UserError(`A case that is "${c.status}" can't move to "${to}".`);
  await sql`update cases set status = ${to}, updated_at = now() where id = ${caseId}`;
}

export async function createCase(user: SessionUser, input: {
  patientName: string; patientDob: string; memberId: string; payerId: string; cptCode: string;
  icd10: string[]; serviceDesc: string; urgency: "standard" | "urgent"; orderingUserId: string | null;
}) {
  const policyId = await findPolicy(input.payerId, input.cptCode);
  const id = await sql.begin(async (tx) => {
    const [pt] = await tx<{ id: string }[]>`
      insert into patients (practice_id, name_enc, dob_enc, member_id_enc)
      values (${user.practiceId}, ${encrypt(input.patientName)}, ${encrypt(input.patientDob)}, ${input.memberId ? encrypt(input.memberId) : null})
      returning id`;
    await tx`select pg_advisory_xact_lock(hashtext(${user.practiceId}))`;
    const [last] = await tx<{ n: number | null }[]>`
      select max(substring(ref from 4)::int) as n from cases where practice_id = ${user.practiceId}`;
    const [c] = await tx<{ id: string }[]>`
      insert into cases (practice_id, ref, patient_id, payer_id, policy_id, cpt_code, icd10_codes, service_desc, urgency, ordering_user_id, created_by, auth_required)
      values (${user.practiceId}, ${nextCaseRef(last?.n ?? null)}, ${pt.id}, ${input.payerId}, ${policyId}, ${input.cptCode},
              ${input.icd10}, ${input.serviceDesc}, ${input.urgency}, ${input.orderingUserId}, ${user.id}, ${policyId ? "yes" : "unknown"})
      returning id`;
    return c.id;
  });
  await audit({ practiceId: user.practiceId, userId: user.id }, "case.create", "case", id, { policyMatched: Boolean(policyId) });
  return id;
}

export type UploadedFile = { name: string; type: string; data: Buffer };

export async function addDocument(user: SessionUser, caseId: string, file: File | UploadedFile, opts: { background?: boolean } = {}) {
  const f: UploadedFile = file instanceof File ? { name: file.name, type: file.type, data: Buffer.from(await file.arrayBuffer()) } : file;
  if (!ALLOWED_TYPES.includes(f.type as (typeof ALLOWED_TYPES)[number])) throw new UserError("Upload a PDF or plain-text file.");
  if (f.data.length === 0 || f.data.length > MAX_FILE_BYTES) throw new UserError(`Each file must be under ${MAX_FILE_BYTES / 1024 / 1024} MB. Split larger PDFs and upload the parts.`);
  const [c] = await sql`select id from cases where id = ${caseId} and practice_id = ${user.practiceId}`;
  if (!c) throw new UserError("Case not found.");

  const read = await readPages(f.data, f.type);
  if (!read.needsOcr && read.pages.length === 0) throw new UserError("No readable text was found in this file.");

  const ext = f.type === "application/pdf" ? ".pdf" : ".txt";
  const key = await storage().put(user.practiceId, f.data, ext);
  const safeName = f.name.replace(/[^\w .()-]/g, "_").slice(0, 120) || `document${ext}`;
  const [d] = await sql<{ id: string }[]>`
    insert into documents (case_id, practice_id, filename, mime, size_bytes, sha256, storage_key, page_count, ocr_used, status, uploaded_by)
    values (${caseId}, ${user.practiceId}, ${safeName}, ${f.type}, ${f.data.length}, ${sha256(f.data)}, ${key},
            ${read.needsOcr ? 0 : read.pages.length}, ${read.needsOcr}, ${read.needsOcr ? "processing" : "ready"}, ${user.id})
    returning id`;
  if (!read.needsOcr) await savePages(d.id, caseId, read.pages);
  await audit({ practiceId: user.practiceId, userId: user.id }, "document.upload", "document", d.id, { pages: read.pages.length, ocr: read.needsOcr });
  if (!read.needsOcr) return;

  // Scanned PDF: transcribe with the AI model.
  const runId = await startRun(caseId, "ocr", user.id);
  await dispatch(Boolean(opts.background), async () => {
    try {
      const ocr = await transcribePdf(f.data);
      const pages = ocr.pages.sort((a, b) => a.page - b.page).map((p) => p.text).filter((t) => t.trim());
      if (pages.length === 0) throw new UserError("No readable text was found in this scan.");
      await savePages(d.id, caseId, pages);
      await sql`update analysis_runs set status = 'done', model = ${ocr.model}, input_tokens = ${ocr.usage.input_tokens},
        output_tokens = ${ocr.usage.output_tokens}, finished_at = now() where id = ${runId}`;
      await audit({ practiceId: user.practiceId, userId: user.id }, "ai.ocr", "case", caseId, { pages: pages.length });
    } catch (e) {
      const err = await failRun(runId, e, "This looks like a scanned document and it couldn't be transcribed. Try a clearer scan.");
      await sql`update documents set status = 'failed', error = ${err.message} where id = ${d.id}`;
      throw err;
    }
  });
}

async function savePages(documentId: string, caseId: string, pages: string[]) {
  await sql.begin(async (tx) => {
    for (const [i, text] of pages.entries()) {
      await tx`insert into document_pages (document_id, page_no, text_enc) values (${documentId}, ${i + 1}, ${encrypt(text)})`;
    }
    await tx`update documents set page_count = ${pages.length}, status = 'ready', error = null where id = ${documentId}`;
    await tx`update cases set updated_at = now() where id = ${caseId}`;
  });
}

/** One piece of a chunked upload. When the last piece arrives the file is assembled and added. Returns true when complete. */
export async function addDocumentChunk(user: SessionUser, caseId: string, chunk: {
  uploadId: string; index: number; total: number; name: string; type: string; data: Buffer;
}): Promise<boolean> {
  const maxChunks = Math.ceil(MAX_FILE_BYTES / (3 * 1024 * 1024)) + 1;
  if (!/^[\w-]{16,64}$/.test(chunk.uploadId) || chunk.total < 1 || chunk.total > maxChunks || chunk.index < 0 || chunk.index >= chunk.total) {
    throw new UserError("Invalid upload.");
  }
  const [c] = await sql`select id from cases where id = ${caseId} and practice_id = ${user.practiceId}`;
  if (!c) throw new UserError("Case not found.");
  const enc = encryptBytes(chunk.data);
  await sql`insert into upload_chunks (upload_id, idx, practice_id, case_id, iv, tag, data)
    values (${chunk.uploadId}, ${chunk.index}, ${user.practiceId}, ${caseId}, ${enc.iv}, ${enc.tag}, ${enc.data})
    on conflict (upload_id, idx) do nothing`;
  // Clean up abandoned uploads.
  await sql`delete from upload_chunks where created_at < now() - interval '1 hour'`;
  if (chunk.index !== chunk.total - 1) return false;

  const parts = await sql<{ idx: number; iv: Buffer; tag: Buffer; data: Buffer }[]>`
    select idx, iv, tag, data from upload_chunks where upload_id = ${chunk.uploadId} and practice_id = ${user.practiceId} and case_id = ${caseId} order by idx`;
  await sql`delete from upload_chunks where upload_id = ${chunk.uploadId}`;
  if (parts.length !== chunk.total || parts.some((p, i) => p.idx !== i)) throw new UserError("Part of the file went missing. Upload it again.");
  const data = Buffer.concat(parts.map((p) => decryptBytes(p)));
  await addDocument(user, caseId, { name: chunk.name, type: chunk.type, data }, { background: true });
  return true;
}

async function chartPages(caseId: string, practiceId: string): Promise<ChartPage[]> {
  const rows = await sql<{ document_id: string; filename: string; page_no: number; text_enc: string }[]>`
    select dp.document_id, d.filename, dp.page_no, dp.text_enc
    from document_pages dp join documents d on d.id = dp.document_id
    where d.case_id = ${caseId} and d.practice_id = ${practiceId} and d.status = 'ready'
    order by d.created_at, dp.page_no`;
  return rows.map((r) => ({ documentId: r.document_id, filename: r.filename, page: r.page_no, text: decrypt(r.text_enc) }));
}

export async function runEvidence(user: SessionUser, caseId: string, opts: { background?: boolean } = {}) {
  const c = await getCase(user, caseId);
  if (!c) throw new UserError("Case not found.");
  if (!c.policy) throw new UserError("No payer policy matches this CPT code yet. Add one under Policies, or review manually.");
  if (["submitted", "approved", "closed", "appeal_submitted"].includes(c.status)) throw new UserError("This case has already been submitted.");
  const pages = await chartPages(caseId, user.practiceId);
  if (pages.length === 0) throw new UserError("Upload chart documents first.");
  if (c.documents.some((d) => d.status === "processing")) throw new UserError("Wait for scanned documents to finish transcribing.");

  const run = { id: await startRun(caseId, "evidence", user.id) };
  await dispatch(Boolean(opts.background), async () => {
  try {
    const { output, usage, model } = await extractEvidence({
      payerName: c.payer.name, policyTitle: c.policy!.title, policyVersion: c.policy!.version, criteria: c.policy!.criteria,
      cptCode: c.cptCode, icd10: c.icd10, serviceDesc: c.serviceDesc, pages,
    });
    const pageText = new Map(pages.map((p) => [`${p.documentId}:${p.page}`, p.text]));
    const results: { criterion_id: string; status: EvidenceStatus }[] = [];
    await sql.begin(async (tx) => {
      for (const criterion of c.policy!.criteria) {
        const r = output.criteria.find((x) => x.criterion_id === criterion.id);
        const citations: Citation[] = (r?.citations ?? []).map((ci) => ({
          ...ci, verified: verifyQuote(ci.quote, pageText.get(`${ci.document_id}:${ci.page}`) ?? ""),
        }));
        const status = reconcileStatus(r?.status ?? "unclear", citations);
        results.push({ criterion_id: criterion.id, status });
        await tx`insert into evidence (case_id, run_id, criterion_id, criterion_text, status, rationale, citations_enc)
          values (${caseId}, ${run.id}, ${criterion.id}, ${criterion.text}, ${status},
                  ${r?.rationale ?? "The model did not assess this criterion."}, ${encryptJson(citations.filter((x) => x.verified))})`;
      }
      const { allMet } = evaluateCriteria(c.policy!.criteria, results);
      const next: CaseStatus = allMet ? "ready_for_review" : "needs_info";
      await tx`update cases set summary = ${output.summary}, missing_items = ${tx.json(output.missing_items)},
        auth_required = ${output.auth_required}, status = ${["draft", "needs_info", "ready_for_review", "signed"].includes(c.status) ? next : c.status},
        updated_at = now() where id = ${caseId}`;
      await tx`update analysis_runs set status = 'done', model = ${model}, input_tokens = ${usage.input_tokens},
        output_tokens = ${usage.output_tokens}, finished_at = now() where id = ${run.id}`;
    });
    await audit({ practiceId: user.practiceId, userId: user.id }, "ai.evidence", "case", caseId, { criteria: results.length });
  } catch (e) {
    throw await failRun(run.id, e, "The analysis failed. Please try again in a minute.");
  }
  });
}

export async function overrideEvidence(user: SessionUser, caseId: string, evidenceId: string, status: EvidenceStatus | null) {
  const res = await sql`update evidence e set override_status = ${status}, override_by = ${user.id}
    from cases c where e.id = ${evidenceId} and e.case_id = c.id and c.id = ${caseId} and c.practice_id = ${user.practiceId}`;
  if (res.count === 0) throw new UserError("Evidence not found.");
  await audit({ practiceId: user.practiceId, userId: user.id }, "evidence.override", "evidence", evidenceId, { status });
  // Staff review can resolve gaps, so recompute whether the case is ready for clinician review.
  const c = await getCase(user, caseId);
  if (c?.policy && (c.status === "needs_info" || c.status === "ready_for_review")) {
    const { allMet } = evaluateCriteria(c.policy.criteria, c.evidence.map((e) => ({ criterion_id: e.criterionId, status: e.status })));
    const next: CaseStatus = allMet ? "ready_for_review" : "needs_info";
    if (next !== c.status) await sql`update cases set status = ${next}, updated_at = now() where id = ${caseId}`;
  }
}

export async function generateLetter(user: SessionUser, caseId: string, kind: "necessity" | "appeal", opts: { background?: boolean } = {}) {
  const c = await getCase(user, caseId);
  if (!c) throw new UserError("Case not found.");
  if (!c.policy || c.evidence.length === 0) throw new UserError("Run the evidence check first.");
  if (kind === "appeal" && c.status !== "denied") throw new UserError("Appeals can only be drafted for denied cases.");
  const docs = new Map(c.documents.map((d) => [d.id, d.filename]));
  const [practice] = await sql<{ name: string }[]>`select name from practices where id = ${user.practiceId}`;
  const run = { id: await startRun(caseId, kind === "appeal" ? "appeal" : "letter", user.id) };
  await dispatch(Boolean(opts.background), async () => {
  try {
    const { text, usage, model } = await draftLetter({
      kind, practiceName: practice.name, payerName: c.payer.name, patientName: c.patient.name, patientDob: c.patient.dob,
      memberId: c.patient.memberId, cptCode: c.cptCode, icd10: c.icd10, serviceDesc: c.serviceDesc,
      clinicianName: c.orderingName, policyTitle: c.policy!.title, denialReason: c.denialReason, decisionRef: c.decisionRef,
      evidence: c.evidence.map((e) => ({
        criterion: e.criterion, status: e.status, rationale: e.rationale,
        citations: e.citations.map((ci) => ({ filename: docs.get(ci.document_id) ?? "chart", page: ci.page, quote: ci.quote })),
      })),
    });
    const last = c.letters.find((l) => l.kind === kind);
    await sql`insert into letters (case_id, kind, body_enc, version, created_by)
      values (${caseId}, ${kind}, ${encrypt(text)}, ${(last?.version ?? 0) + 1}, ${user.id})`;
    await sql`update analysis_runs set status = 'done', model = ${model}, input_tokens = ${usage.input_tokens},
      output_tokens = ${usage.output_tokens}, finished_at = now() where id = ${run.id}`;
    await audit({ practiceId: user.practiceId, userId: user.id }, "ai.letter", "case", caseId, { kind });
  } catch (e) {
    throw await failRun(run.id, e, "The letter could not be drafted. Please try again.");
  }
  });
}

export async function saveLetter(user: SessionUser, caseId: string, letterId: string, body: string) {
  if (body.length > 20000) throw new UserError("The letter is too long.");
  const res = await sql`update letters l set body_enc = ${encrypt(body)}, updated_at = now()
    from cases c where l.id = ${letterId} and l.case_id = c.id and c.id = ${caseId} and c.practice_id = ${user.practiceId} and l.signed_at is null`;
  if (res.count === 0) throw new UserError("Signed letters can't be edited. Draft a new version instead.");
  await audit({ practiceId: user.practiceId, userId: user.id }, "letter.edit", "letter", letterId);
}

export async function signLetter(user: SessionUser, caseId: string, letterId: string, attestation: boolean) {
  if (!can(user, "letter.sign")) throw new UserError("Only clinicians with signing rights can sign.");
  if (!attestation) throw new UserError("Confirm that you reviewed the letter and the evidence.");
  const c = await getCase(user, caseId);
  const letter = c?.letters.find((l) => l.id === letterId);
  if (!c || !letter) throw new UserError("Letter not found.");
  if (letter.signedAt) throw new UserError("This letter is already signed.");
  const missing = findPlaceholders(letter.body);
  if (missing.length) throw new UserError(`Fill in ${missing.length} missing item(s) first: ${missing.slice(0, 3).join("; ")}.`);
  const to: CaseStatus = letter.kind === "appeal" ? "appeal_signed" : "signed";
  await sql.begin(async (tx) => {
    await tx`update letters set signed_by = ${user.id}, signed_at = now(), signature_hash = ${sha256(letter.body)} where id = ${letterId}`;
    const [row] = await tx<{ status: CaseStatus }[]>`select status from cases where id = ${caseId} for update`;
    if (!canTransition(row.status, to)) throw new UserError(`A case that is "${row.status}" can't be signed.`);
    await tx`update cases set status = ${to}, updated_at = now() where id = ${caseId}`;
  });
  await audit({ practiceId: user.practiceId, userId: user.id }, "letter.sign", "letter", letterId, { kind: letter.kind });
}

export async function submitCase(user: SessionUser, caseId: string, channel: "fax" | "portal_manual", faxNumber?: string, externalRef?: string) {
  const c = await getCase(user, caseId);
  if (!c) throw new UserError("Case not found.");
  const appeal = c.status === "appeal_signed";
  if (c.status !== "signed" && !appeal) throw new UserError("A clinician must sign the letter before submitting.");
  const letter = c.letters.find((l) => l.kind === (appeal ? "appeal" : "necessity") && l.signedAt);
  if (!letter) throw new UserError("No signed letter found.");

  let externalId = externalRef?.trim() || null;
  let destination: string | null = null;
  if (channel === "fax") {
    const to = toE164(faxNumber || c.payer.fax || "");
    if (!to) throw new UserError("Enter the payer's prior-auth fax number.");
    destination = to;
    const docs = await sql<{ filename: string; storage_key: string }[]>`
      select filename, storage_key from documents where case_id = ${caseId} and practice_id = ${user.practiceId} order by created_at`;
    const attachments = await Promise.all(docs.map(async (d) => ({ filename: d.filename, data: await storage().get(d.storage_key) })));
    const res = await sendFax({
      to, attachments, body: letter.body,
      coverNote: `${appeal ? "Prior authorization APPEAL" : "Prior authorization request"} ${c.ref}. CPT ${c.cptCode}. ${attachments.length} attachment(s). Contains PHI.`,
    });
    externalId = res.externalId;
  }
  const submittedAt = new Date();
  await sql.begin(async (tx) => {
    await tx`insert into submissions (case_id, letter_id, channel, destination, status, external_id, created_by)
      values (${caseId}, ${letter.id}, ${channel}, ${destination}, 'sent', ${externalId}, ${user.id})`;
    await tx`update cases set status = ${appeal ? "appeal_submitted" : "submitted"}, submitted_at = ${submittedAt},
      decision_due_at = ${decisionDueAt(submittedAt, c.urgency)}, updated_at = now() where id = ${caseId}`;
  });
  await audit({ practiceId: user.practiceId, userId: user.id }, "submission.create", "case", caseId, { channel, appeal });
}

export async function recordDecision(user: SessionUser, caseId: string, decision: "approved" | "denied", ref: string, reason: string) {
  await setStatus(caseId, user.practiceId, decision);
  await sql`update cases set decided_at = now(), decision_ref = ${ref.slice(0, 80) || null},
    denial_reason = ${decision === "denied" ? reason.slice(0, 2000) || null : null}
    where id = ${caseId} and practice_id = ${user.practiceId}`;
  await audit({ practiceId: user.practiceId, userId: user.id }, "case.decision", "case", caseId, { decision });
}

export async function closeCase(user: SessionUser, caseId: string) {
  await setStatus(caseId, user.practiceId, "closed");
  await audit({ practiceId: user.practiceId, userId: user.id }, "case.update", "case", caseId, { status: "closed" });
}

export async function getDocumentFile(user: SessionUser, docId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(docId)) return null;
  const [d] = await sql<{ filename: string; mime: string; storage_key: string; case_id: string }[]>`
    select filename, mime, storage_key, case_id from documents where id = ${docId} and practice_id = ${user.practiceId}`;
  if (!d) return null;
  await audit({ practiceId: user.practiceId, userId: user.id }, "document.view", "document", docId);
  return { filename: d.filename, mime: d.mime, data: await storage().get(d.storage_key) };
}
