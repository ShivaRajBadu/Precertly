import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { listClinicians, listPayers } from "@/lib/cases";
import { sql } from "@/lib/db";
import { createCaseAction } from "@/app/actions/cases";
import { ActionForm, Submit } from "@/components/action-form";

// AI analysis and letter drafting can take a minute or two.
export const maxDuration = 300;

export const metadata: Metadata = { title: "New case" };

export default async function NewCasePage() {
  const user = await requireUser();
  const [payers, clinicians, procedures] = await Promise.all([
    listPayers(),
    listClinicians(user),
    sql<{ title: string; cpt_codes: string[] }[]>`select distinct on (title) title, cpt_codes from policies where payer_id is null order by title`,
  ]);
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div>
        <h1 className="text-4xl font-extrabold">New prior auth case</h1>
        <p className="muted mt-1 mb-6">Enter the order. You&apos;ll upload chart documents on the next screen.</p>
        <ActionForm action={createCaseAction} className="card space-y-5">
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-2 font-display text-lg font-bold">Patient</legend>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="patientName">Full name</label>
              <input className="input" id="patientName" name="patientName" required autoComplete="off" />
            </div>
            <div>
              <label className="label" htmlFor="patientDob">Date of birth</label>
              <input className="input" id="patientDob" name="patientDob" type="date" required />
            </div>
            <div>
              <label className="label" htmlFor="memberId">Member ID</label>
              <input className="input" id="memberId" name="memberId" autoComplete="off" />
            </div>
          </fieldset>
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-2 font-display text-lg font-bold">Order</legend>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="payerId">Payer</label>
              <select className="input" id="payerId" name="payerId" required>
                {payers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="cptCode">CPT or HCPCS code</label>
              <input className="input uppercase" id="cptCode" name="cptCode" required pattern="[0-9A-Za-z]{5}" list="cpt-list" placeholder="62323" />
              <datalist id="cpt-list">
                {procedures.flatMap((p) => p.cpt_codes.map((c) => <option key={p.title + c} value={c}>{p.title}</option>))}
              </datalist>
            </div>
            <div>
              <label className="label" htmlFor="icd10">ICD-10 codes</label>
              <input className="input uppercase" id="icd10" name="icd10" placeholder="M54.16, M48.061" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="serviceDesc">Service description</label>
              <input className="input" id="serviceDesc" name="serviceDesc" required placeholder="Lumbar epidural steroid injection, L4-L5" />
            </div>
            <div>
              <label className="label" htmlFor="orderingUserId">Ordering clinician</label>
              <select className="input" id="orderingUserId" name="orderingUserId">
                <option value="">Not listed</option>
                {clinicians.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="urgency">Urgency</label>
              <select className="input" id="urgency" name="urgency" defaultValue="standard">
                <option value="standard">Standard (7-day decision)</option>
                <option value="urgent">Expedited (72-hour decision)</option>
              </select>
            </div>
          </fieldset>
          <Submit className="btn-primary" pendingText="Creating…">Create case</Submit>
        </ActionForm>
      </div>
      <aside className="space-y-4">
        <div className="card">
          <h2 className="text-xl font-bold">Procedures with criteria loaded</h2>
          <ul className="mt-3 space-y-2 text-[15px]">
            {procedures.map((p) => <li key={p.title}><span className="font-semibold">{p.title}</span><br /><span className="muted">{p.cpt_codes.join(", ")}</span></li>)}
          </ul>
        </div>
        <p className="muted">Precertly checks the chart against the payer&apos;s policy for the CPT code. If no policy matches, you can still upload documents and draft the letter manually.</p>
      </aside>
    </div>
  );
}
