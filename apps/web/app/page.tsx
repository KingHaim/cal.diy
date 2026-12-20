"use client";

import { BookingLinkThemeScript } from "@calcom/web/modules/bookings/components/BookingLinkThemeScript";
import {
  BookingLinkThemeSync,
  BookingLinkThemeToggle,
} from "@calcom/web/modules/bookings/components/BookingLinkThemeToggle";
import { BOOKING_LINK_PORTRAIT } from "@calcom/web/modules/bookings/lib/bookingLinkLanguage";
import { useState } from "react";

import "../styles/booking-link-theme.css";

type Lang = "en" | "es" | "fr";

const LANGS: { code: Lang; label: string; flag: string }[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
];

const CONTENT: Record<Lang, { context: string; back: string; items: { label: string; slug: string }[] }> = {
  en: {
    context: "Home visit in Estepona. Choose a duration.",
    back: "← Change language",
    items: [
      { label: "1 hour", slug: "physiotherapy-session" },
      { label: "2 hours", slug: "120-minutes-session" },
      { label: "3 hours", slug: "180-minutes-session" },
    ],
  },
  es: {
    context: "Visita a domicilio en Estepona. Elige una duración.",
    back: "← Cambiar idioma",
    items: [
      { label: "1 hora", slug: "sesion-de-1-hora" },
      { label: "2 horas", slug: "sesion-de-2-horas" },
      { label: "3 horas", slug: "sesion-de-3-horas" },
    ],
  },
  fr: {
    context: "Visite à domicile à Estepona. Choisissez une durée.",
    back: "← Changer de langue",
    items: [
      { label: "1 heure", slug: "seance-d-1-heure" },
      { label: "2 heures", slug: "seance-de-2-heures" },
      { label: "3 heures", slug: "seance-de-3-heures" },
    ],
  },
};

const LEGAL_LINKS = {
  en: [
    ["/booking-terms?lang=en", "Booking Terms"],
    ["/privacy?lang=en", "Privacy"],
    ["/legal-notice?lang=en", "Legal notice"],
    ["/cookies?lang=en", "Cookies"],
  ],
  es: [
    ["/booking-terms?lang=es", "Condiciones de reserva"],
    ["/privacy?lang=es", "Privacidad"],
    ["/legal-notice?lang=es", "Aviso legal"],
    ["/cookies?lang=es", "Cookies"],
  ],
  fr: [
    ["/booking-terms?lang=fr", "Conditions de réservation"],
    ["/privacy?lang=fr", "Confidentialité"],
    ["/legal-notice?lang=fr", "Mentions légales"],
    ["/cookies?lang=fr", "Cookies"],
  ],
} as const;

export default function RootLanding() {
  const [lang, setLang] = useState<Lang | null>(null);

  return (
    <div className="booking-link-landing">
      <BookingLinkThemeScript />
      <BookingLinkThemeSync />
      <BookingLinkThemeToggle lang={lang} />
      <div className="booking-link-card">
        <img className="booking-link-avatar" src={BOOKING_LINK_PORTRAIT} alt="Haim Ganancia" />
        <h1 className="booking-link-name">Haim Ganancia</h1>

        {!lang ? (
          <>
            <p className="booking-link-sub">
              Choose your language · Elige tu idioma · Choisissez votre langue
            </p>
            <div className="booking-link-lang-row">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  className="booking-link-lang"
                  type="button"
                  onClick={() => setLang(l.code)}>
                  <span className="booking-link-flag">{l.flag}</span>
                  <span className="booking-link-lang-label">{l.label}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="booking-link-sub">{CONTENT[lang].context}</p>
            {CONTENT[lang].items.map((it) => (
              <a key={it.slug} className="booking-link-choice" href={`/haimphysio/${it.slug}?lang=${lang}`}>
                {it.label}
              </a>
            ))}
            <button className="booking-link-back" type="button" onClick={() => setLang(null)}>
              {CONTENT[lang].back}
            </button>
          </>
        )}

        <nav className="booking-link-legal" aria-label="Legal">
          {LEGAL_LINKS[lang ?? "en"].map(([href, label]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}
