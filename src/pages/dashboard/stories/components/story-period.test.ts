import dayjs from "dayjs";
import { describe, expect, it } from "vitest";
import { storyPeriod } from "./story-period";

describe("storyPeriod", () => {
  const now = dayjs("2026-12-23T18:00:00");
  const ago = (days: number) => now.subtract(days, "day").toISOString();

  it("groups recent stories as iOS Notes does", () => {
    expect(storyPeriod(ago(0), now)).toBe("Today");
    expect(storyPeriod(ago(1), now)).toBe("Yesterday");
    expect(storyPeriod(ago(4), now)).toBe("Previous 7 days");
    expect(storyPeriod(ago(20), now)).toBe("Previous 30 days");
  });

  it("names older months, with the year once it isn't this year", () => {
    expect(storyPeriod("2026-10-02T10:00:00", now)).toBe("October");
    expect(storyPeriod("2025-12-30T10:00:00", now)).toBe("December 2025");
  });
});
