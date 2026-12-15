import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlanUsageCards } from "./plan-usage-cards";
import { connectionsMeter, voiceMeter } from "./plan-usage";

const freeVoice = (used: number) => ({
  voice_seconds_limit: 3600,
  voice_seconds_used: used,
  voice_seconds_left: 3600 - used,
  voice_allowance_resets_at: "2027-01-01T00:00:00.000Z",
});

describe("voice minutes", () => {
  it("shows a new free member's full 60 minutes, worded like the mobile app", () => {
    const meter = voiceMeter(freeVoice(0), false);
    expect(meter.value).toBe("0 / 60 min Used");
    expect(meter.percent).toBe(0);
    expect(meter.detail).toMatch(/^60 of 60 free min left · Starts over (Jan 1|Dec 31)$/);
    expect(meter.warning).toBeNull();
  });

  it("never promises time that isn't left", () => {
    const meter = voiceMeter(freeVoice(90), false);
    expect(meter.value).toBe("2 / 60 min Used");
    expect(meter.detail).toMatch(/^58 of 60 free min left/);
    expect(meter.percent).toBe(3);
  });

  it("warns once the free minutes are used up", () => {
    const meter = voiceMeter(freeVoice(3600), false);
    expect(meter.detail).toMatch(/^All 60 free min used/);
    expect(meter.percent).toBe(100);
    expect(meter.warning).toMatch(/Upgrade/);
  });

  it("shows paid plans as unlimited, without a bar", () => {
    const meter = voiceMeter(undefined, true);
    expect(meter.value).toBe("Unlimited");
    expect(meter.percent).toBeNull();
  });

  it("falls back to the free allowance when an older API sends no voice usage", () => {
    const meter = voiceMeter({ storage_used_bytes: 0 }, false);
    expect(meter.value).toBe("60 min a month");
    expect(meter.percent).toBeNull();
  });
});

describe("connections", () => {
  it("counts a free member's connections against the limit of 2", () => {
    expect(connectionsMeter({ beneficiary_count: 0 }, false)).toMatchObject({
      value: "0 / 2 connections Used",
      percent: 0,
      detail: "2 connections left",
      warning: null,
    });
    expect(connectionsMeter({ beneficiary_count: 1 }, false).detail).toBe("1 connection left");
  });

  it("says when the free connections are all used", () => {
    const meter = connectionsMeter({ beneficiary_count: 2 }, false);
    expect(meter.percent).toBe(100);
    expect(meter.detail).toBe("No connections left");
    expect(meter.warning).toMatch(/Upgrade for unlimited connections/);
  });

  it("shows a paid member's count with no limit", () => {
    const meter = connectionsMeter({ beneficiary_count: 1 }, true);
    expect(meter.value).toBe("1 connection");
    expect(meter.percent).toBeNull();
  });
});

describe("PlanUsageCards", () => {
  it("renders voice mode and people cards with labelled progress bars", () => {
    render(<PlanUsageCards usage={{ ...freeVoice(600), beneficiary_count: 1 }} isProOrAbove={false} />);
    const voice = screen.getByRole("region", { name: "Voice mode" });
    expect(within(voice).getByText("10 / 60 min Used")).toBeInTheDocument();
    expect(within(voice).getByRole("progressbar", { name: "Voice mode used" })).toBeInTheDocument();
    const people = screen.getByRole("region", { name: "People" });
    expect(within(people).getByText("1 / 2 connections Used")).toBeInTheDocument();
    expect(within(people).getByText("1 connection left")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("drops the bars for paid plans", () => {
    render(<PlanUsageCards usage={{ beneficiary_count: 4 }} isProOrAbove />);
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByText("4 connections")).toBeInTheDocument();
  });
});
