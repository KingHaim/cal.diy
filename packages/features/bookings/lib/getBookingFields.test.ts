import { describe, expect, it } from "vitest";
import { getBookingFieldsWithSystemFields } from "./getBookingFields";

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
});
