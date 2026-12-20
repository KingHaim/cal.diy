const CLINICAL_FIELD =
  /signature|consentimiento|consentement|consent|diagnos|diagnóst|diagnostic|medical history|historia cl[ií]nica|sympt[oô]me|sympt[oô]m|s[ií]ntoma|medication|medicaci[oó]n|m[eé]dicament|antecedent|clinical note|note clinique|nota cl[ií]nica/i;

const ACCESS_INSTRUCTION =
  /access|acceso|accès|door code|código de|intercom|portero|entry instruction|instrucciones de acceso|property access/i;

/** Door codes stay on the practitioner's calendar. They are not repeated in the patient's email. */
export function omitAccessInstructionFromAttendeeEmail(label: string): boolean {
  return ACCESS_INSTRUCTION.test(label);
}

/** Keep names, contact details and the visit address. Leave clinical narrative and signature images out of calendars and routine emails. */
export function omitClinicalCalendarField(label: string, value: unknown): boolean {
  if (typeof value === "string" && value.trimStart().startsWith("data:image")) return true;
  if (
    Array.isArray(value) &&
    value.some((item) => typeof item === "string" && item.trimStart().startsWith("data:image"))
  ) {
    return true;
  }
  return CLINICAL_FIELD.test(label);
}
