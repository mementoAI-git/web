import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SwiftHomeB } from "./swift-home-b";
import { PANEL_STORAGE_KEY } from "./use-panel-open";

// The sections and widgets have their own tests; here only the frame and the panel matter.
vi.mock("@/pages/dashboard/overview/sections/welcome-section", () => ({ default: () => <h1>Greeting</h1> }));
vi.mock("@/pages/dashboard/overview/sections/daily-prompt-section", () => ({ default: () => null }));
vi.mock("@/pages/dashboard/overview/sections/recent-stories-section", () => ({ default: () => null }));
vi.mock("@/pages/dashboard/overview/sections/browse-topics", () => ({ default: () => null }));
vi.mock("../swift-top-bar", () => ({ SwiftAccountControls: () => null }));
vi.mock("./panel-widgets", () => ({
  PanelCalendar: () => <p>Calendar widget</p>,
  PanelWeather: () => null,
  PanelInsight: () => null,
  PanelAmbience: () => null,
  PanelOnThisDay: () => null,
  PanelShortcuts: () => null,
  PanelHelpLinks: () => null,
}));

const plan = vi.hoisted(() => ({ tier: "free" as string | undefined }));
vi.mock("@/features/pricing/use-subscription-summary", () => ({
  useSubscriptionSummary: () => ({ summary: plan.tier ? { tier: plan.tier, status: "active", features: [] } : undefined }),
}));
vi.mock("@/features/insights/plan-summary-card", () => ({
  PlanSummaryCard: ({ upgradeLabel }: { upgradeLabel?: string }) => <button type="button">{upgradeLabel}</button>,
}));

function setWidth(width: number) {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
}

const panel = () => document.querySelector('aside[aria-label="Widgets"]');

describe("Swift Home B's widget panel", () => {
  beforeEach(() => {
    localStorage.clear();
    setWidth(1440);
  });

  it("shows on wide screens, hides and shows again, and remembers the choice", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<SwiftHomeB />);
    expect(panel()).toHaveAttribute("data-open");

    await user.click(screen.getByRole("button", { name: "Hide widgets" }));
    expect(panel()).not.toHaveAttribute("data-open");
    expect(localStorage.getItem(PANEL_STORAGE_KEY)).toBe("hidden");
    unmount();

    // Coming back, it stays hidden until shown again.
    render(<SwiftHomeB />);
    expect(panel()).not.toHaveAttribute("data-open");
    await user.click(screen.getByRole("button", { name: "Widgets" }));
    expect(panel()).toHaveAttribute("data-open");
    expect(localStorage.getItem(PANEL_STORAGE_KEY)).toBe("shown");
  });

  it("starts hidden below 1100px, even when it was last shown", () => {
    localStorage.setItem(PANEL_STORAGE_KEY, "shown");
    setWidth(1000);
    render(<SwiftHomeB />);
    expect(panel()).not.toHaveAttribute("data-open");
    expect(screen.getByRole("button", { name: "Widgets" })).toBeInTheDocument();
  });

  it("offers Memento Pro above the insight to accounts not on Pro", () => {
    plan.tier = "free";
    const { unmount } = render(<SwiftHomeB />);
    expect(screen.getAllByRole("button", { name: "Upgrade to Pro" }).length).toBeGreaterThan(0);
    unmount();
    plan.tier = "pro";
    render(<SwiftHomeB />);
    expect(screen.queryByRole("button", { name: "Upgrade to Pro" })).not.toBeInTheDocument();
  });

  it("marks Edit widgets as coming soon", () => {
    render(<SwiftHomeB />);
    expect(screen.getByRole("button", { name: /Edit widgets/ })).toBeDisabled();
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
  });
});
