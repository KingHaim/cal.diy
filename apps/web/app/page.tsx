"use client";

import { BookingLinkThemeScript } from "@calcom/web/modules/bookings/components/BookingLinkThemeScript";
import {
  BookingLinkThemeSync,
  BookingLinkThemeToggle,
} from "@calcom/web/modules/bookings/components/BookingLinkThemeToggle";
import { type CSSProperties, useState } from "react";

import "../styles/booking-link-theme.css";

type Lang = "en" | "es" | "fr";

const PORTAL_SIGN_IN = "https://book.haimphysio.com/account/login/google";

const LANGS: { code: Lang; label: string; flag: string }[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
];

const CONTENT: Record<
  Lang,
  { context: string; back: string; waitlist: string; items: { label: string; slug: string }[] }
> = {
  en: {
    context: "Home visit in Estepona. Choose a duration.",
    back: "← Change language",
    waitlist: "Fully booked? Join the waiting list →",
    items: [
      { label: "1 hour", slug: "physiotherapy-session" },
      { label: "2 hours", slug: "120-minutes-session" },
      { label: "3 hours", slug: "180-minutes-session" },
    ],
  },
  es: {
    context: "Visita a domicilio en Estepona. Elige una duración.",
    back: "← Cambiar idioma",
    waitlist: "¿Completo? Únete a la lista de espera →",
    items: [
      { label: "1 hora", slug: "sesion-de-1-hora" },
      { label: "2 horas", slug: "sesion-de-2-horas" },
      { label: "3 horas", slug: "sesion-de-3-horas" },
    ],
  },
  fr: {
    context: "Visite à domicile à Estepona. Choisissez une durée.",
    back: "← Changer de langue",
    waitlist: "Complet ? Rejoignez la liste d'attente →",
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
  const googleIcon: CSSProperties = { flexShrink: 0 };

  return (
    <div className="booking-link-landing">
      <BookingLinkThemeScript />
      <BookingLinkThemeSync />
      <BookingLinkThemeToggle lang={lang} />
      <div className="booking-link-card">
        <img className="booking-link-avatar" src="/haim-physio-portrait.jpg" alt="Haim Ganancia" />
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
            <p className="booking-link-or">or · o · ou</p>
            <a className="booking-link-google" href={PORTAL_SIGN_IN}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" style={googleIcon}>
                <path
                  fill="#FFC107"
                  d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"
                />
                <path
                  fill="#FF3D00"
                  d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"
                />
                <path
                  fill="#4CAF50"
                  d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
                />
                <path
                  fill="#1976D2"
                  d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.2-3.5 5.7-6.6 7.1l6.3 5.3C37.4 38.4 44 33 44 24c0-1.2-.1-2.3-.4-3.5z"
                />
              </svg>
              Continue with Google
            </a>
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

        <a className="booking-link-waitlist" href="https://waitlist.haimphysio.com">
          {CONTENT[lang ?? "en"].waitlist}
        </a>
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
