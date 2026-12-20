-- Records which published legal text a patient accepted or acknowledged.
-- Existing bookings are left untouched: no backfill.

CREATE TABLE "LegalAcknowledgement" (
    "id" SERIAL NOT NULL,
    "bookingId" INTEGER,
    "documentType" TEXT NOT NULL,
    "documentVersion" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LegalAcknowledgement_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "LegalAcknowledgement_bookingId_idx" ON "LegalAcknowledgement"("bookingId");

CREATE INDEX "LegalAcknowledgement_documentType_documentVersion_idx" ON "LegalAcknowledgement"("documentType", "documentVersion");

ALTER TABLE "LegalAcknowledgement"
ADD CONSTRAINT "LegalAcknowledgement_bookingId_fkey"
FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;
