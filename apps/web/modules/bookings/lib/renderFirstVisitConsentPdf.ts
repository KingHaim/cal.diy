import consentCopy from "../components/BookEventForm/firstVisitConsentCopy.json";
import { STAGING_CONSENT_VERSION } from "./firstVisitConsentStaging";

type Language = keyof typeof consentCopy;
type Ink = ([number, number] | null)[];

/** Minimal PDF evidence for staging — text + signature strokes, no third-party PDF lib. */
export function renderFirstVisitConsentPdf(input: {
  language: Language;
  ink: Ink;
  draftRef: string;
  signedAt: string;
}): Uint8Array {
  const copy = consentCopy[input.language];
  if (!copy) throw new Error("Unsupported consent language");
  if (input.ink.length < 2 || input.ink.length > 500) throw new Error("Invalid signature");

  const lines = [
    copy.title,
    ...copy.lines,
    copy.accept,
    `version: ${STAGING_CONSENT_VERSION}`,
    `draft: ${input.draftRef}`,
    `signedAt: ${input.signedAt}`,
    `language: ${input.language}`,
  ];

  const content: string[] = ["BT", "/F1 11 Tf", "50 780 Td", "14 TL"];
  for (const paragraph of lines) {
    for (const row of wrap(paragraph, 86)) {
      content.push(`(${escapePdf(row)}) Tj`, "T*");
    }
    content.push("T*");
  }
  content.push("ET");

  // Signature strokes in a 200x80 box at bottom (normalized 0–100 → PDF points).
  const originX = 50;
  const originY = 80;
  const width = 200;
  const height = 80;
  content.push("0.2 w");
  let open = false;
  for (const point of input.ink) {
    if (point === null) {
      open = false;
      continue;
    }
    const [nx, ny] = point;
    if (!Number.isInteger(nx) || !Number.isInteger(ny) || nx < 0 || nx > 100 || ny < 0 || ny > 100) {
      throw new Error("Invalid signature coordinates");
    }
    const x = originX + (nx / 100) * width;
    const y = originY + ((100 - ny) / 100) * height;
    content.push(open ? `${x.toFixed(2)} ${y.toFixed(2)} l` : `${x.toFixed(2)} ${y.toFixed(2)} m`);
    open = true;
  }
  content.push("S");

  const stream = content.join("\n");
  const objects = [
    "1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n",
    "2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n",
    "3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources<< /Font<< /F1 5 0 R >> >> >>endobj\n",
    `4 0 obj<< /Length ${Buffer.byteLength(stream, "utf8")} >>stream\n${stream}\nendstream\nendobj\n`,
    "5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += object;
  }
  const xref = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(pdf, "utf8"));
}

function wrap(text: string, width: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const rows: string[] = [];
  let row = "";
  for (const word of words) {
    const next = row ? `${row} ${word}` : word;
    if (next.length > width && row) {
      rows.push(row);
      row = word;
    } else {
      row = next;
    }
  }
  if (row) rows.push(row);
  return rows.length ? rows : [""];
}

function escapePdf(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}
