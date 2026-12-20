import process from "node:process";
import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { getRecurringBookingService } from "@calcom/features/bookings/di/RecurringBookingService.container";
import { resolveLegalBooking } from "@calcom/features/bookings/lib/legal/bookingAcknowledgement";
import { assertLegalStorageReady } from "@calcom/features/bookings/lib/legal/persistLegalRecord";
import type { BookingResponse } from "@calcom/features/bookings/types";
import { checkRateLimitAndThrowError } from "@calcom/lib/checkRateLimitAndThrowError";
import getIP from "@calcom/lib/getIP";
import { HttpError } from "@calcom/lib/http-error";
import { checkCfTurnstileToken } from "@calcom/lib/server/checkCfTurnstileToken";
import { defaultResponder } from "@calcom/lib/server/defaultResponder";
import { piiHasher } from "@calcom/lib/server/PiiHasher";
import { prisma } from "@calcom/prisma";
import type { NextApiRequest } from "next";

// @TODO: Didn't look at the contents of this function in order to not break old booking page.

type PlatformParams = {
  platformClientId?: string;
  platformCancelUrl?: string;
  platformBookingUrl?: string;
  platformRescheduleUrl?: string;
  platformBookingLocation?: string;
};

type RequestMeta = {
  userId?: number;
  hostname?: string;
  forcedSlug?: string;
  noEmail?: boolean;
} & PlatformParams;

async function handler(req: NextApiRequest & RequestMeta) {
  const userIp = getIP(req);

  if (process.env.NEXT_PUBLIC_CLOUDFLARE_USE_TURNSTILE_IN_BOOKER === "1") {
    await checkCfTurnstileToken({
      token: req.body[0]["cfToken"] as string,
      remoteIp: userIp,
    });
  }

  await checkRateLimitAndThrowError({
    rateLimitingType: "core",
    identifier: `createRecurringBooking:${piiHasher.hash(userIp)}`,
  });

  const bookings = Array.isArray(req.body) ? req.body : [];
  const session = await getServerSession({ req });
  const isAdministrator = session?.user?.role === "ADMIN";
  const decisions = bookings.map((booking) =>
    resolveLegalBooking({
      isAdministrator,
      acknowledgement: booking?.legalAcknowledgement,
      languageHint: typeof booking?.language === "string" ? booking.language : undefined,
    })
  );
  const rejected = decisions.find((decision) => !decision.ok);
  if (!decisions.length || rejected) {
    throw new HttpError({
      statusCode: rejected && !rejected.ok ? rejected.statusCode : 400,
      message: rejected && !rejected.ok ? rejected.message : "legal_acknowledgement_required",
    });
  }
  const legalRecord = decisions[0].ok ? decisions[0].record : null;
  if (!legalRecord) {
    throw new HttpError({ statusCode: 400, message: "legal_acknowledgement_required" });
  }
  for (const booking of bookings) delete booking.legalAcknowledgement;
  await assertLegalStorageReady(prisma.$queryRaw.bind(prisma));
  /* To mimic API behavior and comply with types */

  const recurringBookingService = getRecurringBookingService();
  const createdBookings: BookingResponse[] = await recurringBookingService.createBooking({
    bookingData: req.body,
    bookingMeta: {
      userId: session?.user?.id || -1,
      platformClientId: req.platformClientId,
      platformCancelUrl: req.platformCancelUrl,
      platformBookingUrl: req.platformBookingUrl,
      platformRescheduleUrl: req.platformRescheduleUrl,
      platformBookingLocation: req.platformBookingLocation,
      noEmail: req.noEmail,
      legalRecord,
    },
    creationSource: "WEBAPP",
  });

  return createdBookings;
}

export const handleRecurringEventBooking = handler;

export default defaultResponder(handler);
