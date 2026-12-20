import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { expect, type Page } from "@playwright/test";

import { prisma } from "@calcom/prisma";

import { test } from "./lib/fixtures";

const SHOTS = path.join(process.cwd(), "docs/verification/screenshots");
const VIEWPORTS = [
  { name: "320", width: 320, height: 800 },
  { name: "390", width: 390, height: 844 },
  { name: "768", width: 768, height: 1024 },
  { name: "1440", width: 1440, height: 900 },
] as const;

const LEGAL = [
  {
    slug: "booking-terms",
    en: "Booking Terms & Conditions",
    es: "Condiciones de reserva",
    fr: "Conditions de réservation",
  },
  {
    slug: "privacy",
    en: "Privacy Policy",
    es: "Política de privacidad",
    fr: "Politique de confidentialité",
  },
  { slug: "legal-notice", en: "Legal notice", es: "Aviso legal", fr: "Mentions légales" },
  {
    slug: "cookies",
    en: "Cookie Policy",
    es: "Política de cookies",
    fr: "Politique relative aux cookies",
  },
] as const;

type Result = { name: string; ok: boolean; detail: string };
const results: Result[] = [];

async function shot(page: Page, name: string) {
  mkdirSync(SHOTS, { recursive: true });
  const file = path.join(SHOTS, `${name}.png`);
  const dialog = page.getByRole("dialog");
  if ((await dialog.count()) > 0) {
    await dialog.screenshot({ path: file });
    return;
  }
  const confirm = page.getByTestId("confirm-book-button");
  if ((await confirm.count()) > 0) {
    await confirm.locator("xpath=ancestor::form[1]").screenshot({ path: file });
    return;
  }
  await page.screenshot({ path: file, fullPage: true });
}

async function record(name: string, run: () => Promise<string>) {
  try {
    const detail = await run();
    results.push({ name, ok: true, detail });
  } catch (error) {
    const detail = error instanceof Error ? error.message.split("\n")[0] : "failed";
    results.push({ name, ok: false, detail });
    throw error;
  }
}

async function pickSlot(page: Page, dayIndex: number) {
  const incrementMonth = page.getByTestId("incrementMonth");
  await incrementMonth.waitFor();
  await page.locator('[data-testid="day"][data-disabled="false"]').first().waitFor();
  const scheduleResponse = page.waitForResponse(
    (resp) => resp.url().includes("getSchedule") && resp.status() === 200
  );
  await incrementMonth.click();
  await scheduleResponse;
  const day = page.locator('[data-testid="day"][data-disabled="false"]').nth(dayIndex);
  await day.waitFor();
  await day.click();
  const slot = page.locator('[data-testid="time"]').first();
  await slot.waitFor();
  await slot.click();
}

async function fillPatient(page: Page, name: string, email: string) {
  await page.fill('[name="name"]', name);
  await page.fill('[name="email"]', email);
  const address = page.getByRole("textbox", {
    name: /enter address|ingrese la dirección|entrer une adresse/i,
  });
  await address.fill("12 Synthetic Street, Estepona");
}

test.afterAll(() => {
  mkdirSync(path.join(process.cwd(), "docs/verification"), { recursive: true });
  writeFileSync(
    path.join(process.cwd(), "docs/verification/results.json"),
    JSON.stringify(results, null, 2)
  );
});

test("homepage, legal pages and viewports", async ({ page }) => {
  await record("homepage", async () => {
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/");
      await expect(page.getByRole("heading", { name: "Haim Ganancia" })).toBeVisible();
      await expect(page.getByRole("img", { name: "Haim Ganancia" })).toBeVisible();
      await shot(page, `homepage-${viewport.name}`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: "English" }).click();
    await expect(page.getByRole("link", { name: "1 hour" })).toHaveAttribute(
      "href",
      "/haimphysio/physiotherapy-session"
    );
    await shot(page, "homepage-en-durations-1440");
    await page.getByRole("button", { name: "Change language" }).click();
    await page.getByRole("button", { name: "Español" }).click();
    await expect(page.getByRole("link", { name: "1 hora" })).toBeVisible();
    await shot(page, "homepage-es-durations-1440");
    await page.getByRole("button", { name: "Cambiar idioma" }).click();
    await page.getByRole("button", { name: "Français" }).click();
    await expect(page.getByRole("link", { name: "1 heure" })).toBeVisible();
    await shot(page, "homepage-fr-durations-1440");
    return "homepage rendered in en, es and fr";
  });

  await record("legal-pages", async () => {
    for (const doc of LEGAL) {
      for (const lang of ["en", "es", "fr"] as const) {
        await page.setViewportSize({ width: lang === "en" ? 320 : 1440, height: 900 });
        await page.goto(`/${doc.slug}?lang=${lang}`);
        await expect(page.getByRole("heading", { level: 1 })).toContainText(doc[lang]);
        await shot(page, `${doc.slug}-${lang}-${lang === "en" ? "320" : "1440"}`);
      }
    }
    return "four legal documents in en, es and fr";
  });
});

test("patient booking, persistence, cancel and reschedule", async ({ page }) => {
  const journeys = [
    {
      lang: "en",
      path: "/haimphysio/physiotherapy-session",
      terms: "Booking Terms & Conditions",
      privacy: "Privacy Policy",
      dayIndex: 0,
    },
    {
      lang: "es",
      path: "/haimphysio/sesion-de-1-hora",
      terms: "Condiciones de reserva",
      privacy: "Política de privacidad",
      dayIndex: 1,
    },
    {
      lang: "fr",
      path: "/haimphysio/seance-d-1-heure",
      terms: "Conditions de réservation",
      privacy: "Politique de confidentialité",
      dayIndex: 2,
    },
  ] as const;

  let englishUid = "";

  for (const journey of journeys) {
    await record(`booking-${journey.lang}`, async () => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(journey.path);
      await pickSlot(page, journey.dayIndex);
      await shot(page, `booker-slot-${journey.lang}-1440`);
      const email = `patient.${journey.lang}.${Date.now()}@example.com`;
      await fillPatient(page, `Synthetic ${journey.lang}`, email);
      const terms = page.getByTestId("booking-terms-acknowledgement");
      const privacy = page.getByTestId("privacy-acknowledgement");
      await expect(terms).not.toBeChecked();
      await expect(privacy).not.toBeChecked();
      await expect(page.getByText(journey.terms).first()).toBeVisible();
      await expect(page.getByText(journey.privacy).first()).toBeVisible();
      await page.getByText(journey.privacy).first().scrollIntoViewIfNeeded();
      await shot(page, `booker-form-${journey.lang}-1440`);
      for (const viewport of VIEWPORTS) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await shot(page, `booker-form-${journey.lang}-${viewport.name}`);
      }
      await page.setViewportSize({ width: 1440, height: 900 });
      await terms.check();
      await privacy.check();
      const response = page.waitForResponse(
        (item) => item.url().includes("/api/book/event") && item.request().method() === "POST",
        { timeout: 30_000 }
      );
      await page.locator('[data-testid="confirm-book-button"]').click();
      const booked = await response;
      expect(booked.status(), await booked.text()).toBe(200);
      await expect(page.getByTestId("success-page")).toBeVisible();
      await shot(page, `booking-success-${journey.lang}-1440`);
      const uid = new URL(page.url()).pathname.split("/").filter(Boolean).pop() ?? "";
      const rows = await prisma.$queryRaw<
        Array<{ documentType: string; actor: string; eventType: string }>
      >`
        SELECT a."documentType", a.actor, a."eventType"
        FROM "LegalAcknowledgement" a
        JOIN "Booking" b ON b.id = a."bookingId"
        WHERE b.uid = ${uid}
      `;
      expect(rows).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            documentType: "TERMS",
            actor: "PATIENT",
            eventType: "TERMS_ACCEPTED",
          }),
          expect.objectContaining({
            documentType: "PRIVACY",
            actor: "PATIENT",
            eventType: "PRIVACY_ACKNOWLEDGED",
          }),
        ])
      );
      if (journey.lang === "en") englishUid = uid;
      return `uid ${uid} persisted two patient acknowledgements`;
    });
  }

  await record("cancel", async () => {
    expect(englishUid).not.toBe("");
    await page.goto(`/booking/${englishUid}`);
    await page.getByTestId("cancel").click();
    await page.getByTestId("confirm_cancel").click();
    await expect(page.getByTestId("cancelled-headline")).toBeVisible({ timeout: 20_000 });
    await shot(page, "booking-cancelled-en-1440");
    return `cancelled ${englishUid}`;
  });

  await record("reschedule", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/haimphysio/sesion-de-1-hora");
    await pickSlot(page, 3);
    await fillPatient(page, "Synthetic reschedule", `reschedule.${Date.now()}@example.com`);
    await page.getByTestId("booking-terms-acknowledgement").check();
    await page.getByTestId("privacy-acknowledgement").check();
    await page.locator('[data-testid="confirm-book-button"]').click();
    await expect(page.getByTestId("success-page")).toBeVisible();
    const uid = new URL(page.url()).pathname.split("/").filter(Boolean).pop() ?? "";
    await page.getByTestId("reschedule-link").click();
    await pickSlot(page, 4);
    await expect(page.getByTestId("booking-terms-acknowledgement")).not.toBeChecked();
    await page.getByTestId("booking-terms-acknowledgement").check();
    await page.getByTestId("privacy-acknowledgement").check();
    await page.locator('[data-testid="confirm-reschedule-button"]').click();
    await expect(page.getByTestId("success-page")).toBeVisible();
    const nextUid = new URL(page.url()).pathname.split("/").filter(Boolean).pop() ?? "";
    expect(nextUid).not.toBe(uid);
    const rows = await prisma.$queryRaw<Array<{ actor: string; eventType: string }>>`
      SELECT actor, "eventType" FROM "LegalAcknowledgement" a
      JOIN "Booking" b ON b.id = a."bookingId"
      WHERE b.uid = ${nextUid}
    `;
    expect(rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ actor: "PATIENT", eventType: "TERMS_ACCEPTED" }),
        expect.objectContaining({ actor: "PATIENT", eventType: "PRIVACY_ACKNOWLEDGED" }),
      ])
    );
    await shot(page, "booking-rescheduled-es-390");
    return `rescheduled ${uid} to ${nextUid} with a new patient acknowledgement`;
  });
});

test("administrative booking does not record patient acceptance", async ({ page }) => {
  await record("admin-booking", async () => {
    const csrf = await page.context().request.get("/api/auth/csrf");
    const { csrfToken } = (await csrf.json()) as { csrfToken: string };
    const login = await page.context().request.post("/api/auth/callback/credentials", {
      data: {
        email: "haimphysio.local@example.com",
        password: process.env.LOCAL_VERIFY_PASSWORD ?? "local-verify-only",
        callbackURL: "http://localhost:3000",
        redirect: "false",
        json: "true",
        csrfToken,
      },
    });
    expect(login.status()).toBe(200);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/haimphysio/physiotherapy-session");
    await pickSlot(page, 5);
    await fillPatient(page, "Synthetic Admin Patient", `admin.book.${Date.now()}@example.com`);
    await expect(page.getByTestId("admin-booking-legal-notice")).toBeVisible();
    await expect(page.getByTestId("booking-terms-acknowledgement")).toHaveCount(0);
    await shot(page, "admin-booking-768");
    const response = page.waitForResponse(
      (item) => item.url().includes("/api/book/event") && item.request().method() === "POST",
      { timeout: 30_000 }
    );
    await page.locator('[data-testid="confirm-book-button"]').click();
    const booked = await response;
    expect(booked.status(), await booked.text()).toBe(200);
    await expect(page.getByTestId("success-page")).toBeVisible();
    const uid = new URL(page.url()).pathname.split("/").filter(Boolean).pop() ?? "";
    const rows = await prisma.$queryRaw<Array<{ actor: string; eventType: string }>>`
      SELECT actor, "eventType" FROM "LegalAcknowledgement" a
      JOIN "Booking" b ON b.id = a."bookingId"
      WHERE b.uid = ${uid}
    `;
    expect(rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ actor: "ADMINISTRATOR", eventType: "TERMS_PENDING" }),
        expect.objectContaining({ actor: "ADMINISTRATOR", eventType: "PRIVACY_PENDING" }),
      ])
    );
    await shot(page, "admin-booking-success-768");
    return `admin booking ${uid} stored pending acknowledgements`;
  });
});
