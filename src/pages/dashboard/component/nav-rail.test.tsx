import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test";
import { NavRail } from "./nav-rail";

describe("NavRail", () => {
  it("shows the main places as icons, marks the current one, and offers Write", () => {
    renderWithProviders(<NavRail />, { route: "/stories", auth: true });
    const nav = screen.getByRole("navigation", { name: "Main" });
    for (const name of ["Overview", "Chat", "My Stories", "Topics", "Insights"]) {
      expect(screen.getByRole("link", { name })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "My Stories" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("button", { name: "Write a story" })).toHaveClass("size-10", "rounded-xl");
    expect(screen.getByRole("button", { name: "Invite friends" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
    expect(nav).not.toContainElement(screen.queryByRole("link", { name: "Memento home" }));
  });
});
