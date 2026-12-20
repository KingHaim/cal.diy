export const REMEMBERED_BOOKING_CONTACT_KEY = "haimphysio.bookingContact";

export type RememberedBookingContact = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  floorDoor: string;
};

const MAX_FIELD_LENGTH = 200;

function readText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, MAX_FIELD_LENGTH);
}

function readName(value: unknown): { firstName: string; lastName: string } {
  if (typeof value === "string") {
    const parts = value.trim().split(/\s+/).filter(Boolean);
    if (parts.length < 2) return { firstName: "", lastName: "" };
    return { firstName: parts[0] ?? "", lastName: parts.slice(1).join(" ") };
  }
  if (!value || typeof value !== "object") return { firstName: "", lastName: "" };
  const name = value as { firstName?: unknown; lastName?: unknown };
  return { firstName: readText(name.firstName), lastName: readText(name.lastName) };
}

function readAddress(value: unknown): string {
  if (!value || typeof value !== "object" || !("optionValue" in value)) return "";
  return readText((value as { optionValue?: unknown }).optionValue);
}

function readPhone(responses: Record<string, unknown>): string {
  const candidates = [responses.attendeePhoneNumber, responses.phone];
  for (const candidate of candidates) {
    const phone = readText(candidate);
    const digits = phone.replace(/\D/g, "");
    if (digits.length >= 7 && digits.length <= 15) return phone;
  }
  return "";
}

export function contactFromBookingResponses(responses: unknown): RememberedBookingContact | null {
  if (!responses || typeof responses !== "object") return null;
  const values = responses as Record<string, unknown>;
  const name = readName(values.name);
  const contact: RememberedBookingContact = {
    firstName: name.firstName,
    lastName: name.lastName,
    email: readText(values.email),
    phone: readPhone(values),
    address: readAddress(values.location),
    floorDoor: readText(values.floorDoor),
  };
  if (!contact.firstName || !contact.lastName || !contact.email || !contact.phone || !contact.address) {
    return null;
  }
  return contact;
}

function parseRememberedBookingContact(raw: string): RememberedBookingContact | null {
  try {
    const stored = JSON.parse(raw) as Partial<RememberedBookingContact>;
    return contactFromBookingResponses({
      name: { firstName: stored.firstName, lastName: stored.lastName },
      email: stored.email,
      attendeePhoneNumber: stored.phone,
      location: { optionValue: stored.address },
      floorDoor: stored.floorDoor,
    });
  } catch {
    return null;
  }
}

export function readRememberedBookingContact(): RememberedBookingContact | null {
  try {
    const raw = window.localStorage.getItem(REMEMBERED_BOOKING_CONTACT_KEY);
    if (!raw) return null;
    return parseRememberedBookingContact(raw);
  } catch {
    return null;
  }
}

export function saveRememberedBookingContact(responses: unknown): void {
  const contact = contactFromBookingResponses(responses);
  if (!contact) return;
  try {
    window.localStorage.setItem(REMEMBERED_BOOKING_CONTACT_KEY, JSON.stringify(contact));
  } catch {
    // Private mode can block storage; the booking itself still succeeded.
  }
}

export function clearRememberedBookingContact(): void {
  try {
    window.localStorage.removeItem(REMEMBERED_BOOKING_CONTACT_KEY);
  } catch {
    // Ignore blocked storage.
  }
}

export function isBlankRememberedPhone(value: unknown): boolean {
  const phone = readText(value);
  const digits = phone.replace(/\D/g, "");
  return digits.length < 7;
}
