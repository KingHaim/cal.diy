import consentCopy from "../components/BookEventForm/firstVisitConsentCopy.json";
import { STAGING_CONSENT_VERSION } from "./firstVisitConsentStaging";

type Language = keyof typeof consentCopy;
type Ink = ([number, number] | null)[];

const PAGE = { width: 595.28, height: 841.89 }; // A4
const MARGIN = { x: 48, top: 52, bottom: 48 };

/** Staging consent PDF with a clinical document layout (no third-party PDF lib). */
export function renderFirstVisitConsentPdf(input: {
  language: Language;
  ink: Ink;
  draftRef: string;
  signedAt: string;
  signerName?: string;
  signerEmail?: string;
}): Uint8Array {
  const copy = consentCopy[input.language];
  if (!copy) throw new Error("Unsupported consent language");
  if (input.ink.length < 2 || input.ink.length > 500) throw new Error("Invalid signature");

  const labels = documentLabels(input.language);
  const signerName = input.signerName?.trim().slice(0, 120) || "";
  const signerEmail = input.signerEmail?.trim().toLowerCase().slice(0, 254) || "";
  const signedAt = formatSignedAt(input.signedAt, input.language);

  const contentWidth = PAGE.width - MARGIN.x * 2;
  const ops: string[] = [];
  let y = PAGE.height - MARGIN.top;

  // Header band
  ops.push(...rect(MARGIN.x, y - 36, contentWidth, 36, { fill: "0.12 0.16 0.22" }));
  ops.push(...text(labels.docTitle, MARGIN.x + 14, y - 23, { size: 13, color: "1 1 1", bold: true }));
  y -= 52;

  ops.push(...text(copy.title, MARGIN.x, y, { size: 16, bold: true }));
  y -= 18;
  ops.push(...text(labels.subtitle, MARGIN.x, y, { size: 9, color: "0.35 0.38 0.42" }));
  y -= 16;
  ops.push(...hline(MARGIN.x, y, contentWidth, "0.82 0.84 0.86"));
  y -= 22;

  // Signer details
  ops.push(...text(labels.patientDetails, MARGIN.x, y, { size: 10, bold: true, color: "0.2 0.22 0.25" }));
  y -= 16;
  const detailRows = [
    [labels.name, signerName || "—"],
    [labels.email, signerEmail || "—"],
    [labels.signedAt, signedAt],
  ];
  for (const [label, value] of detailRows) {
    ops.push(...text(`${label}:`, MARGIN.x, y, { size: 9, color: "0.4 0.43 0.47" }));
    ops.push(...text(value, MARGIN.x + 92, y, { size: 10 }));
    y -= 14;
  }
  y -= 10;
  ops.push(...hline(MARGIN.x, y, contentWidth, "0.88 0.9 0.92"));
  y -= 20;

  // Body
  ops.push(...text(labels.information, MARGIN.x, y, { size: 10, bold: true, color: "0.2 0.22 0.25" }));
  y -= 16;
  for (const paragraph of copy.lines) {
    for (const row of wrap(paragraph, 92)) {
      if (y < MARGIN.bottom + 220) break;
      ops.push(...text(row, MARGIN.x, y, { size: 10, leading: 13 }));
      y -= 13;
    }
    y -= 8;
  }

  // Acceptance box
  y -= 4;
  const acceptRows = wrap(copy.accept, 86);
  const acceptHeight = 28 + acceptRows.length * 12;
  if (y - acceptHeight < MARGIN.bottom + 150) {
    y = MARGIN.bottom + 150 + acceptHeight;
  }
  ops.push(...rect(MARGIN.x, y - acceptHeight, contentWidth, acceptHeight, { fill: "0.96 0.97 0.98", stroke: "0.8 0.83 0.86" }));
  let acceptY = y - 16;
  ops.push(...text(labels.declaration, MARGIN.x + 12, acceptY, { size: 9, bold: true, color: "0.25 0.28 0.32" }));
  acceptY -= 14;
  for (const row of acceptRows) {
    ops.push(...text(row, MARGIN.x + 12, acceptY, { size: 9, color: "0.22 0.24 0.28" }));
    acceptY -= 12;
  }
  y -= acceptHeight + 24;

  // Signature block
  const sigBox = { x: MARGIN.x, y: MARGIN.bottom + 42, w: Math.min(280, contentWidth * 0.55), h: 88 };
  ops.push(...text(labels.signature, sigBox.x, sigBox.y + sigBox.h + 14, { size: 10, bold: true }));
  ops.push(...rect(sigBox.x, sigBox.y, sigBox.w, sigBox.h, { stroke: "0.55 0.58 0.62" }));
  ops.push(...text(labels.signHere, sigBox.x + 8, sigBox.y + 8, { size: 8, color: "0.65 0.68 0.72" }));

  let open = false;
  ops.push("0.12 0.14 0.18 RG", "1.4 w", "1 J", "1 j");
  for (const point of input.ink) {
    if (point === null) {
      open = false;
      continue;
    }
    const [nx, ny] = point;
    if (!Number.isInteger(nx) || !Number.isInteger(ny) || nx < 0 || nx > 100 || ny < 0 || ny > 100) {
      throw new Error("Invalid signature coordinates");
    }
    const x = sigBox.x + 10 + (nx / 100) * (sigBox.w - 20);
    const yInk = sigBox.y + 18 + ((100 - ny) / 100) * (sigBox.h - 28);
    ops.push(open ? `${x.toFixed(2)} ${yInk.toFixed(2)} l` : `${x.toFixed(2)} ${yInk.toFixed(2)} m`);
    open = true;
  }
  ops.push("S");

  ops.push(...text(`${labels.date}: ${signedAt}`, sigBox.x, sigBox.y - 14, { size: 9, color: "0.35 0.38 0.42" }));

  // Footer metadata
  const footer = `${labels.ref} ${input.draftRef}  ·  ${labels.version} ${STAGING_CONSENT_VERSION}  ·  ${input.language.toUpperCase()}`;
  ops.push(...hline(MARGIN.x, MARGIN.bottom + 18, contentWidth, "0.88 0.9 0.92"));
  ops.push(...text(footer, MARGIN.x, MARGIN.bottom + 6, { size: 7.5, color: "0.45 0.48 0.52" }));
  ops.push(...text(labels.footerNote, MARGIN.x + contentWidth - 150, MARGIN.bottom + 6, { size: 7.5, color: "0.45 0.48 0.52" }));

  return buildPdf(ops.join("\n"));
}

function documentLabels(language: Language) {
  if (language === "fr") {
    return {
      docTitle: "Consentement éclairé — Kinésithérapie",
      subtitle: "Document de consentement avant la première séance",
      patientDetails: "Personne qui signe",
      name: "Nom",
      email: "E-mail",
      signedAt: "Signé le",
      information: "Information",
      declaration: "Déclaration",
      signature: "Signature",
      signHere: "Signer ici",
      date: "Date",
      ref: "Réf.",
      version: "Version",
      footerNote: "Exemplaire patient / clinicien",
    };
  }
  if (language === "en") {
    return {
      docTitle: "Informed consent — Physiotherapy",
      subtitle: "Consent document before the first session",
      patientDetails: "Person signing",
      name: "Name",
      email: "Email",
      signedAt: "Signed at",
      information: "Information",
      declaration: "Declaration",
      signature: "Signature",
      signHere: "Sign here",
      date: "Date",
      ref: "Ref.",
      version: "Version",
      footerNote: "Patient / clinician copy",
    };
  }
  return {
    docTitle: "Consentimiento informado — Fisioterapia",
    subtitle: "Documento de consentimiento antes de la primera sesión",
    patientDetails: "Persona que firma",
    name: "Nombre",
    email: "Email",
    signedAt: "Firmado el",
    information: "Información",
    declaration: "Declaración",
    signature: "Firma",
    signHere: "Firmar aquí",
    date: "Fecha",
    ref: "Ref.",
    version: "Versión",
    footerNote: "Ejemplar paciente / clínico",
  };
}

function formatSignedAt(iso: string, language: Language) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const locale = language === "en" ? "en-GB" : language === "fr" ? "fr-FR" : "es-ES";
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Madrid",
  }).format(date);
}

function text(
  value: string,
  x: number,
  y: number,
  opts: { size?: number; bold?: boolean; color?: string; leading?: number } = {}
) {
  const size = opts.size ?? 10;
  const font = opts.bold ? "/F2" : "/F1";
  const color = opts.color ?? "0.1 0.12 0.15";
  return [
    "BT",
    `${color} rg`,
    `${font} ${size} Tf`,
    `${x.toFixed(2)} ${y.toFixed(2)} Td`,
    `(${pdfString(value)}) Tj`,
    "ET",
  ];
}

function rect(
  x: number,
  y: number,
  w: number,
  h: number,
  opts: { fill?: string; stroke?: string } = {}
) {
  const out = [`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`];
  if (opts.fill && opts.stroke) {
    out.unshift(`${opts.fill} rg`, `${opts.stroke} RG`, "0.8 w");
    out.push("B");
  } else if (opts.fill) {
    out.unshift(`${opts.fill} rg`);
    out.push("f");
  } else {
    out.unshift(`${opts.stroke ?? "0 0 0"} RG`, "0.9 w");
    out.push("S");
  }
  return out;
}

function hline(x: number, y: number, w: number, color: string) {
  return [`${color} RG`, "0.7 w", `${x.toFixed(2)} ${y.toFixed(2)} m`, `${(x + w).toFixed(2)} ${y.toFixed(2)} l`, "S"];
}

function wrap(textValue: string, width: number) {
  const words = textValue.split(/\s+/).filter(Boolean);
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

/** Map Unicode Latin text to PDF WinAnsi literal string escapes. */
function pdfString(value: string) {
  let out = "";
  for (const char of value.normalize("NFC")) {
    const code = winAnsiCode(char);
    if (code === 0x28 || code === 0x29 || code === 0x5c) {
      out += `\\${String.fromCharCode(code)}`;
    } else if (code < 0x20 || code > 0x7e) {
      out += `\\${code.toString(8).padStart(3, "0")}`;
    } else {
      out += String.fromCharCode(code);
    }
  }
  return out;
}

function winAnsiCode(char: string): number {
  const code = char.codePointAt(0) ?? 63;
  if (code < 128) return code;
  const map: Record<string, number> = {
    "€": 128,
    "‚": 130,
    "ƒ": 131,
    "„": 132,
    "…": 133,
    "†": 134,
    "‡": 135,
    "ˆ": 136,
    "‰": 137,
    "Š": 138,
    "‹": 139,
    "Œ": 140,
    "Ž": 142,
    "‘": 145,
    "’": 146,
    "“": 147,
    "”": 148,
    "•": 149,
    "–": 150,
    "—": 151,
    "˜": 152,
    "™": 153,
    "š": 154,
    "›": 155,
    "œ": 156,
    "ž": 158,
    "Ÿ": 159,
    "¡": 161,
    "¢": 162,
    "£": 163,
    "¤": 164,
    "¥": 165,
    "¦": 166,
    "§": 167,
    "¨": 168,
    "©": 169,
    "ª": 170,
    "«": 171,
    "¬": 172,
    "®": 174,
    "¯": 175,
    "°": 176,
    "±": 177,
    "²": 178,
    "³": 179,
    "´": 180,
    "µ": 181,
    "¶": 182,
    "·": 183,
    "¸": 184,
    "¹": 185,
    "º": 186,
    "»": 187,
    "¼": 188,
    "½": 189,
    "¾": 190,
    "¿": 191,
    À: 192,
    Á: 193,
    Â: 194,
    Ã: 195,
    Ä: 196,
    Å: 197,
    Æ: 198,
    Ç: 199,
    È: 200,
    É: 201,
    Ê: 202,
    Ë: 203,
    Ì: 204,
    Í: 205,
    Î: 206,
    Ï: 207,
    Ð: 208,
    Ñ: 209,
    Ò: 210,
    Ó: 211,
    Ô: 212,
    Õ: 213,
    Ö: 214,
    "×": 215,
    Ø: 216,
    Ù: 217,
    Ú: 218,
    Û: 219,
    Ü: 220,
    Ý: 221,
    Þ: 222,
    ß: 223,
    à: 224,
    á: 225,
    â: 226,
    ã: 227,
    ä: 228,
    å: 229,
    æ: 230,
    ç: 231,
    è: 232,
    é: 233,
    ê: 234,
    ë: 235,
    ì: 236,
    í: 237,
    î: 238,
    ï: 239,
    ð: 240,
    ñ: 241,
    ò: 242,
    ó: 243,
    ô: 244,
    õ: 245,
    ö: 246,
    "÷": 247,
    ø: 248,
    ù: 249,
    ú: 250,
    û: 251,
    ü: 252,
    ý: 253,
    þ: 254,
    ÿ: 255,
  };
  return map[char] ?? 63;
}

function buildPdf(stream: string): Uint8Array {
  const objects = [
    "1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n",
    "2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n",
    "3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents 4 0 R /Resources<< /Font<< /F1 5 0 R /F2 6 0 R >> >> >>endobj\n",
    `4 0 obj<< /Length ${Buffer.byteLength(stream, "latin1")} >>stream\n${stream}\nendstream\nendobj\n`,
    "5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>endobj\n",
    "6 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>endobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += object;
  }
  const xref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(pdf, "latin1"));
}
