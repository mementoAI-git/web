import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test";
import { NavRail } from "./nav-rail";

describe("NavRail", () => {
  it("keeps only the main pages, marks the current one, and offers Write", () => {
    renderWithProviders(<NavRail />, { route: "/stories", auth: true });
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("aria-label"))).toEqual([
      "Memento home", "Overview", "Chat", "My Stories", "Topics",
    ]);
    expect(screen.getByRole("link", { name: "My Stories" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
    // Only the current page's icon is solid.
    expect(screen.getByRole("link", { name: "My Stories" }).querySelector("svg[data-filled]")).not.toBeNull();
    expect(document.querySelectorAll("svg[data-filled]")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Write a story" })).toHaveClass("size-10", "rounded-2xl", "hover:bg-fill-neutral-weak");
  });

  it("animates an icon when it is pressed, not when the page loads", async () => {
    renderWithProviders(<NavRail />, { route: "/stories", auth: true });
    expect(document.querySelector("[data-nav-motion]")).toBeNull();
    await userEvent.click(screen.getByRole("link", { name: "Topics" }));
    expect(screen.getByRole("link", { name: "Topics" }).querySelector('[data-nav-motion="topics"]')).not.toBeNull();
    await userEvent.click(screen.getByRole("link", { name: "Chat" }));
    expect(document.querySelectorAll("[data-nav-motion]")).toHaveLength(1);
  });

  it("marks no page beside a full-screen page", () => {
    renderWithProviders(<NavRail current="plan" />, { route: "/overview", auth: true });
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
  });

  it("keeps the account menu, and leaves reopening the sidebar to the top bar", () => {
    renderWithProviders(<NavRail />, { route: "/overview", auth: true });
    expect(screen.getByRole("button", { name: "Account menu" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Expand sidebar" })).not.toBeInTheDocument();
  });

  it("opens the full sidebar on pages without the top bar", async () => {
    const onExpand = vi.fn();
    renderWithProviders(<NavRail onExpand={onExpand} />, { route: "/overview", auth: true });
    await userEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(onExpand).toHaveBeenCalledOnce();
  });
});
