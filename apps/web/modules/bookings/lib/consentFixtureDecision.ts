import { createHash, createHmac, timingSafeEqual } from "node:crypto";

type FixtureConfig = {
  nodeEnv?: string;
  enabled?: string;
  eventTypeId?: string;
  secret?: string;
};
type FixtureBooking = { eventTypeId?: unknown; responses?: unknown; start?: unknown; end?: unknown };
type FixtureDecision = "not_applicable" | "ready" | "signature_required";
type Archive = (input: {
  draftRef: string;
  version: string;
  pdf: Uint8Array;
}) => Promise<"pending" | "filed">;

const FIXTURE_VERSION = "fixture-home-3";
const FIXTURE_EMAIL = "consent-fixture@example.invalid";
const MAX_AGE_SECONDS = 300;

function isFixture(config: FixtureConfig, booking: FixtureBooking) {
  const { eventTypeId } = config;
  return (
    config.nodeEnv === "test" &&
    config.enabled === "1" &&
    !!eventTypeId &&
    /^[1-9][0-9]{0,9}$/.test(eventTypeId) &&
    booking.eventTypeId === Number(eventTypeId) &&
    !!booking.responses &&
    typeof booking.responses === "object" &&
    "email" in booking.responses &&
    booking.responses.email === FIXTURE_EMAIL
  );
}

function binding(config: FixtureConfig, booking: FixtureBooking, draftRef: string, expires: number) {
  if (
    !config.secret ||
    !/^[a-zA-Z0-9_-]{43,128}$/.test(config.secret) ||
    !/^[a-zA-Z0-9_-]{16,100}$/.test(draftRef) ||
    !Number.isSafeInteger(expires) ||
    typeof booking.start !== "string" ||
    typeof booking.end !== "string"
  )
    return;
  const start = Date.parse(booking.start);
  const end = Date.parse(booking.end);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
  return createHmac("sha256", config.secret)
    .update(
      JSON.stringify([FIXTURE_VERSION, config.eventTypeId, FIXTURE_EMAIL, start, end, draftRef, expires])
    )
    .digest();
}

/** Accepts only an already verified synthetic draft internal to the test harness. */
export async function archiveFixtureAndAuthorizeBooking(
  config: FixtureConfig,
  booking: FixtureBooking,
  input: { draftRef: string; pdf: Uint8Array },
  archive: Archive,
  now = () => Math.floor(Date.now() / 1000)
): Promise<string> {
  const timestamp = now();
  const expires = timestamp + MAX_AGE_SECONDS;
  const signature = isFixture(config, booking) && binding(config, booking, input.draftRef, expires);
  if (!signature) throw new Error("Invalid consent fixture configuration");
  const archived = await archive({ ...input, version: FIXTURE_VERSION });
  if (archived !== "pending" && archived !== "filed") throw new Error("No archive acknowledgment");
  return `${input.draftRef}.${expires}.${signature.toString("base64url")}`;
}

export function consentFixtureDecision(
  config: FixtureConfig,
  booking: FixtureBooking,
  ticket: string | string[] | undefined,
  now = Math.floor(Date.now() / 1000)
): FixtureDecision {
  if (!isFixture(config, booking)) return "not_applicable";
  if (typeof ticket !== "string" || ticket.length > 170) return "signature_required";
  const parts = /^([a-zA-Z0-9_-]{16,100})\.([0-9]{1,14})\.([a-zA-Z0-9_-]{43})$/.exec(ticket);
  if (!parts) return "signature_required";
  const [, draftRef, expiration, mac] = parts;
  const expires = Number(expiration);
  if (expires <= now || expires > now + MAX_AGE_SECONDS) return "signature_required";
  const expected = binding(config, booking, draftRef, expires);
  const supplied = Buffer.from(mac, "base64url");
  return expected && supplied.length === expected.length && timingSafeEqual(expected, supplied)
    ? "ready"
    : "signature_required";
}

/** Call only after consentFixtureDecision returns "ready". */
export function verifiedFixtureBookingKey(config: FixtureConfig, ticket: string | string[] | undefined) {
  if (typeof ticket !== "string") throw new Error("Missing verified consent receipt");
  const [draftRef] = ticket.split(".");
  if (!draftRef) throw new Error("Missing verified consent draft");
  return (
    "consent-fixture:" +
    createHash("sha256")
      .update(JSON.stringify([config.eventTypeId, draftRef]))
      .digest("hex")
  );
}

export async function saveFixtureBookingOnce<Saved, Created>(
  lookup: () => Promise<Saved | null>,
  append: () => Promise<Created>
): Promise<Saved | Created> {
  const prior = await lookup();
  if (prior) return prior;
  try {
    return await append();
  } catch (error) {
    // The unique booking key arbitrates concurrent requests across processes.
    const committed = await lookup();
    if (committed) return committed;
    throw error;
  }
}
