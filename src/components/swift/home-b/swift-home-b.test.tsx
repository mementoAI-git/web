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

    await user.click(screen.getByRole("button", { name: "Hide panel" }));
    expect(panel()).not.toHaveAttribute("data-open");
    expect(localStorage.getItem(PANEL_STORAGE_KEY)).toBe("hidden");
    unmount();

    // Coming back, it stays hidden until shown again.
    render(<SwiftHomeB />);
    expect(panel()).not.toHaveAttribute("data-open");
    await user.click(screen.getByRole("button", { name: "Show panel" }));
    expect(panel()).toHaveAttribute("data-open");
    expect(localStorage.getItem(PANEL_STORAGE_KEY)).toBe("shown");
  });

  it("starts hidden below 1100px, even when it was last shown", () => {
    localStorage.setItem(PANEL_STORAGE_KEY, "shown");
    setWidth(1000);
    render(<SwiftHomeB />);
    expect(panel()).not.toHaveAttribute("data-open");
    expect(screen.getByRole("button", { name: "Show panel" })).toBeInTheDocument();
  });
});
