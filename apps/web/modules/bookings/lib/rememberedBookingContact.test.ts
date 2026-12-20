/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from "vitest";
import {
  clearRememberedBookingContact,
  contactFromBookingResponses,
  REMEMBERED_BOOKING_CONTACT_KEY,
  readRememberedBookingContact,
  saveRememberedBookingContact,
} from "./rememberedBookingContact";

const completeResponses = {
  name: { firstName: "Ana", lastName: "Lopez" },
  email: "ana@example.com",
  attendeePhoneNumber: "+34600111222",
  location: { value: "attendeeInPerson", optionValue: "Calle Mayor 1" },
  floorDoor: "3 B",
};

afterEach(() => {
  window.localStorage.clear();
});

describe("remembered booking contact", () => {
  it("reads a complete home-visit booking", () => {
    expect(contactFromBookingResponses(completeResponses)).toEqual({
      firstName: "Ana",
      lastName: "Lopez",
      email: "ana@example.com",
      phone: "+34600111222",
      address: "Calle Mayor 1",
      floorDoor: "3 B",
    });
  });

  it("refuses to remember a booking without a surname or address", () => {
    expect(
      contactFromBookingResponses({
        ...completeResponses,
        name: { firstName: "Ana", lastName: "" },
      })
    ).toBeNull();
    expect(
      contactFromBookingResponses({
        ...completeResponses,
        location: { value: "attendeeInPerson", optionValue: "" },
      })
    ).toBeNull();
  });

  it("saves and restores the contact on this device", () => {
    saveRememberedBookingContact(completeResponses);
    expect(readRememberedBookingContact()?.address).toBe("Calle Mayor 1");
    clearRememberedBookingContact();
    expect(readRememberedBookingContact()).toBeNull();
  });

  it("ignores damaged storage", () => {
    window.localStorage.setItem(REMEMBERED_BOOKING_CONTACT_KEY, "{not-json");
    expect(readRememberedBookingContact()).toBeNull();
  });
});
