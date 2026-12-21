import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test";
import { NavRail } from "./nav-rail";

describe("NavRail", () => {
  it("keeps only the main pages, marks the current one, and offers Write", () => {
    renderWithProviders(<NavRail onExpand={() => {}} />, { route: "/stories", auth: true });
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("aria-label"))).toEqual([
      "Overview", "Chat", "My Stories", "Topics",
    ]);
    expect(screen.getByRole("link", { name: "My Stories" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("button", { name: "Write a story" })).toHaveClass("size-10", "rounded-full");
  });

  it("opens the full sidebar", async () => {
    const onExpand = vi.fn();
    renderWithProviders(<NavRail onExpand={onExpand} />, { route: "/overview", auth: true });
    await userEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(onExpand).toHaveBeenCalledOnce();
  });
});
