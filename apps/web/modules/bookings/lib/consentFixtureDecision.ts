// Local test seam only. Never authorizes real signatures or stores patient data.
type FixtureConfig = {
  nodeEnv?: string;
  enabled?: string;
  eventTypeId?: string;
};
type FixtureBooking = { eventTypeId?: unknown; responses?: unknown };
type FixtureDecision = "not_applicable" | "ready" | "signature_required";
export function consentFixtureDecision(
  config: FixtureConfig,
  booking: FixtureBooking,
  ticket: string | string[] | undefined
): FixtureDecision {
  if (
    config.nodeEnv !== "test" ||
    config.enabled !== "1" ||
    !config.eventTypeId ||
    !/^[1-9][0-9]*$/.test(config.eventTypeId) ||
    booking.eventTypeId !== Number(config.eventTypeId)
  ) {
    return "not_applicable";
  }
  const responses = booking.responses;
  if (!responses || typeof responses !== "object" || !("email" in responses)) {
    return "not_applicable";
  }
  // Accept only this reserved, non-deliverable test identity.
  if (responses.email !== "consent-fixture@example.invalid") return "not_applicable";
  return ticket === "fixture-signature-ok" ? "ready" : "signature_required";
}
