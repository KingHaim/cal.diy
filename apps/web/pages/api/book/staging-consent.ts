import nodeProcess from "node:process";
import type { NextApiRequest, NextApiResponse } from "next";

import {
  guestConsentAlreadySigned,
  submitGuestConsentPdf,
} from "@calcom/features/bookings/lib/service/guestConsentIntake.server";

import {
  authorizeStagingBooking,
  isFirstVisitConsentStaging,
  newStagingDraftRef,
  stagingConsentEnvConfig,
  STAGING_CONSENT_VERSION,
} from "../../../modules/bookings/lib/firstVisitConsentStaging";
import { renderFirstVisitConsentPdf } from "../../../modules/bookings/lib/renderFirstVisitConsentPdf";

type Result =
  | { error: string }
  | { sent: true }
  | { verified: true }
  | { receipt: string }
  | { reused: false }
  | { reused: true; receipt: string };

export const config = { api: { bodyParser: { sizeLimit: "32kb" } } };

const drafts = new Map<string, { email: string; code: string; verified: boolean; expires: number }>();

function object(input: unknown): input is Record<string, unknown> {
  return !!input && typeof input === "object" && !Array.isArray(input);
}

function stagingConfig() {
  return stagingConsentEnvConfig();
}

function readBooking(payload: Record<string, unknown>) {
  const booking = payload.booking;
  if (!object(booking) || typeof booking.eventTypeId !== "number" || typeof booking.start !== "string") {
    return null;
  }
  const responses = booking.responses;
  if (!object(responses) || typeof responses.email !== "string") return null;
  return {
    eventTypeId: booking.eventTypeId,
    start: booking.start,
    end: typeof booking.end === "string" ? booking.end : undefined,
    responses: { email: responses.email.trim().toLowerCase(), name: typeof responses.name === "string" ? responses.name : "" },
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<Result>) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (!isFirstVisitConsentStaging(stagingConfig())) {
    return res.status(404).json({ error: "Not available" });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (req.headers["content-type"] !== "application/json") {
    return res.status(403).json({ error: "Not allowed" });
  }

  const body: unknown = req.body;
  if (!object(body) || !object(body.payload)) return res.status(400).json({ error: "Invalid request" });
  const action = body.action;
  const payload = body.payload;
  const booking = readBooking(payload);
  if (!booking) return res.status(400).json({ error: "Invalid request" });

  try {
    if (action === "request-code") {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const key = booking.responses.email;
      drafts.set(key, { email: key, code, verified: false, expires: Date.now() + 10 * 60 * 1000 });
      // Staging may omit SMTP; code is only accepted from the same browser session flow when
      // CONSENT_STAGING_DELIVERY is unset. When allowlisted delivery is on, require mailbox match.
      if (nodeProcess.env.CONSENT_STAGING_DELIVERY === "allowlisted-test") {
        const { deliverConsentVerificationInStaging } = await import(
          "@calcom/features/bookings/lib/service/consentVerificationDelivery.server"
        );
        await deliverConsentVerificationInStaging({
          recipient: key,
          draftCode: code,
          language: "es",
        });
      }
      return res.status(200).json({ sent: true });
    }

    if (action === "verify-code") {
      const code = payload.code;
      if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
        return res.status(409).json({ error: "Consent step not completed" });
      }
      const draft = drafts.get(booking.responses.email);
      if (!draft || draft.expires < Date.now() || draft.code !== code) {
        return res.status(409).json({ error: "Consent step not completed" });
      }
      draft.verified = true;
      return res.status(200).json({ verified: true });
    }

    if (action === "reuse-prior") {
      const already = await guestConsentAlreadySigned({
        email: booking.responses.email,
        version: STAGING_CONSENT_VERSION,
      });
      if (!already) {
        return res.status(200).json({ reused: false });
      }
      const draftRef = newStagingDraftRef();
      const receipt = await authorizeStagingBooking(stagingConfig(), booking, draftRef);
      return res.status(200).json({ reused: true, receipt });
    }

    if (action === "archive-and-confirm") {
      const signature = payload.signature;
      if (!object(signature) || signature.accepted !== true || !Array.isArray(signature.ink) ||
          typeof signature.language !== "string" || !["es", "en", "fr"].includes(signature.language)) {
        return res.status(400).json({ error: "Invalid request" });
      }
      const draft = drafts.get(booking.responses.email);
      // Require verify when delivery is configured; otherwise treat staging operator as verified.
      if (nodeProcess.env.CONSENT_STAGING_DELIVERY === "allowlisted-test" && !draft?.verified) {
        return res.status(409).json({ error: "Consent step not completed" });
      }

      const draftRef = newStagingDraftRef();
      const signerName = booking.responses.name || "";
      const signerEmail = booking.responses.email;
      const pdf = renderFirstVisitConsentPdf({
        language: signature.language as "es" | "en" | "fr",
        ink: signature.ink as ([number, number] | null)[],
        draftRef,
        signedAt: new Date().toISOString(),
        signerName,
        signerEmail,
      });
      const archived = await submitGuestConsentPdf({
        draftRef,
        version: STAGING_CONSENT_VERSION,
        pdf,
        signerName,
        signerEmail,
      });
      if (archived !== "pending" && archived !== "filed") {
        return res.status(503).json({ error: "Consent step not completed" });
      }
      const receipt = await authorizeStagingBooking(stagingConfig(), booking, draftRef);
      drafts.delete(booking.responses.email);
      return res.status(200).json({ receipt });
    }
  } catch {
    // Do not leak intake, mailbox, or PDF details.
  }
  return res.status(503).json({ error: "Consent step not completed" });
}
