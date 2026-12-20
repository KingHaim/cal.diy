-- Immutable copies of the documents a patient was shown, plus who recorded the row.
-- Existing acknowledgement rows, if any, stay valid: actor defaults to PATIENT and snapshotId stays null.
-- This migration does not invent acceptance for bookings that have no row.

CREATE TABLE "LegalDocumentSnapshot" (
    "id" SERIAL NOT NULL,
    "documentType" TEXT NOT NULL,
    "documentVersion" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "effectiveAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LegalDocumentSnapshot_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "LegalDocumentSnapshot_documentType_documentVersion_language_key"
ON "LegalDocumentSnapshot"("documentType", "documentVersion", "language");

ALTER TABLE "LegalAcknowledgement" ADD COLUMN "actor" TEXT NOT NULL DEFAULT 'PATIENT';
ALTER TABLE "LegalAcknowledgement" ADD COLUMN "snapshotId" INTEGER;

CREATE UNIQUE INDEX "LegalAcknowledgement_bookingId_documentType_key"
ON "LegalAcknowledgement"("bookingId", "documentType");

ALTER TABLE "LegalAcknowledgement"
ADD CONSTRAINT "LegalAcknowledgement_snapshotId_fkey"
FOREIGN KEY ("snapshotId") REFERENCES "LegalDocumentSnapshot"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
