import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { prisma } from "@calcom/prisma";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { recentPatients } from "~/bookings/lib/pastPatients";

const searchInput = z.object({ query: z.string().trim().min(2).max(100) });
const noStore = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });
  if (!session?.user?.id) return NextResponse.json({}, { status: 401, headers: noStore });
  if (session.user.role !== "ADMIN" || session.user.impersonatedBy) {
    return NextResponse.json({}, { status: 403, headers: noStore });
  }

  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({}, { status: 415, headers: noStore });
  }
  const input = searchInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({}, { status: 400, headers: noStore });

  const term = input.data.query.replace(/[\\_%]/g, "\\$&");
  const bookings = await prisma.booking.findMany({
    where: {
      userId: session.user.id,
      status: "ACCEPTED",
      endTime: { lte: new Date() },
      // Historical personal bookings can belong to older or renamed event types.
      attendees: {
        some: {
          OR: [
            { name: { contains: term, mode: "insensitive" } },
            { email: { contains: term, mode: "insensitive" } },
          ],
        },
      },
    },
    orderBy: [{ startTime: "desc" }, { id: "desc" }],
    take: 100,
    select: {
      responses: true,
      customInputs: true,
      eventType: { select: { bookingFields: true } },
      attendees: { orderBy: { id: "asc" }, take: 1, select: { name: true, email: true, phoneNumber: true } },
    },
  });
  return NextResponse.json(recentPatients(bookings, input.data.query), { headers: noStore });
}
