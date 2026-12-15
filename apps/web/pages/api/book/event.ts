import process from "node:process";
import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { getRegularBookingService } from "@calcom/features/bookings/di/RegularBookingService.container";
import { BotDetectionService } from "@calcom/features/bot-detection";
import { EventTypeRepository } from "@calcom/features/eventtypes/repositories/eventTypeRepository";
import { FeaturesRepository } from "@calcom/features/flags/features.repository";
import { checkRateLimitAndThrowError } from "@calcom/lib/checkRateLimitAndThrowError";
import getIP from "@calcom/lib/getIP";
import { HttpError } from "@calcom/lib/http-error";
import { checkCfTurnstileToken } from "@calcom/lib/server/checkCfTurnstileToken";
import { defaultResponder } from "@calcom/lib/server/defaultResponder";
import { piiHasher } from "@calcom/lib/server/PiiHasher";
import type { TraceContext } from "@calcom/lib/tracing";
import { prisma } from "@calcom/prisma";
import { CreationSource } from "@calcom/prisma/enums";
import type { NextApiRequest } from "next";

import { consentFixtureDecision, saveFixtureBookingOnce, verifiedFixtureBookingKey } from "../../../modules/bookings/lib/consentFixtureDecision";
import {
  stagingConsentDecision,
  verifiedStagingBookingKey,
} from "../../../modules/bookings/lib/firstVisitConsentStaging";

async function handler(req: NextApiRequest & { userId?: number; traceContext: TraceContext }) {
  const userIp = getIP(req);

  if (process.env.NEXT_PUBLIC_CLOUDFLARE_USE_TURNSTILE_IN_BOOKER === "1") {
    await checkCfTurnstileToken({
      token: req.body["cfToken"] as string,
      remoteIp: userIp,
    });
  }

  // Check for bot detection using feature flag
  const featuresRepository = new FeaturesRepository(prisma);
  const eventTypeRepository = new EventTypeRepository(prisma);
  const botDetectionService = new BotDetectionService(featuresRepository, eventTypeRepository);

  await botDetectionService.checkBotDetection({
    eventTypeId: req.body.eventTypeId,
    headers: req.headers,
  });

  await checkRateLimitAndThrowError({
    rateLimitingType: "core",
    identifier: `createBooking:${piiHasher.hash(userIp)}`,
  });

  // Test-only seam: disabled for every deployed build and every real patient.
  const config = {
    nodeEnv: process.env.NODE_ENV,
    enabled: process.env.FIRST_VISIT_CONSENT_FIXTURE,
    eventTypeId: process.env.FIRST_VISIT_CONSENT_FIXTURE_EVENT_TYPE_ID,
    secret: process.env.FIRST_VISIT_CONSENT_FIXTURE_RECEIPT_KEY,
  };
  const receipt = req.headers["x-first-visit-consent-fixture"];
  const consentFixture = consentFixtureDecision(config, req.body, receipt);
  if (consentFixture === "signature_required") {
    throw new HttpError({ statusCode: 409, message: "first_visit_signature_required" });
  }

  // Private staging only — blocked when NEXT_PUBLIC_WEBAPP_URL is the live booking host.
  const stagingConfig = {
    enabled: process.env.FIRST_VISIT_CONSENT_STAGING,
    webappUrl: process.env.NEXT_PUBLIC_WEBAPP_URL,
    secret: process.env.FIRST_VISIT_CONSENT_STAGING_RECEIPT_KEY,
    eventTypeId: process.env.FIRST_VISIT_CONSENT_STAGING_EVENT_TYPE_ID,
  };
  const stagingReceipt = req.headers["x-first-visit-consent-staging"];
  const stagingConsent = stagingConsentDecision(stagingConfig, req.body, stagingReceipt);
  if (stagingConsent === "signature_required") {
    throw new HttpError({ statusCode: 409, message: "first_visit_signature_required" });
  }

  const session = await getServerSession({ req });
  /* To mimic API behavior and comply with types */
  req.body = {
    ...req.body,
    creationSource: CreationSource.WEBAPP,
  };

  const regularBookingService = getRegularBookingService();
  const fixtureBookingKey = consentFixture === "ready" ? verifiedFixtureBookingKey(config, receipt) : undefined;
  const stagingBookingKey = stagingConsent === "ready" && typeof stagingReceipt === "string"
    ? verifiedStagingBookingKey(stagingReceipt)
    : undefined;
  const create = () => regularBookingService.createBooking({
    bookingData: req.body,
    bookingMeta: {
      userId: session?.user?.id || -1,
      hostname: req.headers.host || "",
      forcedSlug: req.headers["x-cal-force-slug"] as string | undefined,
      traceContext: req.traceContext,
      fixtureBookingKey: fixtureBookingKey || stagingBookingKey,
    },
  });
  const bookingKey = fixtureBookingKey || stagingBookingKey;
  if (!bookingKey) return create();

  // A replay of this synthetic/staging request returns only the summary needed for the confirmation page.
  return saveFixtureBookingOnce(async () => {
    const saved = await prisma.booking.findUnique({
      where: { idempotencyKey: bookingKey },
      select: { id: true, uid: true, eventTypeId: true, startTime: true, endTime: true, status: true },
    });
    if (saved && (
      saved.eventTypeId !== req.body.eventTypeId ||
      saved.startTime.getTime() !== Date.parse(req.body.start) ||
      saved.endTime.getTime() !== Date.parse(req.body.end)
    )) throw new HttpError({ statusCode: 409, message: "consent_fixture_booking_mismatch" });
    return saved;
  }, create);
}

export default defaultResponder(handler, "/api/book/event");
