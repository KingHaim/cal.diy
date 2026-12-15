import { pathToFileURL } from "node:url";

/** No patient data, no mutation and no browser route. */
export async function verifyPhysioConsentConnection(env = process.env, send = fetch) {
  if (env.BOOKING_CONSENT_CONNECTION_MODE !== "probe") {
    throw new Error("Consent connection probe is off");
  }
  const token = env.BOOKING_CONSENT_SERVICE_TOKEN || "";
  const origin = env.BOOKING_CONSENT_PHYSIO_ORIGIN || "";
  if (!/^[A-Za-z0-9_-]{43,128}$/.test(token)) {
    throw new Error("Consent connection token is not configured");
  }
  let url;
  try {
    url = new URL(origin);
  } catch {
    throw new Error("Invalid consent connection origin");
  }
  const loopback = env.NODE_ENV === "test" && url.protocol === "http:" &&
    url.hostname === "127.0.0.1" && Boolean(url.port);
  if ((!loopback && url.origin !== "https://app.haimphysio.com") ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Invalid consent connection origin");
  }
  try {
    const response = await send(new URL("/internal/booking-consent/ready", url), {
      method: "GET",
      headers: { Authorization: "Bearer " + token, Accept: "application/json" },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error("Probe rejected");
    const result = await response.json();
    if (result?.connection !== "verified" || result?.clinical_intake !== "off") {
      throw new Error("Probe response mismatched");
    }
    return { connection: "verified", clinical_intake: "off" };
  } catch {
    throw new Error("Physio App consent connection could not be verified");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(JSON.stringify(await verifyPhysioConsentConnection()));
  } catch {
    console.error("Physio App consent connection could not be verified");
    process.exitCode = 1;
  }
}
