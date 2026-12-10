import { describe, expect, it } from "vitest";
import { patientAddress, recentPatients } from "./pastPatients";

const location = (optionValue: string, value = "attendeeInPerson") => ({ location: { value, optionValue } });

describe("patient history for appointment entry", () => {
  it("only copies an attendee-entered home address", () => {
    expect(patientAddress(location("  Calle Ejemplo 10 "))).toBe("Calle Ejemplo 10");
    expect(patientAddress(location("Host address", "inPerson"))).toBe("");
    expect(patientAddress(location("123456789", "phone"))).toBe("");
    expect(patientAddress({ location: "https://meet.example.test" })).toBe("");
    expect(patientAddress(null)).toBe("");
  });

  it("deduplicates case-insensitively and uses the latest available home address", () => {
    expect(
      recentPatients(
        [
          { attendees: [{ name: "Ana Ejemplo", email: "ANA@example.test" }], responses: null },
          {
            attendees: [{ name: "ana ejemplo", email: "ana@example.test" }],
            responses: location("Calle Nueva"),
          },
          {
            attendees: [{ name: "Ana Ejemplo", email: "ana@example.test" }],
            responses: location("Calle Antigua"),
          },
        ],
        "aNa"
      )
    ).toEqual([{ name: "Ana Ejemplo", email: "ANA@example.test", address: "Calle Nueva", phoneNumber: "" }]);
  });

  it("does not copy additional guests or merge people who share an email address", () => {
    const bookings = [
      {
        attendees: [
          { name: "Ana Ejemplo", email: "familia@example.test" },
          { name: "Invitado", email: "invitado@example.test" },
        ],
        responses: location("Calle Uno"),
      },
      {
        attendees: [{ name: "Luis Ejemplo", email: "familia@example.test" }],
        responses: location("Calle Dos"),
      },
    ];
    expect(recentPatients(bookings, "invitado")).toEqual([]);
    expect(recentPatients(bookings, "familia").map(({ address }) => address)).toEqual([
      "Calle Uno",
      "Calle Dos",
    ]);
  });

  it("uses the latest available attendee number, not reminder or guest numbers", () => {
    const email = "ana@example.test";
    const name = "Ana Ejemplo";
    const booking = (phoneNumber: string | null, responses: unknown) => ({
      attendees: [{ name, email, phoneNumber }, { name: "Guest", email: "guest@example.test", phoneNumber: "+12025550144" }],
      responses,
    });
    const noContact = booking(null, { smsReminderNumber: "+12025550143", aiAgentCallPhoneNumber: "+12025550145" });
    expect(recentPatients([noContact], email)[0].phoneNumber).toBe("");
    expect(recentPatients([
      noContact,
      booking(null, { attendeePhoneNumber: " +12025550142 " }),
      booking("+12025550146", null),
    ], email)[0].phoneNumber).toBe("+12025550142");
    expect(recentPatients([booking("+12025550146", null)], email)[0].phoneNumber).toBe("+12025550146");
  });

  it("reads legacy and configured contact phone answers, but not unrelated responses", () => {
    const attendees = [{ name: "Ana Ejemplo", email: "ana@example.test" }];
    expect(recentPatients([{
      attendees,
      responses: {},
      customInputs: { "Número de teléfono": "+12025550142", "Notes": "+12025550143" },
    }], "ana")[0].phoneNumber).toBe("+12025550142");
    expect(recentPatients([{
      attendees,
      responses: { homePhone: "+12025550142", notes: "+12025550143" },
      eventType: { bookingFields: [{ name: "homePhone", label: "Phone number", type: "phone" }] },
    }], "ana")[0].phoneNumber).toBe("+12025550142");
    expect(recentPatients([{
      attendees,
      responses: {},
      customInputs: { "Phone Number": "+12025550142", "Teléfono": "+12025550143" },
    }], "ana")[0].phoneNumber).toBe("");
  });

  it("limits the number of suggestions", () => {
    const bookings = Array.from({ length: 20 }, (_, i) => ({
      attendees: [{ name: "Persona " + i, email: `persona${i}@example.test` }],
      responses: null,
    }));
    expect(recentPatients(bookings, "persona")).toHaveLength(12);
  });
});
