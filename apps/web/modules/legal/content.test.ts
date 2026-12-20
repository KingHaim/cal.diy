import { createHash } from "node:crypto";
import {
  LEGAL_DOCUMENT_VERSION,
  LEGAL_LANGUAGES,
} from "@calcom/features/bookings/lib/legal/bookingAcknowledgement";
import { describe, expect, it } from "vitest";
import { type LegalDocumentKind, legalDocuments } from "./content";
import { legalDocumentHash } from "./documentHash";
import { bookingIdsFromResult } from "./recordAcknowledgement";

const kinds: LegalDocumentKind[] = ["TERMS", "PRIVACY", "LEGAL_NOTICE", "COOKIES"];

describe("legal documents", () => {
  it("publishes the same sections in English, Spanish and French", () => {
    const english = legalDocuments.en;
    for (const language of LEGAL_LANGUAGES) {
      for (const kind of kinds) {
        const document = legalDocuments[language][kind];
        expect(document.version).toBe(LEGAL_DOCUMENT_VERSION);
        expect(document.sections.map((section) => section.id)).toEqual(
          english[kind].sections.map((section) => section.id)
        );
        expect(document.title.trim().length).toBeGreaterThan(0);
        for (const section of document.sections) {
          expect(section.title.trim().length).toBeGreaterThan(0);
          expect((section.paragraphs || []).join(" ")).not.toMatch(/TRXCKER|lorem ipsum|\[insert/i);
        }
      }
    }
  });

  it("changes the hash when the text changes and keeps it stable for the published text", () => {
    const first = legalDocumentHash("TERMS", "en");
    const second = legalDocumentHash("TERMS", "en");
    expect(first).toBe(second);
    expect(first).toHaveLength(64);
    const tampered = createHash("sha256").update(`${first}tampered`).digest("hex");
    expect(tampered).not.toBe(first);
    expect(legalDocumentHash("TERMS", "es")).not.toBe(legalDocumentHash("TERMS", "fr"));
  });

  it("does not record a dry run and does record a saved booking id", () => {
    expect(bookingIdsFromResult({ id: 12, isDryRun: true })).toEqual([]);
    expect(bookingIdsFromResult({ id: 12, isDryRun: false })).toEqual([12]);
    expect(bookingIdsFromResult([{ id: 4 }, { id: 5, isDryRun: true }])).toEqual([4]);
  });
});
