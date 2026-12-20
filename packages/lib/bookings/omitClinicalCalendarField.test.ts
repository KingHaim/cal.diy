import { describe, expect, it } from "vitest";
import {
  omitAccessInstructionFromAttendeeEmail,
  omitClinicalCalendarField,
} from "./omitClinicalCalendarField";

describe("omitClinicalCalendarField", () => {
  it("keeps the visit address and contact notes", () => {
    expect(omitClinicalCalendarField("location", "Calle Ejemplo 1, Estepona")).toBe(false);
    expect(omitClinicalCalendarField("Access instructions", "Second floor, blue door")).toBe(false);
  });

  it("removes clinical narrative and signature images from calendar and email text", () => {
    expect(omitClinicalCalendarField("Medical history", "Previous lumbar surgery")).toBe(true);
    expect(omitClinicalCalendarField("Diagnóstico", "Cervicalgia")).toBe(true);
    expect(omitClinicalCalendarField("Consentimiento", "signed")).toBe(true);
    expect(omitClinicalCalendarField("notes", "data:image/png;base64,abc")).toBe(true);
  });

  it("keeps access instructions for the practitioner and leaves them out of the patient email", () => {
    expect(omitAccessInstructionFromAttendeeEmail("Property access instructions")).toBe(true);
    expect(omitAccessInstructionFromAttendeeEmail("location")).toBe(false);
    expect(omitClinicalCalendarField("Property access instructions", "Blue door")).toBe(false);
  });
});
