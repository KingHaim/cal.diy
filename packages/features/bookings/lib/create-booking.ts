import { post } from "@calcom/lib/fetch-wrapper";

import type { BookingCreateBody, BookingResponse } from "../types";

type CreateBookingOptions = {
  /** Staging first-visit consent receipt; never sent on the live booking host. */
  stagingConsentReceipt?: string;
};

export const createBooking = async (data: BookingCreateBody, options?: CreateBookingOptions) => {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options?.stagingConsentReceipt) {
    headers["x-first-visit-consent-staging"] = options.stagingConsentReceipt;
  }
  const response = await post<
    BookingCreateBody,
    // fetch response can't have a Date type, it must be a string
    Omit<BookingResponse, "startTime" | "endTime"> & {
      startTime: string;
      endTime: string;
    }
  >("/api/book/event", data, { headers });
  return response;
};
