import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { PanelShortcuts } from "./panel-widgets";

const open = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/use-modal", () => ({ useModal: () => ({ open }) }));

describe("PanelShortcuts", () => {
  it("opens the invite dialog and goes to Settings in one tap", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/overview"]}>
        <Routes>
          <Route path="/overview" element={<PanelShortcuts />} />
          <Route path="/settings" element={<h1>Settings page</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: /Invite friends/ }));
    expect(open).toHaveBeenCalledWith("invite-friends");
    await user.click(screen.getByRole("button", { name: /^Settings/ }));
    expect(screen.getByRole("heading", { name: "Settings page" })).toBeInTheDocument();
  });
});
