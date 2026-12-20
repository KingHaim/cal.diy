"use client";

import { useBookerStoreContext } from "@calcom/features/bookings/Booker/BookerStoreProvider";
import { useTimePreferences } from "@calcom/features/bookings/lib";
import { TimeFormat } from "@calcom/lib/timeFormat";
import { useEffect } from "react";
import { BOOKING_LINK_TIMEZONE, isBookingLinkEventSlug } from "../lib/bookingLinkLanguage";

export function BookingLinkTimeDefaults({ slug }: { slug?: string | null }): null {
  const setTimezone = useTimePreferences((state) => state.setTimezone);
  const setTimeFormat = useTimePreferences((state) => state.setTimeFormat);
  const setBookerTimezone = useBookerStoreContext((state) => state.setTimezone);

  useEffect(() => {
    if (!isBookingLinkEventSlug(slug)) return;
    setTimezone(BOOKING_LINK_TIMEZONE);
    setBookerTimezone(BOOKING_LINK_TIMEZONE);
    setTimeFormat(TimeFormat.TWENTY_FOUR_HOUR);
  }, [setBookerTimezone, setTimeFormat, setTimezone, slug]);

  return null;
}
