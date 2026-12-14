import { describe, expect, it } from "vitest";
import { consentFixtureDecision } from "./consentFixtureDecision";

const config = { nodeEnv: "test", enabled: "1", eventTypeId: "101" };
const fixture = { eventTypeId: 101, responses: { email: "consent-fixture@example.invalid" } };

describe("local first-visit consent fixture", () => {
  it("only lets the fixture proceed after its synthetic signature", () => {
    expect(consentFixtureDecision(config, fixture, undefined)).toBe("signature_required");
    expect(consentFixtureDecision(config, fixture, "fixture-signature-ok")).toBe("ready");
  });
  it("does not accept an ambiguous ticket header", () => {
    expect(consentFixtureDecision(config, fixture, ["fixture-signature-ok"])).toBe("signature_required");
  });
  it("leaves all non-fixture visits, default and production untouched", () => {
    expect(consentFixtureDecision({ ...config, nodeEnv: "production" }, fixture, undefined)).toBe("not_applicable");
    expect(consentFixtureDecision({ ...config, enabled: undefined }, fixture, undefined)).toBe("not_applicable");
    expect(consentFixtureDecision(config, { ...fixture, eventTypeId: 102 }, undefined)).toBe("not_applicable");
    expect(consentFixtureDecision(config, { ...fixture, responses: { email: "other@example.invalid" } }, undefined)).toBe("not_applicable");
  });
});
