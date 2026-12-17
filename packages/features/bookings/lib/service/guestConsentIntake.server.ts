import nodeProcess from "node:process";

/**
 * Server-only transport. This module does not mount a route or start a booking.
 * Use only after the backend has verified the signer and generated the exact PDF.
 */
type Input = {
  draftRef: string;
  version: string;
  pdf: Uint8Array;
  /** Review hint only — never used to auto-link a chart. */
  signerName?: string;
  signerEmail?: string;
};

export async function submitGuestConsentPdf(input: Input): Promise<"pending" | "filed"> {
  // Read via node:process so Next cannot freeze these to empty build-time values.
  const enabled = nodeProcess.env["CONSENT_GUEST_INTAKE_ENABLED"];
  const token = nodeProcess.env["CONSENT_GUEST_INTAKE_TOKEN"] || "";
  const endpoint = nodeProcess.env["CONSENT_GUEST_INTAKE_ORIGIN"] || "";
  if (typeof window !== "undefined" || enabled !== "1") {
    throw new Error("Guest consent intake disabled");
  }
  if (!/^[A-Za-z0-9_-]{43,128}$/.test(token) || !endpoint) throw new Error("Missing guest intake configuration");
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new Error("Invalid guest intake configuration");
  }
  const isLoopbackTest = process.env.NODE_ENV === "test" &&
    url.protocol === "http:" && url.hostname === "127.0.0.1";
  if ((url.protocol !== "https:" && !isLoopbackTest) || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Invalid guest intake configuration");
  }
  if (!/^[A-Za-z0-9_-]{16,100}$/.test(input.draftRef) || !/^[A-Za-z0-9._-]{1,80}$/.test(input.version) ||
      input.pdf.byteLength < 16 || input.pdf.byteLength > 1_000_000 ||
      Buffer.from(input.pdf.subarray(0, 5)).toString("ascii") !== "%PDF-") {
    throw new Error("Invalid consent evidence");
  }
  const signerName = typeof input.signerName === "string" ? input.signerName.trim().slice(0, 120) : "";
  const signerEmail = typeof input.signerEmail === "string" ? input.signerEmail.trim().toLowerCase().slice(0, 254) : "";
  const signerHint =
    signerName || signerEmail
      ? Buffer.from(JSON.stringify({ name: signerName, email: signerEmail }), "utf8").toString("base64url")
      : "";
  if (signerHint.length > 600) throw new Error("Invalid consent evidence");

  try {
    const response = await fetch(new URL("/internal/booking-consent/guest", url), {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/pdf",
        "X-Booking-Draft": input.draftRef,
        "X-Consent-Version": input.version,
        ...(signerHint ? { "X-Consent-Signer": signerHint } : {}),
      },
      body: Buffer.from(input.pdf),
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error("Intake rejected the request");
    const result = await response.json();
    if (result?.status !== "pending" && result?.status !== "filed") throw new Error("No archive acknowledgment");
    return result.status;
  } catch {
    // Don't report endpoint, credentials, PDF, or information supplied by the receiver.
    throw new Error("Guest consent intake unavailable");
  }
}
