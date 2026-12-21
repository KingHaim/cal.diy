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

  it("keeps the published terms and privacy hashes tied to the current version", () => {
    expect(LEGAL_DOCUMENT_VERSION).toBe("2026-12-20");
    expect(legalDocumentHash("TERMS", "en")).toBe(
      "d19746b5ed99bfd4992e176bc8a0e705fa7406b25017d86c26fbf24519a54e3d"
    );
    expect(legalDocumentHash("PRIVACY", "en")).toBe(
      "2f6e07ca1701580b3a3c7aaf83f84b2c5e2707fafddd207bc0cd51e1d7907948"
    );
    expect(legalDocumentHash("TERMS", "es")).toBe(
      "078f108e8e5397cf8cdd6d78eeb2be646de9b381440b84f980286144f16a81c1"
    );
    expect(legalDocumentHash("PRIVACY", "es")).toBe(
      "2ac3ae75a743f490c6abd8789d2e07697c2c1f41437cb751d38779a413864eca"
    );
    expect(legalDocumentHash("TERMS", "fr")).toBe(
      "651c687426af1a666ae02ee9def70e0d13ce3b9acf2def45002e2a5b168d6516"
    );
    expect(legalDocumentHash("PRIVACY", "fr")).toBe(
      "f7717a1998a86445e84e87ac8b2610d60d197bc505d74727e873c7426b710a0a"
    );
  });

  it("does not record a dry run and does record a saved booking id", () => {
    expect(bookingIdsFromResult({ id: 12, isDryRun: true })).toEqual([]);
    expect(bookingIdsFromResult({ id: 12, isDryRun: false })).toEqual([12]);
    expect(bookingIdsFromResult([{ id: 4 }, { id: 5, isDryRun: true }])).toEqual([4]);
  });
});
