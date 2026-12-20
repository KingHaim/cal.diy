import { BookingLinkThemeScript } from "@calcom/web/modules/bookings/components/BookingLinkThemeScript";
import {
  BookingLinkThemeSync,
  BookingLinkThemeToggle,
} from "@calcom/web/modules/bookings/components/BookingLinkThemeToggle";

import "../../styles/booking-link-theme.css";

export default function PatientLegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BookingLinkThemeScript />
      <BookingLinkThemeSync />
      <BookingLinkThemeToggle />
      {children}
    </>
  );
}
