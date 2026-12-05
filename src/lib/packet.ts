import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { sql } from "./db";
import { decrypt } from "./crypto";
import { storage } from "./storage";
import { audit } from "./audit";
import type { SessionUser } from "./auth";
import type { CaseDetail } from "./cases";

// One PDF to fax or upload to a payer portal: cover sheet, signed letter, then every chart document.

const PAGE: [number, number] = [612, 792]; // US Letter
const MARGIN = 54;

/** Standard PDF fonts only cover WinAnsi; replace anything else so generation never fails. */
function clean(s: string): string {
  return s
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...")
    .replace(/\t/g, "    ")
    .replace(/[^\x0A\x20-\x7E\xA0-\xFF]/g, "?");
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const para of clean(text).split("\n")) {
    if (!para.trim()) { out.push(""); continue; }
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) { line = next; continue; }
      if (line) out.push(line);
      line = word;
      while (font.widthOfTextAtSize(line, size) > width) { // very long tokens
        let i = line.length;
        while (i > 1 && font.widthOfTextAtSize(line.slice(0, i), size) > width) i--;
        out.push(line.slice(0, i));
        line = line.slice(i);
      }
    }
    out.push(line);
  }
  return out;
}

class Writer {
  page!: PDFPage;
  y = 0;
  constructor(private pdf: PDFDocument, private font: PDFFont, private bold: PDFFont, private header: string) { this.newPage(); }
  newPage() {
    this.page = this.pdf.addPage(PAGE);
    this.y = PAGE[1] - MARGIN;
    this.page.drawText(clean(this.header), { x: MARGIN, y: PAGE[1] - 30, size: 8, font: this.font, color: rgb(0.4, 0.4, 0.45) });
  }
  text(s: string, opts: { size?: number; bold?: boolean; gap?: number } = {}) {
    const size = opts.size ?? 11;
    const font = opts.bold ? this.bold : this.font;
    for (const line of wrap(s, font, size, PAGE[0] - MARGIN * 2)) {
      if (this.y < MARGIN + size) this.newPage();
      this.page.drawText(line, { x: MARGIN, y: this.y - size, size, font });
      this.y -= size * 1.4;
    }
    this.y -= opts.gap ?? 0;
  }
}

export async function buildPacket(user: SessionUser, c: CaseDetail): Promise<{ filename: string; data: Uint8Array }> {
  const letter = c.letters.find((l) => l.kind === (c.status === "denied" || c.status.startsWith("appeal") ? "appeal" : "necessity") && l.signedAt)
    ?? c.letters.find((l) => l.signedAt);
  const [practice] = await sql<{ name: string }[]>`select name from practices where id = ${user.practiceId}`;
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Prior authorization ${c.ref}`);
  pdf.setProducer("Precertly");
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const header = `${practice.name} · ${c.ref} · ${c.patient.name} · DOB ${c.patient.dob} · CONFIDENTIAL PHI`;

  // Cover sheet
  const w = new Writer(pdf, font, bold, header);
  w.text("PRIOR AUTHORIZATION REQUEST", { size: 20, bold: true, gap: 10 });
  const rows: [string, string][] = [
    ["To", `${c.payer.name}, Utilization Management`],
    ["Fax", c.payer.fax ?? "-"],
    ["From", practice.name],
    ["Date", new Date().toLocaleDateString("en-US", { dateStyle: "long" })],
    ["Urgency", c.urgency === "urgent" ? "URGENT (expedited review requested)" : "Standard"],
    ["Patient", `${c.patient.name}, DOB ${c.patient.dob}`],
    ["Member ID", c.patient.memberId ?? "-"],
    ["Service", `${c.serviceDesc} (CPT ${c.cptCode})`],
    ["Diagnoses", c.icd10.join(", ") || "-"],
    ["Ordering clinician", c.orderingName ?? "-"],
    ["Reference", c.ref],
  ];
  for (const [k, v] of rows) w.text(`${k}: ${v}`, { size: 12 });
  w.text("", { gap: 6 });
  w.text("Enclosed:", { bold: true });
  w.text(`- ${letter ? (letter.kind === "appeal" ? "Appeal letter" : "Letter of medical necessity") + `, signed by ${letter.signer ?? "the ordering clinician"}` : "No signed letter yet"}`);
  for (const d of c.documents.filter((d) => d.status === "ready")) w.text(`- ${d.filename} (${d.page_count} page${d.page_count === 1 ? "" : "s"})`);
  w.text("", { gap: 12 });
  w.text("CONFIDENTIALITY NOTICE: This fax contains protected health information. If you received it in error, notify the sender immediately and destroy all copies.", { size: 9 });

  // Letter
  if (letter) {
    w.newPage();
    w.text(letter.body);
    if (letter.signedAt) w.text(`\nElectronically signed by ${letter.signer} on ${letter.signedAt.toLocaleString("en-US")}.`, { size: 9 });
  }

  // Chart documents
  for (const d of c.documents.filter((d) => d.status === "ready")) {
    const [row] = await sql<{ storage_key: string }[]>`select storage_key from documents where id = ${d.id} and practice_id = ${user.practiceId}`;
    if (!row) continue;
    const bytes = await storage().get(row.storage_key);
    if (d.mime === "application/pdf") {
      try {
        const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
        for (const p of await pdf.copyPages(src, src.getPageIndices())) pdf.addPage(p);
        continue;
      } catch { /* fall back to extracted text below */ }
    }
    const pages = await sql<{ text_enc: string }[]>`select text_enc from document_pages where document_id = ${d.id} order by page_no`;
    const dw = new Writer(pdf, font, bold, `${header} · ${d.filename}`);
    for (const [i, p] of pages.entries()) {
      if (i > 0) dw.newPage();
      dw.text(decrypt(p.text_enc), { size: 10 });
    }
  }

  await audit({ practiceId: user.practiceId, userId: user.id }, "case.packet", "case", c.id, { pages: pdf.getPageCount() });
  return { filename: `${c.ref}-packet.pdf`, data: await pdf.save() };
}
