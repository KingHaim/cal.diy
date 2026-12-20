/**
 * Synthetic practitioner and home-visit event types for local verification.
 * Uses the database named by DATABASE_URL. Does not print credentials.
 */
import { hashPassword } from "@calcom/lib/auth/hashPassword";
import { DEFAULT_SCHEDULE, getAvailabilityFromSchedule } from "@calcom/lib/availability";
import prisma from "@calcom/prisma";

const EVENTS: Array<[string, string, number]> = [
  ["Physiotherapy session", "physiotherapy-session", 60],
  ["120 minutes session", "120-minutes-session", 120],
  ["180 minutes session", "180-minutes-session", 180],
  ["Sesión de 1 hora", "sesion-de-1-hora", 60],
  ["Sesión de 2 horas", "sesion-de-2-horas", 120],
  ["Sesión de 3 horas", "sesion-de-3-horas", 180],
  ["Séance d'1 heure", "seance-d-1-heure", 60],
  ["Séance de 2 heures", "seance-de-2-heures", 120],
  ["Séance de 3 heures", "seance-de-3-heures", 180],
];

async function main() {
  const email = "haimphysio.local@example.com";
  const username = "haimphysio";
  const passwordHash = await hashPassword(process.env.LOCAL_VERIFY_PASSWORD ?? "local-verify-only");

  const user = await prisma.user.upsert({
    where: { email_username: { email, username } },
    update: {
      name: "Haim Ganancia",
      role: "ADMIN",
      completedOnboarding: true,
      emailVerified: new Date(),
      locale: "en",
      timeZone: "Europe/Madrid",
    },
    create: {
      email,
      username,
      name: "Haim Ganancia",
      role: "ADMIN",
      completedOnboarding: true,
      emailVerified: new Date(),
      locale: "en",
      timeZone: "Europe/Madrid",
    },
  });

  await prisma.userPassword.upsert({
    where: { userId: user.id },
    update: { hash: passwordHash },
    create: { hash: passwordHash, userId: user.id },
  });

  let schedule = await prisma.schedule.findFirst({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!schedule) {
    schedule = await prisma.schedule.create({
      data: {
        userId: user.id,
        name: "Working Hours",
        availability: { createMany: { data: getAvailabilityFromSchedule(DEFAULT_SCHEDULE) } },
      },
      select: { id: true },
    });
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { defaultScheduleId: schedule.id },
  });

  for (const [title, slug, length] of EVENTS) {
    const existing = await prisma.eventType.findFirst({
      where: { slug, userId: user.id },
      select: { id: true },
    });
    if (existing) continue;
    await prisma.eventType.create({
      data: {
        title,
        slug,
        length,
        userId: user.id,
        scheduleId: schedule.id,
        interfaceLanguage: slug.startsWith("sesion") ? "es" : slug.startsWith("seance") ? "fr" : "en",
        locations: [{ type: "attendeeInPerson" }],
        users: { connect: { id: user.id } },
      },
    });
  }

  console.log(`seeded user ${username} id=${user.id} events=${EVENTS.length}`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "seed failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
