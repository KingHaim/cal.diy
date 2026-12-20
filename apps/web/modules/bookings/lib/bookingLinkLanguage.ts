export const BOOKING_LINK_LANGUAGES = ["en", "es", "fr"] as const;

export type BookingLinkLanguage = (typeof BOOKING_LINK_LANGUAGES)[number];

const ENGLISH_SLUGS = new Set(["physiotherapy-session", "120-minutes-session", "180-minutes-session"]);

export function isBookingLinkLanguage(value: string | null | undefined): value is BookingLinkLanguage {
  return value === "en" || value === "es" || value === "fr";
}

export function bookingLinkLanguageFromSlug(slug: string | null | undefined): BookingLinkLanguage | null {
  if (!slug) return null;
  if (slug.startsWith("sesion-")) return "es";
  if (slug.startsWith("seance-")) return "fr";
  if (ENGLISH_SLUGS.has(slug)) return "en";
  return null;
}

function firstQueryValue(value: string | string[] | null | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function languageFromInterface(value: string | null | undefined): BookingLinkLanguage | null {
  if (!value) return null;
  const base = value.toLowerCase().split("-")[0];
  return isBookingLinkLanguage(base) ? base : null;
}

export function resolveBookingLinkLanguage(input: {
  queryLang?: string | string[] | null;
  slug?: string | null;
  interfaceLanguage?: string | null;
}): BookingLinkLanguage | null {
  const queryLang = firstQueryValue(input.queryLang);
  if (isBookingLinkLanguage(queryLang)) return queryLang;

  const fromSlug = bookingLinkLanguageFromSlug(input.slug);
  if (fromSlug) return fromSlug;

  return languageFromInterface(input.interfaceLanguage);
}
