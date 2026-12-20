"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useBookingLinkTheme } from "../hooks/useBookingLinkTheme";
import type { BookingLinkTheme } from "../lib/bookingLinkTheme";

const LABELS = {
  en: { group: "Appearance", light: "Light", dark: "Dark" },
  es: { group: "Apariencia", light: "Claro", dark: "Oscuro" },
  fr: { group: "Apparence", light: "Clair", dark: "Sombre" },
} as const;

type ThemeLang = keyof typeof LABELS;

function detectThemeLang(): ThemeLang {
  if (typeof window === "undefined") return "en";
  const queryLang = new URLSearchParams(window.location.search).get("lang");
  if (queryLang === "es" || queryLang === "fr" || queryLang === "en") return queryLang;
  const path = window.location.pathname;
  if (path.includes("sesion-")) return "es";
  if (path.includes("seance-")) return "fr";
  return "en";
}

export function BookingLinkThemeSync() {
  const { theme } = useBookingLinkTheme();
  const { setTheme } = useTheme();

  useEffect(() => {
    setTheme(theme);
  }, [setTheme, theme]);

  return null;
}

export function BookingLinkThemeToggle({ className, lang }: { className?: string; lang?: ThemeLang | null }) {
  const { theme, setTheme } = useBookingLinkTheme();
  const [detectedLang, setDetectedLang] = useState<ThemeLang>(lang ?? "en");

  useEffect(() => {
    setDetectedLang(lang ?? detectThemeLang());
  }, [lang]);

  const labels = LABELS[detectedLang];

  return (
    <div
      className={className ?? "booking-link-theme-toggle"}
      role="radiogroup"
      aria-label={labels.group}
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}>
      <ThemeOption value="light" current={theme} label={labels.light} onSelect={setTheme} />
      <ThemeOption value="dark" current={theme} label={labels.dark} onSelect={setTheme} />
    </div>
  );
}

function ThemeOption({
  value,
  current,
  label,
  onSelect,
}: {
  value: BookingLinkTheme;
  current: BookingLinkTheme;
  label: string;
  onSelect: (theme: BookingLinkTheme) => void;
}) {
  const selected = current === value;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className={selected ? "is-selected" : undefined}
      onClick={() => onSelect(value)}>
      {value === "light" ? <SunIcon /> : <MoonIcon />}
      <span>{label}</span>
    </button>
  );
}

function SunIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M12 3v1.6M12 19.4V21M4.9 4.9l1.1 1.1M18 18l1.1 1.1M3 12h1.6M19.4 12H21M4.9 19.1 6 18M18 6l1.1-1.1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M16.5 13.2A6.4 6.4 0 0 1 10.8 7a6.5 6.5 0 1 0 5.7 6.2Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}
