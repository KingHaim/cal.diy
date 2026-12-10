import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { FeaturesRepository } from "@calcom/features/flags/features.repository";
import { prisma } from "@calcom/prisma";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import type { PageProps } from "app/_types";
import { _generateMetadata, getTranslate } from "app/_utils";
import { ShellMainAppDir } from "app/(use-page-wrapper)/(main-nav)/ShellMainAppDir";
import { cookies, headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { patientAppointmentSlugs } from "~/bookings/lib/pastPatients";
import { validStatuses } from "~/bookings/lib/validStatuses";
import BookingsList from "~/bookings/views/bookings-view";

const querySchema = z.object({
  status: z.enum(validStatuses),
});

export const generateMetadata = async ({ params }: { params: Promise<{ status: string }> }) =>
  await _generateMetadata(
    (t) => t("bookings"),
    (t) => t("bookings_description"),
    undefined,
    undefined,
    `/bookings/${(await params).status}`
  );

const Page = async ({ params }: PageProps) => {
  const parsed = querySchema.safeParse(await params);
  if (!parsed.success) {
    redirect("/bookings/upcoming");
  }
  const t = await getTranslate();
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });

  if (!session?.user?.id) {
    return redirect("/auth/login");
  }

  const userId = session.user.id;
  const featuresRepository = new FeaturesRepository(prisma);

  // No teams in cal.diy, so canReadOthersBookings is always false.
  const canReadOthersBookings = false;

  const [bookingAuditEnabled, bookingsV3Enabled] = await Promise.all([
    featuresRepository.checkIfUserHasFeature(userId, "booking-audit"),
    featuresRepository.checkIfUserHasFeature(userId, "bookings-v3"),
  ]);

  const username = session.user.username;
  const appointmentTypes =
    username && session.user.role === "ADMIN" && !session.user.impersonatedBy
      ? await prisma.eventType.findMany({
          where: {
            OR: [{ userId }, { users: { some: { id: userId } } }],
            teamId: null,
            hidden: false,
            slug: { in: patientAppointmentSlugs },
          },
          orderBy: [{ length: "asc" }, { title: "asc" }],
          select: { id: true, title: true, slug: true },
        })
      : [];

  return (
    <ShellMainAppDir
      {...(!bookingsV3Enabled
        ? {
            heading: t("bookings"),
            subtitle: t("bookings_description"),
          }
        : {})}>
      {username && appointmentTypes.length > 0 && (
        <details className="border-subtle mb-4 rounded-lg border p-3">
          <summary className="text-emphasis cursor-pointer text-sm font-medium">
            {t("appointment_add")}
          </summary>
          <ul className="mt-2 space-y-1">
            {appointmentTypes.map((type) => (
              <li key={type.id}>
                <Link
                  className="text-emphasis block rounded px-2 py-1 text-sm underline"
                  href={`/${encodeURIComponent(username)}/${encodeURIComponent(type.slug)}?bookForPatient=1`}>
                  {type.title}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
      <BookingsList
        status={parsed.data.status}
        userId={userId}
        permissions={{ canReadOthersBookings }}
        bookingsV3Enabled={bookingsV3Enabled}
        bookingAuditEnabled={bookingAuditEnabled}
      />
    </ShellMainAppDir>
  );
};

export default Page;
