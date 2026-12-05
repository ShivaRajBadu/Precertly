"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import {
  UserError, addDocument, addDocumentChunk, closeCase, createCase, generateLetter, overrideEvidence,
  recordDecision, runEvidence, saveLetter, signLetter, submitCase,
} from "@/lib/cases";
import type { FormState } from "./auth";

async function guard(fn: () => Promise<void | string>, caseId?: string): Promise<FormState> {
  try {
    const ok = await fn();
    if (caseId) revalidatePath(`/app/cases/${caseId}`);
    revalidatePath("/app");
    return { ok: ok || "Saved." };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    if (e instanceof Error && e.message.startsWith("You don't have permission")) return { error: e.message };
    console.error("action failed", e instanceof Error ? e.name : "unknown"); // never log PHI
    return { error: "Something went wrong. Please try again." };
  }
}

const NewCase = z.object({
  patientName: z.string().trim().min(2).max(120),
  patientDob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  memberId: z.string().trim().max(40).default(""),
  payerId: z.string().min(1),
  cptCode: z.string().trim().regex(/^[0-9A-Z]{5}$/, "CPT/HCPCS codes are 5 characters"),
  icd10: z.string().trim().max(200).default(""),
  serviceDesc: z.string().trim().min(3).max(200),
  urgency: z.enum(["standard", "urgent"]),
  orderingUserId: z.string().default(""),
});

export async function createCaseAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requirePermission("case.edit");
  const parsed = NewCase.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { error: `Check "${String(i.path[0])}": ${i.message}` };
  }
  const d = parsed.data;
  const icd10 = d.icd10.split(/[\s,;]+/).map((s) => s.toUpperCase()).filter((s) => /^[A-Z][0-9][0-9A-Z](\.[0-9A-Z]{1,4})?$/.test(s));
  let id: string;
  try {
    id = await createCase(user, { ...d, cptCode: d.cptCode.toUpperCase(), icd10, orderingUserId: d.orderingUserId || null });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
  redirect(`/app/cases/${id}`);
}

export async function uploadAction(_: FormState, form: FormData): Promise<FormState> {
  const caseId = String(form.get("caseId"));
  return guard(async () => {
    const user = await requirePermission("case.edit");
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length === 0) throw new UserError("Choose at least one file.");
    for (const f of files) await addDocument(user, caseId, f, { background: true });
    return `${files.length} document${files.length > 1 ? "s" : ""} added.`;
  }, caseId);
}

/** Called by the browser uploader for each 3 MB piece of a file. */
export async function uploadChunkAction(form: FormData): Promise<{ ok: boolean; done?: boolean; error?: string }> {
  const caseId = String(form.get("caseId"));
  try {
    const user = await requirePermission("case.edit");
    const chunk = form.get("chunk");
    if (!(chunk instanceof Blob)) throw new UserError("Invalid upload.");
    const done = await addDocumentChunk(user, caseId, {
      uploadId: String(form.get("uploadId")), index: Number(form.get("index")), total: Number(form.get("total")),
      name: String(form.get("name") ?? "document"), type: String(form.get("type") ?? ""), data: Buffer.from(await chunk.arrayBuffer()),
    });
    if (done) revalidatePath(`/app/cases/${caseId}`);
    return { ok: true, done };
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message };
    if (e instanceof Error && e.message.startsWith("You don't have permission")) return { ok: false, error: e.message };
    console.error("upload failed", e instanceof Error ? e.name : "unknown");
    return { ok: false, error: "The upload failed. Please try again." };
  }
}

export async function analyzeAction(_: FormState, form: FormData): Promise<FormState> {
  const caseId = String(form.get("caseId"));
  return guard(async () => {
    await runEvidence(await requirePermission("case.edit"), caseId, { background: true });
    return "Reading the chart. This page updates when it's done (usually under a minute).";
  }, caseId);
}

export async function overrideAction(_: FormState, form: FormData): Promise<FormState> {
  const caseId = String(form.get("caseId"));
  const raw = String(form.get("status"));
  const status = raw === "reset" ? null : z.enum(["met", "not_met", "unclear", "not_applicable"]).parse(raw);
  return guard(async () => overrideEvidence(await requirePermission("case.edit"), caseId, String(form.get("evidenceId")), status), caseId);
}

export async function letterAction(_: FormState, form: FormData): Promise<FormState> {
  const caseId = String(form.get("caseId"));
  const kind = form.get("kind") === "appeal" ? "appeal" : "necessity";
  return guard(async () => {
    await generateLetter(await requirePermission("case.edit"), caseId, kind, { background: true });
    return "Drafting. This page updates when the draft is ready.";
  }, caseId);
}

export async function saveLetterAction(_: FormState, form: FormData): Promise<FormState> {
  const caseId = String(form.get("caseId"));
  return guard(async () => saveLetter(await requirePermission("case.edit"), caseId, String(form.get("letterId")), String(form.get("body") ?? "")), caseId);
}

export async function signAction(_: FormState, form: FormData): Promise<FormState> {
  const caseId = String(form.get("caseId"));
  return guard(async () => {
    await signLetter(await requirePermission("letter.sign"), caseId, String(form.get("letterId")), form.get("attest") === "on");
    return "Signed.";
  }, caseId);
}

export async function submitAction(_: FormState, form: FormData): Promise<FormState> {
  const caseId = String(form.get("caseId"));
  const channel = form.get("channel") === "portal_manual" ? "portal_manual" : "fax";
  return guard(async () => {
    await submitCase(await requirePermission("case.edit"), caseId, channel, String(form.get("fax") ?? ""), String(form.get("externalRef") ?? ""));
    return channel === "fax" ? "Fax sent. The decision deadline is now being tracked." : "Submission recorded.";
  }, caseId);
}

export async function decisionAction(_: FormState, form: FormData): Promise<FormState> {
  const caseId = String(form.get("caseId"));
  const decision = form.get("decision") === "denied" ? "denied" : "approved";
  return guard(async () => recordDecision(await requirePermission("case.edit"), caseId, decision, String(form.get("ref") ?? ""), String(form.get("reason") ?? "")), caseId);
}

export async function closeAction(_: FormState, form: FormData): Promise<FormState> {
  const caseId = String(form.get("caseId"));
  return guard(async () => closeCase(await requirePermission("case.edit"), caseId), caseId);
}
