import { BookingLinkThemeScript } from "@calcom/web/modules/bookings/components/BookingLinkThemeScript";
import {
  BookingLinkThemeSync,
  BookingLinkThemeToggle,
} from "@calcom/web/modules/bookings/components/BookingLinkThemeToggle";
import PageWrapper from "@components/PageWrapperAppDir";
import { headers } from "next/headers";

import "../../styles/booking-link-theme.css";

export default async function BookingPageWrapperLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const nonce = h.get("x-csp-nonce") ?? undefined;

  return (
    <div className="booking-link-shell">
      <BookingLinkThemeScript />
      <BookingLinkThemeSync />
      <BookingLinkThemeToggle />
      <PageWrapper isBookingPage={true} requiresLicense={false} nonce={nonce}>
        {children}
      </PageWrapper>
    </div>
  );
}
