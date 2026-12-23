import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

const open = vi.fn();
vi.mock("@/hooks/use-modal", () => ({ useModal: () => ({ open }) }));
vi.mock("@/hooks/use-store", () => ({ useStore: () => ({ user: { streak: 3 } }) }));
vi.mock("@/components/streak-tracker", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/components/overview-design-icon", () => ({ OverviewDesignIcon: () => null }));
vi.mock("@/pages/dashboard/component/profile-dropdown", () => ({ ProfileDropdown: () => null }));

import { SwiftAccountControls } from "./swift-top-bar";

describe("SwiftAccountControls", () => {
  it("opens memory search from the search bar", () => {
    render(
      <MemoryRouter initialEntries={["/overview"]}>
        <SwiftAccountControls />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Search memories" }));
    expect(open).toHaveBeenCalledWith("search-memory");
  });

  it("leaves the search bar out on Stories, which has its own search", () => {
    render(
      <MemoryRouter initialEntries={["/stories"]}>
        <SwiftAccountControls />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("button", { name: "Search memories" })).toBeNull();
  });
});
