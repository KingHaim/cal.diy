export const BOOKING_LINK_THEME_KEY = "booking-link-theme";

export type BookingLinkTheme = "light" | "dark";

export function readBookingLinkTheme(): BookingLinkTheme {
  if (typeof window === "undefined") return "dark";
  const stored = window.localStorage.getItem(BOOKING_LINK_THEME_KEY);
  return stored === "light" ? "light" : "dark";
}

export function applyBookingLinkTheme(theme: BookingLinkTheme) {
  const root = document.documentElement;
  root.dataset.bookingTheme = theme;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("light", theme === "light");
  root.style.colorScheme = theme;
}

export function writeBookingLinkTheme(theme: BookingLinkTheme) {
  window.localStorage.setItem(BOOKING_LINK_THEME_KEY, theme);
  applyBookingLinkTheme(theme);
  window.dispatchEvent(new Event("booking-link-theme"));
}

export const bookingLinkThemeScript = `(function(){try{var t=localStorage.getItem("${BOOKING_LINK_THEME_KEY}");if(t!=="light")t="dark";var r=document.documentElement;r.dataset.bookingTheme=t;r.classList.toggle("dark",t==="dark");r.classList.toggle("light",t!=="dark");r.style.colorScheme=t;}catch(e){}})();`;
