import { describe, expect, it } from "vitest";
import { archiveFixtureAndAuthorizeBooking, consentFixtureDecision } from "./consentFixtureDecision";

const config = { nodeEnv: "test", enabled: "1", eventTypeId: "101", secret: "r".repeat(43) };
const fixture = {
  eventTypeId: 101,
  responses: { email: "consent-fixture@example.invalid" },
  start: "2030-01-01T10:00:00Z",
  end: "2030-01-01T11:00:00Z",
};
const input = { draftRef: "fixture-draft-reference", pdf: new Uint8Array() };
const clock = () => 1_800_000_000;

describe("local first-visit consent fixture", () => {
  it("only lets the fixture proceed after the clinical archive acknowledges the PDF", async () => {
    expect(consentFixtureDecision(config, fixture, undefined, clock())).toBe("signature_required");
    expect(consentFixtureDecision(config, fixture, "fixture-signature-ok", clock())).toBe(
      "signature_required"
    );
    await expect(
      archiveFixtureAndAuthorizeBooking(
        config,
        fixture,
        input,
        async () => {
          throw new Error("archive unavailable");
        },
        clock
      )
    ).rejects.toThrow("archive unavailable");
    const receipt = await archiveFixtureAndAuthorizeBooking(
      config,
      fixture,
      input,
      async (payload) => {
        expect(payload).toEqual({ ...input, version: "fixture-home-3" });
        return "pending";
      },
      clock
    );
    expect(consentFixtureDecision(config, fixture, receipt, clock())).toBe("ready");
    expect(consentFixtureDecision(config, fixture, [receipt], clock())).toBe("signature_required");
    expect(
      consentFixtureDecision(config, { ...fixture, end: "2030-01-01T12:00:00Z" }, receipt, clock())
    ).toBe("signature_required");
    expect(
      consentFixtureDecision(
        config,
        fixture,
        receipt.replace(input.draftRef, "another-draft-reference"),
        clock()
      )
    ).toBe("signature_required");
    expect(consentFixtureDecision(config, fixture, receipt, clock() + 300)).toBe("signature_required");
  });
  it("leaves all non-fixture visits, default and production untouched", () => {
    expect(consentFixtureDecision({ ...config, nodeEnv: "production" }, fixture, undefined)).toBe(
      "not_applicable"
    );
    expect(consentFixtureDecision({ ...config, enabled: undefined }, fixture, undefined)).toBe(
      "not_applicable"
    );
    expect(consentFixtureDecision(config, { ...fixture, eventTypeId: 102 }, undefined)).toBe(
      "not_applicable"
    );
    expect(
      consentFixtureDecision(config, { ...fixture, responses: { email: "other@example.invalid" } }, undefined)
    ).toBe("not_applicable");
  });
});
