import { createHash } from "node:crypto";
import type { LegalLanguage } from "@calcom/features/bookings/lib/legal/bookingAcknowledgement";
import { type LegalDocumentKind, legalDocuments } from "./content";

export function legalDocumentHash(kind: LegalDocumentKind, language: LegalLanguage): string {
  return createHash("sha256").update(JSON.stringify(legalDocuments[language][kind])).digest("hex");
}
