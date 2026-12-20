const ATTENDEE_IN_PERSON = "attendeeInPerson";

type LocationResponse = {
  value: string;
  optionValue?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isLocationResponse(value: unknown): value is LocationResponse {
  return isRecord(value) && typeof value.value === "string";
}

export function composeVisitAddress(street: string, floorDoor: string): string {
  const streetValue = street.trim();
  const floorValue = floorDoor.trim();
  if (!streetValue) return floorValue;
  if (!floorValue) return streetValue;
  if (streetValue.toLowerCase().includes(floorValue.toLowerCase())) return streetValue;
  return `${streetValue}, ${floorValue}`;
}

export function withComposedVisitAddress(values: Record<string, unknown>): Record<string, unknown> {
  const responses = values.responses;
  if (!isRecord(responses)) return values;

  const location = responses.location;
  if (!isLocationResponse(location) || location.value !== ATTENDEE_IN_PERSON) return values;

  const street = typeof location.optionValue === "string" ? location.optionValue : "";
  const floorDoor = typeof responses.floorDoor === "string" ? responses.floorDoor : "";
  const composed = composeVisitAddress(street, floorDoor);
  if (composed === street.trim() && street === composed) return values;

  return {
    ...values,
    responses: {
      ...responses,
      location: {
        ...location,
        optionValue: composed,
      },
    },
  };
}
