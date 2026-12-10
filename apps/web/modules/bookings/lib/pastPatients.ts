export type PastPatient = { name: string; email: string; address: string; phoneNumber: string };

type HistoricalAttendee = { name: string; email: string; phoneNumber?: string | null };

function patientPhone(attendee: HistoricalAttendee, responses: unknown): string {
  const contactResponse =
    responses && typeof responses === "object" && "attendeePhoneNumber" in responses
      ? responses.attendeePhoneNumber
      : null;
  // Do not repurpose other fields, such as numbers for reminders or AI calls.
  return attendee.phoneNumber?.trim() || (typeof contactResponse === "string" ? contactResponse.trim() : "");
}

export const patientAppointmentSlugs = [
  "physiotherapy-session",
  "120-minutes-session",
  "180-minutes-session",
  "sesion-de-1-hora",
  "sesion-de-2-horas",
  "sesion-de-3-horas",
  "seance-d-1-heure",
  "seance-d-2-heures",
  "seance-d-3-heures",
];

export const attendeeAddressType = "attendeeInPerson";

export function patientAddress(responses: unknown): string {
  if (!responses || typeof responses !== "object" || !("location" in responses)) return "";
  const { location } = responses;
  if (!location || typeof location !== "object" || !("value" in location)) return "";
  if (location.value !== attendeeAddressType || !("optionValue" in location)) return "";
  return typeof location.optionValue === "string" ? location.optionValue.trim() : "";
}

export function recentPatients(
  bookings: ReadonlyArray<{ attendees: ReadonlyArray<HistoricalAttendee>; responses: unknown }>,
  term: string
): PastPatient[] {
  const patients = new Map<string, PastPatient>();
  const query = term.trim().toLowerCase();
  for (const booking of bookings) {
    const attendee = booking.attendees[0];
    if (!attendee) continue;
    const name = attendee.name.trim();
    const email = attendee.email.trim();
    if (!name || !email || ![name, email].some((value) => value.toLowerCase().includes(query))) continue;
    // Keep family members who share a mailbox separate.
    const key = JSON.stringify([email.toLowerCase(), name.toLowerCase()]);
    const address = patientAddress(booking.responses);
    const previous = patients.get(key);
    const phoneNumber = patientPhone(attendee, booking.responses);
    if (!previous) {
      patients.set(key, { name, email, address, phoneNumber });
    } else {
      if (!previous.address && address) previous.address = address;
      if (!previous.phoneNumber && phoneNumber) previous.phoneNumber = phoneNumber;
    }
  }
  return Array.from(patients.values()).slice(0, 12);
}
