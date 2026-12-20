import { describe, expect, it } from "vitest";
import { getBookingFieldsWithSystemFields } from "./getBookingFields";
import getBookingResponsesSchema from "./getBookingResponsesSchema";

describe("getBookingFieldsWithSystemFields", () => {
  it("hides the legacy consent checkbox so privacy is acknowledged once", () => {
    const fields = getBookingFieldsWithSystemFields({
      bookingFields: [
        {
          name: "consent",
          type: "boolean",
          label:
            "I have read and agree to the [Privacy Policy](https://waitlist.haimphysio.com/privacy) and consent to my personal data being processed to manage my booking.",
          required: true,
          editable: "user",
        },
      ],
      disableGuests: true,
      customInputs: [],
      metadata: {},
    });

    const consent = fields.find((field) => field.name === "consent");
    expect(consent).toMatchObject({ hidden: true, required: false });
  });

  it("requires first name and surname on the public booking form", async () => {
    const fields = getBookingFieldsWithSystemFields({
      bookingFields: [
        {
          name: "name",
          type: "name",
          required: true,
          editable: "system",
          variant: "fullName",
        },
      ],
      disableGuests: true,
      customInputs: [],
      metadata: {},
    });

    const name = fields.find((field) => field.name === "name");
    const lastName = name?.variantsConfig?.variants.firstAndLastName.fields.find(
      (field) => field.name === "lastName"
    );

    expect(name).toMatchObject({ variant: "firstAndLastName", required: true });
    expect(lastName).toMatchObject({ name: "lastName", required: true });

    const schema = getBookingResponsesSchema({
      bookingFields: fields,
      view: "ALL_VIEWS",
    });
    const missingSurname = await schema.safeParseAsync({
      name: { firstName: "Ana", lastName: "  " },
      email: "ana@example.com",
    });
    expect(missingSurname.success).toBe(false);
    expect(missingSurname.error?.issues[0]?.message).toContain("{name}");

    const completeName = await schema.safeParseAsync({
      name: { firstName: "Ana", lastName: "Lopez" },
      email: "ana@example.com",
    });
    expect(completeName.success).toBe(true);
  });
});
