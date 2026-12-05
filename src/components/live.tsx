"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { uploadChunkAction } from "@/app/actions/cases";

/** Refreshes the page every few seconds while background work (AI, transcription) is running. */
export function AutoRefresh({ active, everyMs = 3000 }: { active: boolean; everyMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => router.refresh(), everyMs);
    return () => clearInterval(t);
  }, [active, everyMs, router]);
  return null;
}

export function Working({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2 rounded-lg bg-cobalt/5 px-3 py-2 text-[15px] text-cobalt">
      <span className="inline-block size-4 animate-spin rounded-full border-2 border-cobalt/30 border-t-cobalt" aria-hidden />
      {children}
    </p>
  );
}

const ALLOWED = ["application/pdf", "text/plain"];

/** Uploads chart files in small encrypted-at-rest chunks, so large scans work on hosts with request size limits. */
export function ChunkedUploader({ caseId, maxBytes, chunkBytes }: { caseId: string; maxBytes: number; chunkBytes: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function upload() {
    const files = Array.from(input.current?.files ?? []);
    setError(null); setDone(null);
    if (files.length === 0) return setError("Choose at least one file.");
    for (const f of files) {
      if (!ALLOWED.includes(f.type)) return setError(`${f.name}: upload a PDF or plain-text file.`);
      if (f.size === 0 || f.size > maxBytes) return setError(`${f.name}: each file must be under ${maxBytes / 1024 / 1024} MB.`);
    }
    setBusy(true);
    try {
      for (const [fi, f] of files.entries()) {
        const total = Math.max(1, Math.ceil(f.size / chunkBytes));
        const uploadId = crypto.randomUUID().replace(/-/g, "");
        for (let i = 0; i < total; i++) {
          setProgress(`Uploading ${f.name} (${fi + 1} of ${files.length}) · ${Math.round((i / total) * 100)}%`);
          const form = new FormData();
          form.set("caseId", caseId); form.set("uploadId", uploadId);
          form.set("index", String(i)); form.set("total", String(total));
          form.set("name", f.name); form.set("type", f.type);
          form.set("chunk", f.slice(i * chunkBytes, (i + 1) * chunkBytes));
          const res = await uploadChunkAction(form);
          if (!res.ok) throw new Error(res.error ?? "The upload failed.");
        }
      }
      setDone(`${files.length} document${files.length > 1 ? "s" : ""} added.`);
      if (input.current) input.current.value = "";
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload failed.");
    } finally {
      setBusy(false); setProgress(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input ref={input} type="file" name="files" accept="application/pdf,text/plain" multiple disabled={busy}
          className="text-sm file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-soft file:px-4 file:font-semibold" aria-label="Chart documents" />
        <button type="button" className="btn-ghost" onClick={upload} disabled={busy} aria-busy={busy}>{busy ? "Uploading…" : "Upload"}</button>
      </div>
      {progress && <div className="mt-3"><Working>{progress}</Working></div>}
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {done && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{done}</p>}
    </div>
  );
}
