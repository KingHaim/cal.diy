import { describe, expect, it } from "vitest";
import { composeVisitAddress, withComposedVisitAddress } from "./visitAddress";

describe("composeVisitAddress", () => {
  it("joins street and floor or door", () => {
    expect(composeVisitAddress("Calle Example 12", "3º B")).toBe("Calle Example 12, 3º B");
  });

  it("keeps a street that already includes the floor or door", () => {
    expect(composeVisitAddress("Calle Example 12, 3º B", "3º B")).toBe("Calle Example 12, 3º B");
  });

  it("returns the street when floor or door is empty", () => {
    expect(composeVisitAddress("Calle Example 12", "  ")).toBe("Calle Example 12");
  });
});

describe("withComposedVisitAddress", () => {
  it("writes the composed address into the home-visit location", () => {
    expect(
      withComposedVisitAddress({
        responses: {
          location: { value: "attendeeInPerson", optionValue: "Calle Example 12" },
          floorDoor: "3º B",
        },
      })
    ).toEqual({
      responses: {
        location: { value: "attendeeInPerson", optionValue: "Calle Example 12, 3º B" },
        floorDoor: "3º B",
      },
    });
  });

  it("leaves other location types unchanged", () => {
    const values = {
      responses: {
        location: { value: "inPerson", optionValue: "Clinic" },
        floorDoor: "3º B",
      },
    };
    expect(withComposedVisitAddress(values)).toBe(values);
  });
});
