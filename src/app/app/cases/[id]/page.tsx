import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { can, requireUser } from "@/lib/auth";
import { getCase, type CaseDetail } from "@/lib/cases";
import { evaluateCriteria, findPlaceholders } from "@/lib/domain";
import {
  analyzeAction, closeAction, decisionAction, letterAction, overrideAction,
  saveLetterAction, signAction, submitAction,
} from "@/app/actions/cases";
import { ActionForm, Submit } from "@/components/action-form";
import { DeadlineChip, EvidenceDot, StatusBadge, fmtDate, fmtDateTime } from "@/components/ui";
import { MAX_FILE_BYTES, UPLOAD_CHUNK_BYTES } from "@/lib/pdf";
import { AutoRefresh, ChunkedUploader, Working } from "@/components/live";

// AI analysis and letter drafting can take a minute or two.
export const maxDuration = 300;

export const metadata: Metadata = { title: "Case" };

function Step({ n, title, done, children, note }: { n: number; title: string; done?: boolean; children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <section className="card">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className={`grid size-8 place-items-center rounded-full font-display text-sm font-extrabold text-white ${done ? "bg-ok" : "bg-cobalt"}`}>{done ? "✓" : n}</span>
        <h2 className="text-xl font-bold">{title}</h2>
        {note && <span className="muted ml-auto">{note}</span>}
      </div>
      {children}
    </section>
  );
}

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const c = await getCase(user, id);
  if (!c) notFound();

  const hidden = { caseId: c.id };
  const submittedish = ["submitted", "approved", "denied", "appeal_signed", "appeal_submitted", "closed"].includes(c.status);
  const necessity = c.letters.find((l) => l.kind === "necessity");
  const appeal = c.letters.find((l) => l.kind === "appeal");
  const evaluation = c.policy && c.evidence.length
    ? evaluateCriteria(c.policy.criteria, c.evidence.map((e) => ({ criterion_id: e.criterionId, status: e.status })))
    : null;
  const docName = new Map(c.documents.map((d) => [d.id, d.filename]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/app" className="muted hover:underline">← Queue</Link>
          <h1 className="mt-1 text-4xl font-extrabold">{c.ref} · {c.patient.name}</h1>
          <p className="mt-2 text-[15px] text-mute">
            DOB {c.patient.dob} · Member {c.patient.memberId ?? "not given"} · {c.payer.name}
          </p>
          <p className="mt-1 text-[15px]"><b>CPT {c.cptCode}</b> {c.serviceDesc}{c.icd10.length > 0 && <> · ICD-10 {c.icd10.join(", ")}</>}{c.urgency === "urgent" && <span className="ml-2 rounded bg-stamp px-1.5 py-0.5 text-xs text-white">Expedited</span>}</p>
        </div>
        <div className="text-right">
          <StatusBadge status={c.status} />
          {c.decisionDueAt && <p className="mt-2 text-sm">Decision due <DeadlineChip due={c.decisionDueAt} /></p>}
        </div>
      </div>

      <AutoRefresh active={c.busy} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {/* 1. Documents */}
          <Step n={1} title="Chart documents" done={c.documents.length > 0} note={`${c.documents.length} file${c.documents.length === 1 ? "" : "s"}`}>
            {c.documents.length > 0 && (
              <ul className="mb-4 divide-y divide-line rounded-lg border border-line">
                {c.documents.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[15px]">
                    <a className="font-semibold text-cobalt hover:underline" href={`/api/documents/${d.id}`} target="_blank" rel="noreferrer">{d.filename}</a>
                    {d.status === "processing" ? <span className="text-sm text-cobalt">Transcribing scan…</span>
                      : d.status === "failed" ? <span className="text-sm text-red-700">{d.error ?? "Couldn't read this file."}</span>
                      : <span className="muted">{d.page_count} page{d.page_count === 1 ? "" : "s"}{d.ocr_used ? " · transcribed from scan" : ""} · {fmtDate(d.created_at)}</span>}
                  </li>
                ))}
              </ul>
            )}
            {!submittedish && (
              <ChunkedUploader caseId={c.id} maxBytes={MAX_FILE_BYTES} chunkBytes={UPLOAD_CHUNK_BYTES} />
            )}
            <p className="muted mt-3">Visit notes, imaging reports, therapy notes and medication history. PDFs up to {MAX_FILE_BYTES / 1024 / 1024} MB each; scans are transcribed automatically.</p>
          </Step>

          {/* 2. Evidence */}
          <Step n={2} title="Evidence check" done={evaluation?.allMet} note={c.policy ? <>{c.policy.title} · v{c.policy.version}</> : "No policy matched"}>
            {!c.policy && <p className="text-[15px]">No payer policy matches CPT {c.cptCode}. Add one under <Link className="text-cobalt underline" href="/app/policies">Policies</Link>, or write the letter yourself.</p>}
            {c.policy?.isSample && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">These criteria are baseline criteria, not this payer&apos;s published policy. Confirm against the payer&apos;s current policy before submitting.</p>}
            {c.summary && <p className="mb-4 rounded-lg bg-soft p-3 text-[15px]">{c.summary}</p>}
            {c.missingItems.length > 0 && (
              <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3">
                <p className="font-semibold text-amber-900">To get before submitting</p>
                <ul className="mt-1 list-disc pl-5 text-[15px] text-amber-900">{c.missingItems.map((m, i) => <li key={i}>{m}</li>)}</ul>
              </div>
            )}
            {c.evidence.length > 0 && (
              <ul className="mb-4 divide-y divide-line rounded-lg border border-line">
                {c.evidence.map((e) => (
                  <li key={e.id} className="space-y-2 p-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <p className="max-w-[60ch] font-semibold">{e.criterion}</p>
                      <div className="flex items-center gap-2"><EvidenceDot status={e.status} />{e.overridden && <span className="text-xs text-mute">(set by staff)</span>}</div>
                    </div>
                    <p className="text-[15px] text-mute">{e.rationale}</p>
                    {e.citations.map((ci, i) => (
                      <blockquote key={i} className="border-l-4 border-cobalt/40 bg-soft px-3 py-2 text-[15px]">
                        “{ci.quote}” <span className="whitespace-nowrap text-sm text-mute">· {docName.get(ci.document_id) ?? "document"}, p. {ci.page}</span>
                      </blockquote>
                    ))}
                    {!submittedish && (
                      <ActionForm action={overrideAction} hidden={{ ...hidden, evidenceId: e.id }} showOk={false} className="flex flex-wrap items-center gap-2">
                        <label className="sr-only" htmlFor={`ov-${e.id}`}>Set status</label>
                        <select id={`ov-${e.id}`} name="status" className="input w-auto min-h-9 text-sm" defaultValue={e.overridden ? e.status : "reset"}>
                          <option value="reset">AI assessment ({e.aiStatus.replace("_", " ")})</option>
                          <option value="met">Met</option>
                          <option value="not_met">Not met</option>
                          <option value="unclear">Unclear</option>
                          <option value="not_applicable">Not applicable</option>
                        </select>
                        <Submit className="btn-ghost min-h-9 text-sm" pendingText="Saving…">Set</Submit>
                      </ActionForm>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {c.ai.evidence?.running && <div className="mb-3"><Working>Reading the chart and checking each criterion. Usually under a minute.</Working></div>}
            {c.ai.evidence?.error && !c.ai.evidence.running && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">Last evidence check failed: {c.ai.evidence.error}</p>}
            {c.policy && !submittedish && !c.ai.evidence?.running && (
              <ActionForm action={analyzeAction} hidden={hidden}>
                <Submit className={c.evidence.length ? "btn-ghost" : "btn-blue"} pendingText="Starting…">
                  {c.evidence.length ? "Re-run evidence check" : "Run evidence check"}
                </Submit>
              </ActionForm>
            )}
            <p className="muted mt-3">Every quote is checked word for word against the uploaded pages. Quotes that can&apos;t be found are discarded and the criterion is marked unclear.</p>
          </Step>

          {/* 3. Letter */}
          <LetterStep c={c} kind="necessity" letter={necessity} n={3} canSign={can(user, "letter.sign")} locked={submittedish} />

          {/* 4. Submit */}
          <Step n={4} title="Submit to payer" done={submittedish}>
            {c.status === "signed" || c.status === "appeal_signed" ? <SubmitForm c={c} /> : (
              <p className="text-[15px] text-mute">{submittedish ? `Submitted ${c.submittedAt ? fmtDateTime(c.submittedAt) : ""}.` : "Available after a clinician signs the letter."}</p>
            )}
          </Step>

          {/* 5. Decision and appeal */}
          {submittedish && (
            <Step n={5} title="Payer decision" done={c.status === "approved"}>
              {(c.status === "submitted" || c.status === "appeal_submitted") && (
                <ActionForm action={decisionAction} hidden={hidden} className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="decision">Decision</label>
                    <select className="input" id="decision" name="decision"><option value="approved">Approved</option><option value="denied">Denied</option></select>
                  </div>
                  <div>
                    <label className="label" htmlFor="ref">Authorization or reference number</label>
                    <input className="input" id="ref" name="ref" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor="reason">Denial reason, if denied (copy from the notice)</label>
                    <textarea className="input min-h-24 py-2" id="reason" name="reason" />
                  </div>
                  <div><Submit>Record decision</Submit></div>
                </ActionForm>
              )}
              {c.status === "approved" && <p className="text-[15px]">Approved{c.decisionRef ? `, authorization ${c.decisionRef}` : ""}{c.decidedAt ? ` on ${fmtDate(c.decidedAt)}` : ""}.</p>}
              {(c.status === "denied" || c.status === "appeal_signed" || appeal) && (
                <div className="space-y-3">
                  {c.denialReason && <p className="rounded-lg bg-red-50 p-3 text-[15px] text-red-900"><b>Denial reason:</b> {c.denialReason}</p>}
                  <p className="muted">Most Medicare Advantage denials that are appealed get overturned. Check the denial notice for the appeal deadline.</p>
                </div>
              )}
            </Step>
          )}
          {(c.status === "denied" || appeal) && <LetterStep c={c} kind="appeal" letter={appeal} n={6} canSign={can(user, "letter.sign")} locked={c.status === "appeal_submitted" || c.status === "approved" || c.status === "closed"} />}
        </div>

        <aside className="space-y-4">
          <div className="card">
            <h2 className="text-lg font-bold">Payer contact</h2>
            <dl className="mt-2 space-y-1 text-[15px]">
              <div><dt className="inline text-mute">PA fax: </dt><dd className="inline">{c.payer.fax ?? "not on file"}</dd></div>
              <div><dt className="inline text-mute">Electronic PA API: </dt><dd className="inline">{c.payer.fhir ? "available" : "not yet published"}</dd></div>
              {c.payer.portal && <div><a className="text-cobalt underline" href={c.payer.portal} target="_blank" rel="noreferrer">Payer portal</a></div>}
            </dl>
          </div>
          <div className="card">
            <h2 className="text-lg font-bold">Submissions</h2>
            {c.submissions.length === 0 ? <p className="muted mt-2">None yet.</p> : (
              <ul className="mt-2 space-y-2 text-[15px]">
                {c.submissions.map((s) => <li key={s.id}><b>{s.channel === "fax" ? "Fax" : "Portal"}</b> · {s.status} · {fmtDateTime(s.created_at)}{s.external_id && <div className="muted break-all">Ref {s.external_id}</div>}</li>)}
              </ul>
            )}
            {c.submissions.length > 0 && <a className="mt-3 inline-block text-sm font-semibold text-cobalt underline" href={`/api/cases/${c.id}/packet`}>Download packet (PDF)</a>}
          </div>
          {c.policy?.source && <div className="card"><a className="text-cobalt underline" href={c.policy.source} target="_blank" rel="noreferrer">Source policy document</a></div>}
          {!["closed", "approved"].includes(c.status) && (
            <ActionForm action={closeAction} hidden={hidden} showOk={false}>
              <Submit className="btn-ghost w-full" pendingText="Closing…">Close case (no auth needed or cancelled)</Submit>
            </ActionForm>
          )}
        </aside>
      </div>
    </div>
  );
}

function LetterStep({ c, kind, letter, n, canSign, locked }: {
  c: CaseDetail; kind: "necessity" | "appeal"; letter: CaseDetail["letters"][number] | undefined; n: number; canSign: boolean; locked: boolean;
}) {
  const hidden = { caseId: c.id };
  const placeholders = letter ? findPlaceholders(letter.body) : [];
  const title = kind === "appeal" ? "Appeal letter" : "Letter of medical necessity";
  return (
    <Step n={n} title={title} done={Boolean(letter?.signedAt)} note={letter ? `Version ${letter.version}` : undefined}>
      {c.ai[kind === "appeal" ? "appeal" : "letter"]?.running && <div className="mb-3"><Working>Drafting the {kind === "appeal" ? "appeal" : "letter"} from the verified evidence…</Working></div>}
      {(() => { const r = c.ai[kind === "appeal" ? "appeal" : "letter"]; return r?.error && !r.running ? <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">Last draft failed: {r.error}</p> : null; })()}
      {!letter && !c.ai[kind === "appeal" ? "appeal" : "letter"]?.running && (
        <ActionForm action={letterAction} hidden={{ ...hidden, kind }}>
          <p className="mb-3 text-[15px] text-mute">{c.evidence.length ? "Drafted only from the verified evidence above. Anything not in the chart is left for you to fill in." : "Run the evidence check first."}</p>
          <Submit pendingText="Drafting…">Draft {kind === "appeal" ? "appeal" : "letter"}</Submit>
        </ActionForm>
      )}
      {letter && letter.signedAt && (
        <div>
          <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap rounded-lg bg-soft p-4 font-sans text-[15px]">{letter.body}</pre>
          <p className="mt-2 text-sm text-ok">Signed by {letter.signer} on {fmtDateTime(letter.signedAt)}. Signed letters are locked.</p>
        </div>
      )}
      {letter && !letter.signedAt && (
        <div className="space-y-4">
          <ActionForm action={saveLetterAction} hidden={{ ...hidden, letterId: letter.id }} className="space-y-2">
            <label className="label" htmlFor={`body-${letter.id}`}>Edit the letter</label>
            <textarea id={`body-${letter.id}`} name="body" defaultValue={letter.body} className="input min-h-[420px] py-3 font-sans text-[15px] leading-relaxed" disabled={locked} />
            {placeholders.length > 0 && <p className="text-sm font-semibold text-amber-800">{placeholders.length} item{placeholders.length > 1 ? "s" : ""} marked NEEDS INPUT: {placeholders.slice(0, 4).join("; ")}{placeholders.length > 4 ? "…" : ""}</p>}
            {!locked && <div className="flex flex-wrap gap-2"><Submit className="btn-ghost" pendingText="Saving…">Save changes</Submit></div>}
          </ActionForm>
          {!locked && <ActionForm action={letterAction} hidden={{ ...hidden, kind }} showOk={false}><Submit className="btn-ghost text-sm" pendingText="Redrafting…">Redraft from evidence</Submit></ActionForm>}
          {!locked && (canSign ? (
            <ActionForm action={signAction} hidden={{ ...hidden, letterId: letter.id }} className="rounded-lg border border-line bg-soft p-4">
              <label className="flex items-start gap-3 text-[15px]">
                <input type="checkbox" name="attest" className="mt-1 size-4" required />
                <span>I reviewed the chart evidence and this letter, and they accurately reflect my clinical judgment for this patient.</span>
              </label>
              <div className="mt-3"><Submit className="btn-primary" pendingText="Signing…">Sign {kind === "appeal" ? "appeal" : "letter"}</Submit></div>
            </ActionForm>
          ) : <p className="muted">A clinician with signing rights must review and sign this letter.</p>)}
        </div>
      )}
    </Step>
  );
}

function SubmitForm({ c }: { c: CaseDetail }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-soft p-4 md:col-span-2">
        <p className="text-[15px]"><b>Submission packet:</b> cover sheet, signed letter and every chart page in one PDF. Fax it or upload it to the payer portal.</p>
        <a className="btn-blue" href={`/api/cases/${c.id}/packet`}>Download packet (PDF)</a>
      </div>
      <ActionForm action={submitAction} hidden={{ caseId: c.id, channel: "fax" }} className="rounded-lg border border-line p-4">
        <h3 className="font-bold">Fax the packet</h3>
        <p className="muted mb-3">Signed letter plus all chart documents, with a cover sheet.</p>
        <label className="label" htmlFor="fax">Payer PA fax</label>
        <input className="input mb-3" id="fax" name="fax" defaultValue={c.payer.fax ?? ""} inputMode="tel" required />
        <Submit className="btn-primary" pendingText="Sending…">Send fax</Submit>
      </ActionForm>
      <ActionForm action={submitAction} hidden={{ caseId: c.id, channel: "portal_manual" }} className="rounded-lg border border-line p-4">
        <h3 className="font-bold">Submitted another way</h3>
        <p className="muted mb-3">Entered on the payer portal or by phone? Record it so the deadline is tracked.</p>
        <label className="label" htmlFor="externalRef">Portal reference number</label>
        <input className="input mb-3" id="externalRef" name="externalRef" />
        <Submit className="btn-ghost" pendingText="Saving…">Record submission</Submit>
      </ActionForm>
    </div>
  );
}
