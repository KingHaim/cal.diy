import { readFileSync } from "node:fs";
import { expect } from "@playwright/test";
import { test } from "./lib/fixtures";
import { selectFirstAvailableTimeSlotNextMonth } from "./lib/testUtils";

test("the complete Booking app opens the synthetic signature modal without storing an appointment", async ({
  page, users, prisma,
}) => {
  test.skip(process.env.CONSENT_PRIVATE_BROWSER_SMOKE !== "1", "Only use the isolated consent job.");
  if (!/^postgresql:\/\/booking_fixture:[^@]+@127\.0\.0\.1:5547\/booking_fixture$/.test(process.env.DATABASE_URL || "")) {
    throw new Error("Refusing to run the consent browser smoke against any other database");
  }
  const owner = await users.create({
    locale: "en",
    userFeatureFlags: [],
    eventTypes: [{ title: "Synthetic consent session", slug: "consent-smoke", length: 60 }],
  });
  const event = owner.eventTypes.find((type) => type.slug === "consent-smoke");
  if (!event) throw new Error("Synthetic event creation failed");
  const count = () => prisma.booking.count({where: {eventTypeId: event.id}});
  let reservationRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/book/event") reservationRequests++;
  });
  try {
    await page.goto(`/${owner.username}/${event.slug}`);
    await selectFirstAvailableTimeSlotNextMonth(page);
    await page.locator('[name="name"]').fill("Synthetic Guest");
    await page.locator('[name="email"]').fill("consent-fixture@example.invalid");
    await page.getByTestId("booking-terms-acknowledgement").check();
    await page.getByTestId("privacy-acknowledgement").check();
    await page.getByTestId("confirm-book-button").click();
    const mailbox = process.env.CONSENT_SMOKE_MAILBOX;
    if (mailbox) {
      await page.getByTestId("fixture-consent-request-code").click();
      const codeField=page.getByTestId("fixture-consent-code");
      await expect(codeField).toBeVisible();
      const value=readFileSync(mailbox,"utf8");
      const wrong=value==="123456" ? "654321" : "123456";
      await codeField.fill(wrong);
      await page.getByTestId("fixture-consent-verify-code").click();
      await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
      await expect(page.getByTestId("first-visit-consent-canvas")).toBeHidden();
      await codeField.fill(value);
      await page.getByTestId("fixture-consent-verify-code").click();
    }
    const document = page.getByTestId("first-visit-consent-document");
    const signature = page.getByTestId("first-visit-consent-canvas");
    await expect(document).toBeVisible();
    const scrollRequired = await document.evaluate((node) => node.scrollHeight - node.clientHeight > 2);
    if (scrollRequired) {
      await expect(signature).toBeHidden();
      await document.focus();
      await document.press("End");
    }
    await expect(signature).toBeVisible();
    const box = await signature.boundingBox();
    if (!box || box.width < 40) throw new Error("Signature area is not usable");
    await page.mouse.move(box.x + 10, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 35, box.y + 45, {steps: 4});
    await page.mouse.up();
    const modal = page.getByRole("dialog");
    await modal.getByRole("checkbox").check();
    await modal.getByRole("button", {name: /sign.*consent/i}).click();
    await expect(modal.getByRole("status")).toContainText(/not confirmed yet/i);
    const confirm=modal.getByRole("button", {name: /confirm.*booking/i});
    await confirm.click();
    if (mailbox) {
      await expect(modal.getByRole("alert")).toBeVisible();
      await expect(modal).toBeVisible();
      expect(await count()).toBe(0);
      await confirm.click();
    }
    await expect(modal).toBeHidden();
    expect(reservationRequests).toBe(0);
    expect(await count()).toBe(0);
  } finally {
    await users.deleteAll();
  }
});
