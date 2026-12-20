import { timingSafeEqual } from "node:crypto";
import process from "node:process";
import { prisma } from "@calcom/prisma";
import { BookingStatus } from "@calcom/prisma/enums";
import type { NextApiRequest, NextApiResponse } from "next";

const TOKEN_RE = /^[A-Za-z0-9_-]{43,128}$/;

type BookingPayload = {
  uid: string;
  status: string;
  title: string;
  startTime: string;
  endTime: string;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string;
};

function authorized(header: string | undefined, token: string) {
  const expected = Buffer.from("Bearer " + token);
  const supplied = Buffer.from(header || "");
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ bookings: BookingPayload[] } | { error: string }>
) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");

  const token = process.env["PHYSIO_APPOINTMENT_SYNC_TOKEN"] || "";
  if (!TOKEN_RE.test(token)) {
    return res.status(404).json({ error: "Not available" });
  }
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!authorized(typeof req.headers.authorization === "string" ? req.headers.authorization : "", token)) {
    return res.status(401).json({ error: "not authorized" });
  }

  const now = new Date();
  const from = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const to = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  const bookings = await prisma.booking.findMany({
    where: {
      startTime: { gte: from, lte: to },
      status: {
        in: [BookingStatus.ACCEPTED, BookingStatus.CANCELLED, BookingStatus.REJECTED, BookingStatus.PENDING],
      },
    },
    select: {
      uid: true,
      status: true,
      title: true,
      startTime: true,
      endTime: true,
      attendees: {
        select: { name: true, email: true, phoneNumber: true },
        take: 1,
        orderBy: { id: "asc" },
      },
    },
    orderBy: { startTime: "asc" },
    take: 200,
  });

  return res.status(200).json({
    bookings: bookings.map((booking) => {
      const attendee = booking.attendees[0];
      return {
        uid: booking.uid,
        status: String(booking.status).toLowerCase(),
        title: booking.title,
        startTime: booking.startTime.toISOString(),
        endTime: booking.endTime.toISOString(),
        attendeeName: attendee?.name || "Booking Fisio",
        attendeeEmail: attendee?.email || "",
        attendeePhone: attendee?.phoneNumber || "",
      };
    }),
  });
}
