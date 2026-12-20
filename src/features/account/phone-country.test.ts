import { describe, expect, it } from "vitest";
import {
  composePhone,
  countryCodeFromName,
  formatNational,
  splitPhone,
} from "./phone-country";

describe("phone country helpers (same as mobile)", () => {
  it("splits a saved number into its country and national part", () => {
    expect(splitPhone("+234 706 446 3371")).toEqual({
      country: "NG",
      national: "0706 446 3371",
    });
  });

  it("joins them back into the international form", () => {
    expect(composePhone("NG", "0706 446 3371")).toBe("+234 706 446 3371");
    expect(composePhone("NG", "")).toBe("");
  });

  it("keeps a number it can't place exactly as saved", () => {
    expect(splitPhone("+1234567890", "NG")).toEqual({ country: "NG", national: "+1234567890" });
    expect(composePhone("NG", "+1234567890")).toBe("+1 234567890");
  });

  it("formats as it's typed and maps a country name to its code", () => {
    expect(formatNational("NG", "07064463371")).toBe("0706 446 3371");
    expect(countryCodeFromName("Nigeria")).toBe("NG");
    expect(countryCodeFromName("ng")).toBe("NG");
  });
});
