export const BOOKING_LINK_LANGUAGES = ["en", "es", "fr"] as const;

export type BookingLinkLanguage = (typeof BOOKING_LINK_LANGUAGES)[number];

const ENGLISH_SLUGS = new Set(["physiotherapy-session", "120-minutes-session", "180-minutes-session"]);

export const BOOKING_LINK_TIMEZONE = "Europe/Madrid";
export const BOOKING_LINK_WAITLIST_URL = "https://waitlist.haimphysio.com";
export const BOOKING_LINK_PORTRAIT = "/haim-physio-portrait.jpg";

const DURATION_HOURS_BY_SLUG: Record<string, 1 | 2 | 3> = {
  "physiotherapy-session": 1,
  "120-minutes-session": 2,
  "180-minutes-session": 3,
  "sesion-de-1-hora": 1,
  "sesion-de-2-horas": 2,
  "sesion-de-3-horas": 3,
  "seance-d-1-heure": 1,
  "seance-de-2-heures": 2,
  "seance-de-3-heures": 3,
};

const DURATION_TITLES: Record<BookingLinkLanguage, Record<1 | 2 | 3, string>> = {
  en: { 1: "1 hour", 2: "2 hours", 3: "3 hours" },
  es: { 1: "1 hora", 2: "2 horas", 3: "3 horas" },
  fr: { 1: "1 heure", 2: "2 heures", 3: "3 heures" },
};

export function bookingLinkDurationHours(slug: string | null | undefined): 1 | 2 | 3 | null {
  if (!slug) return null;
  return DURATION_HOURS_BY_SLUG[slug] ?? null;
}

export function isBookingLinkEventSlug(slug: string | null | undefined): boolean {
  return bookingLinkDurationHours(slug) !== null;
}

export function bookingLinkDurationTitle(
  slug: string | null | undefined,
  language: BookingLinkLanguage | null
): string | null {
  const hours = bookingLinkDurationHours(slug);
  if (!hours) return null;
  const resolved = language ?? bookingLinkLanguageFromSlug(slug) ?? "en";
  return DURATION_TITLES[resolved][hours];
}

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

const GENERIC_CONTACT_PHONE_LABELS: Set<string> = new Set([
  "phone",
  "phonenumber",
  "telephone",
  "telephonenumber",
  "telefono",
  "numerodetelefono",
  "numerotelefono",
  "numerodetelephone",
]);

export function isGenericContactPhoneLabel(label: string | null | undefined): boolean {
  if (!label?.trim()) return true;
  return GENERIC_CONTACT_PHONE_LABELS.has(
    label
      .normalize("NFD")
      .toLowerCase()
      .replace(/[^a-z]/g, "")
  );
}

const WAITLIST_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_WAITLIST_URL = "http://localhost:5055";

function bookingLinkWaitlistBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_WAITLIST_URL) {
    return process.env.NEXT_PUBLIC_WAITLIST_URL.replace(/\/$/, "");
  }
  if (process.env.NODE_ENV === "development") {
    return LOCAL_WAITLIST_URL;
  }
  return BOOKING_LINK_WAITLIST_URL;
}

function currentBookingLinkTheme(): "light" | "dark" | null {
  if (typeof document === "undefined") return null;
  const theme = document.documentElement.dataset.bookingTheme;
  return theme === "light" || theme === "dark" ? theme : null;
}

export function bookingLinkWaitlistUrl(input: {
  slug?: string | null;
  date?: string | null;
  lang?: string | null;
  name?: string | null;
  email?: string | null;
  theme?: "light" | "dark" | null;
}): string {
  const params = new URLSearchParams();
  const baseUrl = bookingLinkWaitlistBaseUrl();
  if (input.slug && isBookingLinkEventSlug(input.slug)) {
    params.set("event_slug", input.slug);
  }
  if (input.date && WAITLIST_DATE_PATTERN.test(input.date)) {
    params.set("date", input.date);
  }
  const language = input.lang?.toLowerCase().split("-")[0];
  if (isBookingLinkLanguage(language)) {
    params.set("lang", language);
  }
  if (input.name?.trim()) {
    params.set("name", input.name.trim());
  }
  if (input.email?.trim()) {
    params.set("email", input.email.trim());
  }
  const theme = input.theme ?? currentBookingLinkTheme();
  if (theme) {
    params.set("theme", theme);
  }
  const query = params.toString();
  return query ? `${baseUrl}/?${query}` : `${baseUrl}/`;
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
