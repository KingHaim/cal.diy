import { describe, expect, it } from "vitest";
import { isGenericContactPhoneLabel } from "./bookingLinkLanguage";

describe("isGenericContactPhoneLabel", () => {
  it("treats the stored English phone label as a generic contact label", () => {
    expect(isGenericContactPhoneLabel("Phone number")).toBe(true);
    expect(isGenericContactPhoneLabel("Teléfono")).toBe(true);
    expect(isGenericContactPhoneLabel("Téléphone")).toBe(true);
    expect(isGenericContactPhoneLabel("")).toBe(true);
  });

  it("keeps a custom phone question", () => {
    expect(isGenericContactPhoneLabel("Emergency contact")).toBe(false);
  });
});
