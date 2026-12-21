export const LEGAL_DOCUMENT_VERSION = "2026-12-20";

export const LEGAL_LANGUAGES = ["en", "es", "fr"] as const;

export type LegalLanguage = (typeof LEGAL_LANGUAGES)[number];

export type BookingAcknowledgement = {
  termsAccepted: true;
  privacyAcknowledged: true;
  language: LegalLanguage;
  termsVersion: string;
  privacyVersion: string;
};

export function legalLanguage(language: string | null | undefined): LegalLanguage {
  const base = (language || "en").toLowerCase().split("-")[0];
  if (base === "es" || base === "fr") return base;
  return "en";
}

export type LegalActor = "PATIENT" | "ADMINISTRATOR";

/** What the booking transaction stores. Pending is not patient acceptance. */
export type LegalBookingRecord = {
  actor: LegalActor;
  language: LegalLanguage;
  accepted: boolean;
};

export type AcknowledgementClassification =
  | { status: "accepted"; acknowledgement: BookingAcknowledgement }
  | { status: "stale" }
  | { status: "missing" };

export function classifyBookingAcknowledgement(input: unknown): AcknowledgementClassification {
  if (!input || typeof input !== "object") return { status: "missing" };
  const record = input as Record<string, unknown>;
  const triedToAccept = record.termsAccepted === true || record.privacyAcknowledged === true;
  const versionIsCurrent =
    record.termsVersion === LEGAL_DOCUMENT_VERSION && record.privacyVersion === LEGAL_DOCUMENT_VERSION;
  if (triedToAccept && !versionIsCurrent) return { status: "stale" };
  const accepted = readBookingAcknowledgement(input);
  if (!accepted) return { status: "missing" };
  return { status: "accepted", acknowledgement: accepted };
}

/**
 * Patient bookings need both acknowledgements of the current server version.
 * An administrator session never counts as the patient's acceptance.
 */
export function resolveLegalBooking(input: {
  isAdministrator: boolean;
  acknowledgement: unknown;
  languageHint?: string | null;
}): { ok: true; record: LegalBookingRecord } | { ok: false; statusCode: 400 | 409; message: string } {
  if (input.isAdministrator) {
    const hinted =
      input.acknowledgement &&
      typeof input.acknowledgement === "object" &&
      "language" in input.acknowledgement
        ? (input.acknowledgement as { language?: unknown }).language
        : input.languageHint;
    return {
      ok: true,
      record: {
        actor: "ADMINISTRATOR",
        language: legalLanguage(typeof hinted === "string" ? hinted : "en"),
        accepted: false,
      },
    };
  }
  const classified = classifyBookingAcknowledgement(input.acknowledgement);
  if (classified.status === "stale") {
    return { ok: false, statusCode: 409, message: "legal_document_changed" };
  }
  if (classified.status === "missing") {
    return { ok: false, statusCode: 400, message: "legal_acknowledgement_required" };
  }
  return {
    ok: true,
    record: {
      actor: "PATIENT",
      language: classified.acknowledgement.language,
      accepted: true,
    },
  };
}

export function readBookingAcknowledgement(input: unknown): BookingAcknowledgement | null {
  if (!input || typeof input !== "object") return null;
  const record = input as Record<string, unknown>;
  if (record.termsAccepted !== true || record.privacyAcknowledged !== true) return null;
  if (record.termsVersion !== LEGAL_DOCUMENT_VERSION || record.privacyVersion !== LEGAL_DOCUMENT_VERSION) {
    return null;
  }
  if (record.language !== "en" && record.language !== "es" && record.language !== "fr") return null;
  return {
    termsAccepted: true,
    privacyAcknowledged: true,
    language: record.language,
    termsVersion: LEGAL_DOCUMENT_VERSION,
    privacyVersion: LEGAL_DOCUMENT_VERSION,
  };
}

type Draft = { timeslot: string; termsAccepted: boolean; privacyAcknowledged: boolean };

let draft: Draft = { timeslot: "", termsAccepted: false, privacyAcknowledged: false };
let staged: BookingAcknowledgement | null = null;

export function readAcknowledgementDraft(timeslot: string): {
  termsAccepted: boolean;
  privacyAcknowledged: boolean;
} {
  if (draft.timeslot !== timeslot) {
    draft = { timeslot, termsAccepted: false, privacyAcknowledged: false };
  }
  return { termsAccepted: draft.termsAccepted, privacyAcknowledged: draft.privacyAcknowledged };
}

export function writeAcknowledgementDraft(
  timeslot: string,
  next: { termsAccepted: boolean; privacyAcknowledged: boolean }
) {
  draft = { timeslot, ...next };
}

export function stageBookingAcknowledgement(value: BookingAcknowledgement) {
  staged = value;
}

export function consumeBookingAcknowledgement(): BookingAcknowledgement | null {
  const value = staged;
  staged = null;
  return value;
}
