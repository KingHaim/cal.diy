import type {
  FixtureSignature,
  FixtureVerification,
} from "../components/BookEventForm/FirstVisitConsentPreview";

export type BrowserConsentFixture = FixtureVerification & {
  archiveAndConfirm: (signature: FixtureSignature) => Promise<void>;
};

export const browserConsentFixture: BrowserConsentFixture = {
  async requestCode() {
    await call("request-code", {}, (result) => result.sent === true);
  },
  async verifyCode(code) {
    await call("verify-code", { code }, (result) => result.verified === true);
  },
  async archiveAndConfirm(signature) {
    await call("archive-and-confirm", signature, (result) =>
      typeof result.reservation === "string" && /^[a-f0-9]{32}$/.test(result.reservation)
    );
  },
};

async function call(
  action: string,
  payload: object,
  accepted: (result: Record<string, unknown>) => boolean
): Promise<void> {
  const response = await fetch("/api/book/private-consent-preview", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Consent preview unavailable");
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || Array.isArray(result) ||
      !accepted(result as Record<string, unknown>)) throw new Error("Consent preview not acknowledged");
}
