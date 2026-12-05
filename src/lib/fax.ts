import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "./env";

// Outbound fax for payers that don't yet offer an electronic prior-auth API.
// "outbox" writes the packet to disk for development. "http" posts to a HIPAA-eligible fax
// provider under BAA; adapt sendHttp() to the chosen vendor's API.

export type FaxResult = { externalId: string; status: "queued" | "sent" };

export interface FaxPacket {
  to: string;           // E.164, e.g. +15555550123
  coverNote: string;
  body: string;         // signed letter text
  attachments: { filename: string; data: Buffer }[];
}

export function toE164(us: string): string | null {
  const digits = us.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

async function sendOutbox(p: FaxPacket): Promise<FaxResult> {
  const id = `outbox-${Date.now()}`;
  // Serverless hosts have no writable disk: the signed letter and documents are already stored,
  // so record the submission and let staff send the fax packet themselves.
  if (process.env.VERCEL) return { externalId: id, status: "queued" };
  const dir = path.join(env().STORAGE_LOCAL_DIR, "..", "fax-outbox", id);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "letter.txt"), `TO: ${p.to}\n\n${p.coverNote}\n\n${p.body}`, { mode: 0o600 });
  for (const a of p.attachments) await writeFile(path.join(dir, a.filename.replace(/[^\w.-]/g, "_")), a.data, { mode: 0o600 });
  return { externalId: id, status: "sent" };
}

async function sendHttp(p: FaxPacket): Promise<FaxResult> {
  const { FAX_API_URL, FAX_API_KEY, FAX_FROM_NUMBER } = env();
  if (!FAX_API_URL || !FAX_API_KEY || !FAX_FROM_NUMBER) throw new Error("Fax provider is not configured.");
  const form = new FormData();
  form.set("to", p.to);
  form.set("from", FAX_FROM_NUMBER);
  form.set("cover_note", p.coverNote);
  form.append("file", new Blob([p.body], { type: "text/plain" }), "letter.txt");
  for (const a of p.attachments) form.append("file", new Blob([new Uint8Array(a.data)]), a.filename);
  const res = await fetch(FAX_API_URL, { method: "POST", headers: { Authorization: `Bearer ${FAX_API_KEY}` }, body: form });
  if (!res.ok) throw new Error(`Fax provider returned ${res.status}`);
  const json = (await res.json()) as { id?: string };
  return { externalId: String(json.id ?? ""), status: "queued" };
}

export async function sendFax(p: FaxPacket): Promise<FaxResult> {
  return env().FAX_DRIVER === "http" ? sendHttp(p) : sendOutbox(p);
}
