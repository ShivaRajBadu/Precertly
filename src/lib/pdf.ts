import { extractText, getDocumentProxy } from "unpdf";

// Largest chart file. The browser sends files in 3 MB chunks, so this isn't limited by the host's request size.
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const UPLOAD_CHUNK_BYTES = 3 * 1024 * 1024;
export const ALLOWED_TYPES = ["application/pdf", "text/plain"] as const;

/** Returns per-page text. A page with almost no text is likely a scan and needs OCR. */
export async function readPages(data: Buffer, mime: string): Promise<{ pages: string[]; needsOcr: boolean }> {
  if (mime === "text/plain") {
    // Plain-text exports: split on form feeds if present, otherwise treat as one page.
    const text = data.toString("utf8");
    const pages = text.includes("\f") ? text.split("\f") : [text];
    return { pages: pages.map((p) => p.trim()).filter(Boolean), needsOcr: false };
  }
  if (data.subarray(0, 5).toString("latin1") !== "%PDF-") throw new Error("This file is not a valid PDF.");
  const doc = await getDocumentProxy(new Uint8Array(data));
  const { text } = await extractText(doc, { mergePages: false });
  const pages = text.map((t) => t.replace(/[ \t]+/g, " ").trim());
  const textPages = pages.filter((p) => p.length > 40).length;
  return { pages, needsOcr: pages.length > 0 && textPages / pages.length < 0.5 };
}
