import { describe, expect, it } from "vitest";
import { navigationSections } from "./navigation";

describe("dashboard navigation", () => {
  it("hides the disabled time capsule feature", () => {
    expect(navigationSections.flatMap(({ links }) => links)).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ link: "/capsule" }),
      ]),
    );
  });
});
