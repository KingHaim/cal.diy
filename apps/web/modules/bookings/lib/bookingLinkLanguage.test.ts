import { describe, expect, it } from "vitest";
import {
  bookingLinkDurationTitle,
  bookingLinkWaitlistUrl,
  isBookingLinkEventSlug,
  isGenericContactPhoneLabel,
} from "./bookingLinkLanguage";

describe("isGenericContactPhoneLabel", () => {
  it("treats the stored English phone label as a generic contact label", () => {
    expect(isGenericContactPhoneLabel("Phone number")).toBe(true);
    expect(isGenericContactPhoneLabel("Teléfono")).toBe(true);
    expect(isGenericContactPhoneLabel("Téléphone")).toBe(true);
    expect(isGenericContactPhoneLabel("")).toBe(true);
  });

  it("keeps a custom phone question", () => {
    expect(isGenericContactPhoneLabel("Emergency contact")).toBe(false);
  });
});

describe("bookingLinkDurationTitle", () => {
  it("uses the landing-page duration instead of the stored event title", () => {
    expect(bookingLinkDurationTitle("physiotherapy-session", "en")).toBe("1 hour");
    expect(bookingLinkDurationTitle("120-minutes-session", "en")).toBe("2 hours");
    expect(bookingLinkDurationTitle("sesion-de-1-hora", "es")).toBe("1 hora");
    expect(bookingLinkDurationTitle("seance-de-3-heures", "fr")).toBe("3 heures");
  });

  it("leaves unrelated event slugs unchanged", () => {
    expect(isBookingLinkEventSlug("intro-call")).toBe(false);
    expect(bookingLinkDurationTitle("intro-call", "en")).toBeNull();
  });
});

describe("bookingLinkWaitlistUrl", () => {
  it("prefills the session, date, and language the patient was looking at", () => {
    expect(
      bookingLinkWaitlistUrl({
        slug: "sesion-de-2-horas",
        date: "2026-12-26",
        lang: "es-ES",
      })
    ).toBe("https://waitlist.haimphysio.com/?event_slug=sesion-de-2-horas&date=2026-12-26&lang=es");
  });

  it("drops values that are not clinic booking details", () => {
    expect(bookingLinkWaitlistUrl({ slug: "intro-call", date: "26-12-2026", lang: "de" })).toBe(
      "https://waitlist.haimphysio.com/"
    );
  });
});
