import type { BookingAcknowledgement } from "@calcom/features/bookings/lib/legal/bookingAcknowledgement";
import type { PrismaClient } from "@calcom/prisma";
import { legalDocumentHash } from "./documentHash";

type AcknowledgementWriter = Pick<PrismaClient, "$executeRaw">;

/** Writes the rows with the application clock. The client hash is never trusted. */
export async function recordBookingAcknowledgement(
  prisma: AcknowledgementWriter,
  bookingId: number,
  acknowledgement: BookingAcknowledgement
) {
  const occurredAt = new Date();
  const rows = [
    {
      documentType: "TERMS",
      eventType: "TERMS_ACCEPTED",
      version: acknowledgement.termsVersion,
      hash: legalDocumentHash("TERMS", acknowledgement.language),
    },
    {
      documentType: "PRIVACY",
      eventType: "PRIVACY_ACKNOWLEDGED",
      version: acknowledgement.privacyVersion,
      hash: legalDocumentHash("PRIVACY", acknowledgement.language),
    },
  ];
  for (const row of rows) {
    await prisma.$executeRaw`
      INSERT INTO "LegalAcknowledgement"
        ("bookingId", "documentType", "documentVersion", "language", "contentHash", "eventType", "occurredAt")
      VALUES
        (${bookingId}, ${row.documentType}, ${row.version}, ${acknowledgement.language}, ${row.hash}, ${row.eventType}, ${occurredAt})
    `;
  }
}

export function bookingIdsFromResult(result: unknown): number[] {
  const rows = Array.isArray(result) ? result : [result];
  const ids: number[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as { id?: unknown; isDryRun?: unknown };
    if (record.isDryRun === true) continue;
    if (typeof record.id === "number") ids.push(record.id);
  }
  return ids;
}
