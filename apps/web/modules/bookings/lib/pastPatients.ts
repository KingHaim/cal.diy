export type PastPatient = { name: string; email: string; address: string; phoneNumber: string };

type HistoricalAttendee = { name: string; email: string; phoneNumber?: string | null };

const contactPhoneLabels = new Set([
  "phone", "phonenumber", "attendeephonenumber", "telephone", "telephonenumber",
  "telefono", "numerodetelefono", "numerotelefono", "numerodetelephone",
]);

function isContactPhoneLabel(value: string) {
  return contactPhoneLabels.has(value.normalize("NFD").toLowerCase().replace(/[^a-z]/g, ""));
}

type PhoneField = { type: string; name: string; label?: string | null; defaultLabel?: string | null };

export function patientContactPhoneField<T extends PhoneField>(fields: readonly T[]): T | undefined {
  const phones = fields.filter((field) => field.type === "phone");
  const standard = phones.find((field) => field.name === "attendeePhoneNumber");
  if (standard) return standard;
  const custom = phones.filter(
    (field) =>
      field.name !== "smsReminderNumber" &&
      field.name !== "aiAgentCallPhoneNumber" &&
      isContactPhoneLabel(field.label || field.defaultLabel || field.name)
  );
  return custom.length === 1 ? custom[0] : undefined;
}

function readPhone(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) return "";
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return "";
  // Don't infer a country code for a historical number that didn't include one.
  return trimmed;
}

function patientPhone(
  attendee: HistoricalAttendee,
  responses: unknown,
  customInputs: unknown,
  bookingFields: unknown
): string {
  const contactResponse =
    responses && typeof responses === "object" && "attendeePhoneNumber" in responses
      ? responses.attendeePhoneNumber
      : null;
  // Do not repurpose other fields, such as numbers for reminders or AI calls.
  const standard = readPhone(attendee.phoneNumber) || readPhone(contactResponse);
  if (standard) return standard;
  const fields: PhoneField[] = Array.isArray(bookingFields)
    ? bookingFields.filter((field): field is PhoneField =>
        !!field && typeof field === "object" && typeof field.name === "string" &&
        typeof field.type === "string" && (field.label == null || typeof field.label === "string") &&
        (field.defaultLabel == null || typeof field.defaultLabel === "string")
      )
    : [];
  const field = patientContactPhoneField(fields.filter(
    (field) => field.name !== "attendeePhoneNumber"
  ));
  if (field && responses && typeof responses === "object") {
    const fieldValue = readPhone((responses as Record<string, unknown>)[field.name]);
    if (fieldValue) return fieldValue;
  }
  if (!customInputs || typeof customInputs !== "object" || Array.isArray(customInputs)) return "";
  const legacy = Object.entries(customInputs)
    .filter(([label]) => isContactPhoneLabel(label))
    .map(([, value]) => readPhone(value))
    .filter(Boolean);
  return legacy.length === 1 ? legacy[0] : "";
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
  bookings: ReadonlyArray<{
    attendees: ReadonlyArray<HistoricalAttendee>;
    responses: unknown;
    customInputs?: unknown;
    eventType?: { bookingFields: unknown } | null;
  }>,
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
    const phoneNumber = patientPhone(attendee, booking.responses, booking.customInputs, booking.eventType?.bookingFields);
    if (!previous) {
      patients.set(key, { name, email, address, phoneNumber });
    } else {
      if (!previous.address && address) previous.address = address;
      if (!previous.phoneNumber && phoneNumber) previous.phoneNumber = phoneNumber;
    }
  }
  return Array.from(patients.values()).slice(0, 12);
}
