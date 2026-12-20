import { createHash } from "node:crypto";
import { HttpError } from "@calcom/lib/http-error";
import type { Prisma } from "@calcom/prisma/client";
import type { LegalBookingRecord } from "./bookingAcknowledgement";
import { legalDocuments } from "./documents";

const EFFECTIVE_AT = new Date("2026-12-17T00:00:00.000Z");

type LegalWriter = Pick<Prisma.TransactionClient, "$executeRaw" | "$queryRaw">;

function documentHash(kind: "TERMS" | "PRIVACY", language: LegalBookingRecord["language"]) {
  return createHash("sha256").update(JSON.stringify(legalDocuments[language][kind])).digest("hex");
}

/**
 * Writes the snapshot and the acknowledgement rows inside the booking transaction.
 * A stored snapshot is never overwritten. A hash mismatch rolls the booking back.
 */
export async function persistLegalRecord(tx: LegalWriter, bookingId: number, record: LegalBookingRecord) {
  const occurredAt = new Date();
  for (const kind of ["TERMS", "PRIVACY"] as const) {
    const document = legalDocuments[record.language][kind];
    const hash = documentHash(kind, record.language);
    const content = JSON.stringify(document);
    await tx.$executeRaw`
      INSERT INTO "LegalDocumentSnapshot"
        ("documentType", "documentVersion", "language", "contentHash", "content", "effectiveAt")
      VALUES
        (${kind}, ${document.version}, ${record.language}, ${hash}, CAST(${content} AS jsonb), ${EFFECTIVE_AT})
      ON CONFLICT ("documentType", "documentVersion", "language") DO NOTHING
    `;
    const stored = await tx.$queryRaw<{ id: number; contentHash: string }[]>`
      SELECT "id", "contentHash"
      FROM "LegalDocumentSnapshot"
      WHERE "documentType" = ${kind}
        AND "documentVersion" = ${document.version}
        AND "language" = ${record.language}
    `;
    const snapshot = stored[0];
    if (!snapshot || snapshot.contentHash !== hash) {
      throw new HttpError({ statusCode: 409, message: "legal_document_version_conflict" });
    }
    const eventType = record.accepted
      ? kind === "TERMS"
        ? "TERMS_ACCEPTED"
        : "PRIVACY_ACKNOWLEDGED"
      : kind === "TERMS"
        ? "TERMS_PENDING"
        : "PRIVACY_PENDING";
    await tx.$executeRaw`
      INSERT INTO "LegalAcknowledgement"
        ("bookingId", "documentType", "documentVersion", "language", "contentHash", "eventType", "occurredAt", "actor", "snapshotId")
      VALUES
        (${bookingId}, ${kind}, ${document.version}, ${record.language}, ${hash}, ${eventType}, ${occurredAt}, ${record.actor}, ${snapshot.id})
      ON CONFLICT ("bookingId", "documentType") DO NOTHING
    `;
  }
}

export async function assertLegalStorageReady(query: LegalWriter["$queryRaw"]) {
  const ready = await query<{ ack: string | null; snap: string | null }[]>`
    SELECT to_regclass('public."LegalAcknowledgement"')::text AS ack,
           to_regclass('public."LegalDocumentSnapshot"')::text AS snap
  `;
  if (!ready[0]?.ack || !ready[0]?.snap) {
    throw new HttpError({ statusCode: 503, message: "legal_storage_not_ready" });
  }
}
