import { describe, expect, it } from "vitest";
import {
  classifyBookingAcknowledgement,
  consumeBookingAcknowledgement,
  LEGAL_DOCUMENT_VERSION,
  legalLanguage,
  readAcknowledgementDraft,
  readBookingAcknowledgement,
  resolveLegalBooking,
  stageBookingAcknowledgement,
  writeAcknowledgementDraft,
} from "./bookingAcknowledgement";

const accepted = {
  termsAccepted: true,
  privacyAcknowledged: true,
  language: "es",
  termsVersion: LEGAL_DOCUMENT_VERSION,
  privacyVersion: LEGAL_DOCUMENT_VERSION,
};

describe("readBookingAcknowledgement", () => {
  it("accepts both required acknowledgements for the current version", () => {
    expect(readBookingAcknowledgement(accepted)).toEqual(accepted);
  });

  it("rejects a booking that has not accepted the terms", () => {
    expect(readBookingAcknowledgement({ ...accepted, termsAccepted: false })).toBeNull();
  });

  it("rejects a booking that has not acknowledged the privacy notice", () => {
    expect(readBookingAcknowledgement({ ...accepted, privacyAcknowledged: false })).toBeNull();
  });

  it("rejects a client-supplied older version", () => {
    expect(readBookingAcknowledgement({ ...accepted, termsVersion: "2020-01-01" })).toBeNull();
    expect(classifyBookingAcknowledgement({ ...accepted, termsVersion: "2020-01-01" }).status).toBe("stale");
  });

  it("records an administrator booking as pending and never as the patient's acceptance", () => {
    const decision = resolveLegalBooking({
      isAdministrator: true,
      acknowledgement: accepted,
    });
    expect(decision.ok && decision.record).toEqual({
      actor: "ADMINISTRATOR",
      language: "es",
      accepted: false,
    });
  });

  it("requires the current documents for a patient booking", () => {
    expect(resolveLegalBooking({ isAdministrator: false, acknowledgement: accepted }).ok).toBe(true);
    const missing = resolveLegalBooking({ isAdministrator: false, acknowledgement: null });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.message).toBe("legal_acknowledgement_required");
  });

  it("rejects a language that has no published document", () => {
    expect(readBookingAcknowledgement({ ...accepted, language: "de" })).toBeNull();
  });
});

describe("legal draft", () => {
  it("keeps the checkboxes when the same timeslot is read again and clears them for another time", () => {
    writeAcknowledgementDraft("slot-a", { termsAccepted: true, privacyAcknowledged: false });
    expect(readAcknowledgementDraft("slot-a")).toEqual({ termsAccepted: true, privacyAcknowledged: false });
    expect(readAcknowledgementDraft("slot-b")).toEqual({ termsAccepted: false, privacyAcknowledged: false });
  });

  it("maps the booker language onto a published document", () => {
    expect(legalLanguage("fr-FR")).toBe("fr");
    expect(legalLanguage("es")).toBe("es");
    expect(legalLanguage("de")).toBe("en");
  });

  it("stages one acknowledgement for the request and does not reuse it", () => {
    stageBookingAcknowledgement(accepted);
    expect(consumeBookingAcknowledgement()).toEqual(accepted);
    expect(consumeBookingAcknowledgement()).toBeNull();
  });
});
