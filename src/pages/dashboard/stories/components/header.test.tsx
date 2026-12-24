import { storageKeys } from "@/utility/constant";
import { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test";
import { StoriesFilters, StoriesViewToggle } from "./header";

describe("Stories controls", () => {
  it("keeps keyboard selection and focus while the view marker moves", async () => {
    const user = userEvent.setup();
    function ControlledHeader() {
      const [mode, setMode] = useState("list");
      return <StoriesViewToggle mode={mode} onChangeMode={setMode} />;
    }
    renderWithProviders(<ControlledHeader />, { route: "/stories", auth: true });
    const list = screen.getByRole("radio", { name: "List view" });
    const grid = screen.getByRole("radio", { name: "Grid view" });
    await user.click(list);
    await user.keyboard("{ArrowLeft}");
    expect(grid).toHaveFocus();
    await user.keyboard(" ");
    expect(grid).toHaveAttribute("aria-checked", "true");
    expect(localStorage.getItem(storageKeys.listmode)).toBe("grid");
  });

  it("uses pill-shaped mode toggle items (100px radius) so spacing=0 does not square corners", () => {
    renderWithProviders(
      <StoriesViewToggle onChangeMode={vi.fn()} />,
      { route: "/stories", auth: true },
    );

    const gridToggle = screen.getByRole("radio", { name: "Grid view" });
    const listToggle = screen.getByRole("radio", { name: "List view" });

    expect(gridToggle).toHaveClass(
      "rounded-[100px]",
      "text-icon-neutral-weak",
      "data-[state=on]:bg-fill-neutral-weak",
      "data-[state=on]:text-icon-neutral-strong",
    );
    expect(listToggle).toHaveClass(
      "rounded-[100px]",
      "text-icon-neutral-weak",
      "data-[state=on]:bg-fill-neutral-weak",
      "data-[state=on]:text-icon-neutral-strong",
    );
  });

  it("uses shadcn line tabs without a full-width border and sends filter changes", async () => {
    const user = userEvent.setup();
    const onChangeFilter = vi.fn();
    renderWithProviders(
      <StoriesFilters
        filter="all"
        onChangeFilter={onChangeFilter}
        count={3}
        bookmarkedCount={2}
        deletedCount={1}
      />,
      { route: "/stories", auth: true },
    );

    const tabList = screen.getByRole("tablist", { name: "Filter memories" });
    expect(tabList).toHaveAttribute("data-slot", "tabs-list");
    expect(tabList).not.toHaveClass("border-b");

    const activeTab = screen.getByRole("tab", { name: "All 3" });
    expect(activeTab).toHaveAttribute("data-active");
    expect(activeTab).not.toHaveAttribute("data-state");
    expect(activeTab).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(activeTab).toHaveClass("rounded-full", "h-8", "data-active:bg-fill-tab-active", "data-active:text-text-tab-active");
    expect(activeTab).not.toHaveClass("data-active:after:opacity-100");
    expect(screen.getByRole("tab", { name: "Bookmarked 2" })).toHaveClass("bg-fill-neutral-weak");

    await user.click(screen.getByRole("tab", { name: "Bookmarked 2" }));

    expect(onChangeFilter).toHaveBeenCalledWith("bookmarked");
  });
});
