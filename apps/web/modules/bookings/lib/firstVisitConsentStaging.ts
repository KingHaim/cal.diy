import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import nodeProcess from "node:process";

/** Live booking host — requires FIRST_VISIT_CONSENT_ALLOW_PRODUCTION=1 to arm. */
export const PRODUCTION_BOOKING_ORIGIN = "https://book.haimphysio.com";

export const STAGING_CONSENT_VERSION = "fixture-home-3";

type StagingConfig = {
  enabled?: string;
  allowProduction?: string;
  webappUrl?: string;
  secret?: string;
  eventTypeId?: string;
};

type StagingBooking = {
  eventTypeId?: unknown;
  responses?: unknown;
  start?: unknown;
  end?: unknown;
};

const MAX_AGE_SECONDS = 900;

export function stagingWebappBlocked(webappUrl?: string, allowProduction?: string) {
  const origin = (webappUrl || "").trim().replace(/\/$/, "");
  if (!origin) return true;
  if (origin === PRODUCTION_BOOKING_ORIGIN) {
    return allowProduction !== "1";
  }
  return false;
}

/**
 * Read via node:process so Next/Turbopack cannot replace lookups with a
 * build-time env object that omits Railway runtime flags.
 */
function runtimeEnv(name: string) {
  return nodeProcess.env[name];
}

export function stagingConsentEnvConfig(): StagingConfig {
  return {
    enabled: runtimeEnv("FIRST_VISIT_CONSENT_STAGING"),
    allowProduction: runtimeEnv("FIRST_VISIT_CONSENT_ALLOW_PRODUCTION"),
    webappUrl: runtimeEnv("NEXT_PUBLIC_WEBAPP_URL") || runtimeEnv("NEXTAUTH_URL"),
    secret: runtimeEnv("FIRST_VISIT_CONSENT_STAGING_RECEIPT_KEY"),
    eventTypeId: runtimeEnv("FIRST_VISIT_CONSENT_STAGING_EVENT_TYPE_ID"),
  };
}

/** Server-side: staging, or live booking when ALLOW_PRODUCTION is set. */
export function isFirstVisitConsentStaging(config: StagingConfig = stagingConsentEnvConfig()) {
  return config.enabled === "1" && !stagingWebappBlocked(config.webappUrl, config.allowProduction);
}

/** Browser build flag — same production gate via NEXT_PUBLIC allow flag. */
export function isFirstVisitConsentStagingClient() {
  return (
    process.env.NEXT_PUBLIC_FIRST_VISIT_CONSENT_STAGING === "1" &&
    !stagingWebappBlocked(
      process.env.NEXT_PUBLIC_WEBAPP_URL,
      process.env.NEXT_PUBLIC_FIRST_VISIT_CONSENT_ALLOW_PRODUCTION
    )
  );
}

function binding(config: StagingConfig, booking: StagingBooking, draftRef: string, expires: number) {
  // Bind start only — end differs between the modal (unknown length) and /api/book/event (event duration).
  if (
    !config.secret ||
    !/^[a-zA-Z0-9_-]{43,128}$/.test(config.secret) ||
    !/^[a-zA-Z0-9_-]{16,100}$/.test(draftRef) ||
    !Number.isSafeInteger(expires) ||
    typeof booking.start !== "string" ||
    typeof booking.eventTypeId !== "number"
  )
    return;
  const start = Date.parse(booking.start);
  if (!Number.isFinite(start)) return;
  const email =
    booking.responses &&
    typeof booking.responses === "object" &&
    "email" in booking.responses &&
    typeof booking.responses.email === "string"
      ? booking.responses.email.trim().toLowerCase()
      : "";
  if (!email || !email.includes("@")) return;
  return createHmac("sha256", config.secret)
    .update(JSON.stringify([STAGING_CONSENT_VERSION, booking.eventTypeId, email, start, draftRef, expires]))
    .digest();
}

export function newStagingDraftRef() {
  return randomBytes(18).toString("base64url");
}

export async function authorizeStagingBooking(
  config: StagingConfig,
  booking: StagingBooking,
  draftRef: string,
  now = () => Math.floor(Date.now() / 1000)
) {
  if (!isFirstVisitConsentStaging(config)) throw new Error("Staging consent disabled");
  const expires = now() + MAX_AGE_SECONDS;
  const signature = binding(config, booking, draftRef, expires);
  if (!signature) throw new Error("Invalid staging consent binding");
  return `${draftRef}.${expires}.${signature.toString("base64url")}`;
}

export type StagingConsentDecision = "not_applicable" | "ready" | "signature_required";

export function stagingConsentDecision(
  config: StagingConfig,
  booking: StagingBooking,
  ticket: string | string[] | undefined,
  now = Math.floor(Date.now() / 1000)
): StagingConsentDecision {
  if (!isFirstVisitConsentStaging(config)) return "not_applicable";
  if (config.eventTypeId && String(booking.eventTypeId) !== config.eventTypeId) {
    return "not_applicable";
  }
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

export function verifiedStagingBookingKey(ticket: string) {
  const [draftRef] = ticket.split(".");
  if (!draftRef) throw new Error("Missing staging consent draft");
  return "consent-staging:" + createHash("sha256").update(draftRef).digest("hex");
}
