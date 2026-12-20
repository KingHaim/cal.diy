import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";

import { prisma } from "@calcom/prisma";

import { test } from "./lib/fixtures";
import { selectFirstAvailableTimeSlotNextMonth } from "./lib/testUtils";

test("admin can select a past guest without creating a booking until confirmation", async ({
  page,
  users,
}) => {
  const title = "Synthetic physiotherapy session";
  const slug = "physiotherapy-session";
  const legacySlug = "legacy-home-visit";
  const name = "Synthetic Past Patient";
  const email = `test-${randomUUID()}@example.com`;
  const address = "12 Synthetic Test Street";
  const phoneNumber = "+12025550142";
  const owner = await users.create({
    role: "ADMIN",
    locale: "en",
    eventTypes: [
      {
        title,
        slug,
        length: 60,
        locations: [{ type: "attendeeInPerson" }],
        bookingFields: [{
          name: "visitContact",
          label: "Phone number",
          type: "phone",
          required: true,
          hidden: false,
          editable: "user",
        }],
      },
      { title: "Older home-visit service", slug: legacySlug, length: 60, locations: [{ type: "attendeeInPerson" }] },
    ],
  });
  const eventType = owner.eventTypes.find((event) => event.slug === slug);
  const legacyEventType = owner.eventTypes.find((event) => event.slug === legacySlug);
  if (!eventType || !legacyEventType) throw new Error("Missing synthetic event types");

  const previous = await prisma.booking.create({
    data: {
      uid: randomUUID(),
      title,
      userId: owner.id,
      eventTypeId: legacyEventType.id,
      startTime: new Date(Date.now() - 3 * 86400000),
      endTime: new Date(Date.now() - 3 * 86400000 + 3600000),
      attendees: { create: { name, email, timeZone: "Europe/London" } },
      customInputs: { "Phone number": phoneNumber },
      responses: { name, email, location: { value: "attendeeInPerson", optionValue: address } },
    },
  });
  const bookingsAfterFixture = () =>
    prisma.booking.findMany({
      where: { userId: owner.id, eventTypeId: eventType.id, id: { not: previous.id } },
      include: { attendees: true },
    });

  try {
    await owner.apiLogin();
    await page.goto("/bookings/upcoming");
    await page.getByText("Add appointment", { exact: true }).click();
    await page.getByRole("link", { name: title, exact: true }).click();
    await expect(page).toHaveURL(/bookForPatient=1/);
    await selectFirstAvailableTimeSlotNextMonth(page);

    const visibleState = new URL(page.url());
    visibleState.searchParams.set("overlayCalendar", "true");
    await page.goto(visibleState.toString());
    await expect(page.getByRole("searchbox", { name: "Search by name or email" })).toBeVisible();

    const search = page.getByRole("searchbox", { name: "Search by name or email" });
    // The input can render from server HTML before React attaches the search handler.
    // Retry input only until the browser has actually sent a search request.
    const searchResponse = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/api/booking-patients" &&
        response.request().method() === "POST",
      { timeout: 35000 }
    );
    let observedResponse: Awaited<typeof searchResponse> | undefined;
    const captureResponse = searchResponse.then((response) => {
      observedResponse = response;
    });
    await Promise.all([
      captureResponse,
      expect(async () => {
        if (observedResponse) return;
        await search.clear();
        await search.fill(email);
        await expect.poll(() => Boolean(observedResponse), { timeout: 2500 }).toBe(true);
      }).toPass({ timeout: 30000 }),
    ]);
    if (!observedResponse) throw new Error("Missing synthetic patient search response");
    const response = observedResponse;
    expect(response.status(), "Synthetic patient search API status").toBe(200);
    expect(await response.json()).toEqual(expect.arrayContaining([expect.objectContaining({ name, email, address, phoneNumber })]));
    await page.getByRole("button", { name: `${name} · ${email}` }).click();
    await expect(page.locator('[name="name"]')).toHaveValue(name);
    await expect(page.locator('[name="email"]')).toHaveValue(email);
    await expect(page.locator('[data-fob-field-name="location"] input:not([type="radio"])')).toHaveValue(address);
    const phoneInput = page.locator('[data-fob-field-name="visitContact"] input[type="tel"]');
    await expect(phoneInput).toBeEditable();
    await expect.poll(async () => (await phoneInput.inputValue()).replace(/\D/g, "").slice(-10))
      .toBe("2025550142");
    expect(await bookingsAfterFixture()).toHaveLength(0);

    await expect(page.getByTestId("admin-booking-legal-notice")).toBeVisible();
    await page.getByTestId("confirm-book-button").click();
    await expect(page.getByTestId("success-page")).toBeVisible();
    const created = await bookingsAfterFixture();
    expect(created).toHaveLength(1);
    expect(created[0].responses).toMatchObject({
      visitContact: phoneNumber,
      location: { value: "attendeeInPerson", optionValue: address },
    });
    expect(created[0].attendees).toEqual(expect.arrayContaining([expect.objectContaining({ name, email })]));
  } finally {
    await users.deleteAll();
  }
});
