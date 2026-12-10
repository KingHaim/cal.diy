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
    ).toEqual([{ name: "Ana Ejemplo", email: "ANA@example.test", address: "Calle Nueva" }]);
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

  it("limits the number of suggestions", () => {
    const bookings = Array.from({ length: 20 }, (_, i) => ({
      attendees: [{ name: "Persona " + i, email: `persona${i}@example.test` }],
      responses: null,
    }));
    expect(recentPatients(bookings, "persona")).toHaveLength(12);
  });
});
