import {
  authorizeStagingBooking,
  isFirstVisitConsentStaging,
  STAGING_CONSENT_VERSION,
  stagingConsentDecision,
} from "./firstVisitConsentStaging";
import { renderFirstVisitConsentPdf } from "./renderFirstVisitConsentPdf";

describe("firstVisitConsentStaging", () => {
  const secret = "c".repeat(43);
  const booking = {
    eventTypeId: 1,
    start: "2030-01-06T11:00:00.000Z",
    responses: { email: "staging@example.invalid" },
  };

  it("arms on the live booking host only with allow-production", () => {
    expect(
      isFirstVisitConsentStaging({
        enabled: "1",
        webappUrl: "https://book.haimphysio.com",
      })
    ).toBe(false);
    expect(
      isFirstVisitConsentStaging({
        enabled: "1",
        allowProduction: "1",
        webappUrl: "https://book.haimphysio.com",
      })
    ).toBe(true);
    expect(
      isFirstVisitConsentStaging({
        enabled: "1",
        webappUrl: "https://booking-staging.example",
      })
    ).toBe(true);
  });

  it("requires a valid archive receipt before booking", async () => {
    const config = { enabled: "1", webappUrl: "https://booking-staging.example", secret };
    expect(stagingConsentDecision(config, booking, undefined)).toBe("signature_required");
    const receipt = await authorizeStagingBooking(
      config,
      booking,
      "staging-draft-reference1",
      () => 1_700_000_000
    );
    expect(stagingConsentDecision(config, booking, receipt, 1_700_000_000)).toBe("ready");
    expect(
      stagingConsentDecision(
        config,
        { ...booking, responses: { email: "other@example.invalid" } },
        receipt,
        1_700_000_000
      )
    ).toBe("signature_required");
  });

  it("renders a private PDF evidence blob", () => {
    const pdf = renderFirstVisitConsentPdf({
      language: "es",
      ink: [[10, 10], [40, 50], null, [55, 20], [80, 70]],
      draftRef: "staging-draft-reference1",
      signedAt: "2030-01-06T10:00:00.000Z",
      signerName: "María López",
      signerEmail: "maria@example.invalid",
    });
    const body = Buffer.from(pdf).toString("latin1");
    expect(Buffer.from(pdf.subarray(0, 5)).toString("ascii")).toBe("%PDF-");
    expect(body).toContain(STAGING_CONSENT_VERSION);
    expect(body).toContain("WinAnsiEncoding");
    expect(body).toContain("Consentimiento informado");
    expect(body).toContain("desarrollan habitualmente las sesiones y acepto las");
    expect(body).toContain("actuaciones que me hayan descrito expresamente");
    expect(body).not.toContain("posibilidad de preguntar");
    expect(body).not.toContain("Ejemplo ficticio");
    expect(body).not.toContain("si?ntomas");
  });
});
