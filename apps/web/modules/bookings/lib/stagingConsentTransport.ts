import type {
  FixtureSignature,
  FixtureVerification,
} from "../components/BookEventForm/FirstVisitConsentPreview";
import { setStagingConsentReceipt } from "./stagingConsentReceipt";

export type StagingConsentTransport = FixtureVerification & {
  archiveAndConfirm: (signature: FixtureSignature) => Promise<void>;
};

type BookingPayload = {
  eventTypeId: number;
  start: string;
  end?: string;
  responses: { email?: string; name?: string };
};

export function createStagingConsentTransport(booking: () => BookingPayload): StagingConsentTransport {
  return {
    async requestCode() {
      await call("request-code", { booking: booking() }, (result) => result.sent === true);
    },
    async verifyCode(code) {
      await call("verify-code", { booking: booking(), code }, (result) => result.verified === true);
    },
    async archiveAndConfirm(signature) {
      const result = await call(
        "archive-and-confirm",
        { booking: booking(), signature },
        (body) => typeof body.receipt === "string" && body.receipt.length >= 40
      );
      setStagingConsentReceipt(String((result as { receipt: string }).receipt));
    },
  };
}

async function call(
  action: string,
  payload: object,
  accepted: (result: Record<string, unknown>) => boolean
): Promise<Record<string, unknown>> {
  const response = await fetch("/api/book/staging-consent", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Staging consent unavailable");
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || Array.isArray(result) ||
      !accepted(result as Record<string, unknown>)) {
    throw new Error("Staging consent not acknowledged");
  }
  return result as Record<string, unknown>;
}
