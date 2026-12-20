"use client";

import { useEffect, useState } from "react";
import {
  applyBookingLinkTheme,
  type BookingLinkTheme,
  readBookingLinkTheme,
  writeBookingLinkTheme,
} from "../lib/bookingLinkTheme";

export function useBookingLinkTheme() {
  const [theme, setThemeState] = useState<BookingLinkTheme>("dark");

  useEffect(() => {
    const sync = () => {
      const next = readBookingLinkTheme();
      applyBookingLinkTheme(next);
      setThemeState(next);
    };
    sync();
    window.addEventListener("booking-link-theme", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("booking-link-theme", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const setTheme = (next: BookingLinkTheme) => {
    writeBookingLinkTheme(next);
    setThemeState(next);
  };

  return { theme, setTheme, toggleTheme: () => setTheme(theme === "dark" ? "light" : "dark") };
}
