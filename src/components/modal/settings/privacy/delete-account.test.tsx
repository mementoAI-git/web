import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test";
import DeleteAccount from "./delete-account";

// Radix's select uses pointer capture and scrolling that jsdom lacks.
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

// Radix's checkbox measures itself; jsdom has no ResizeObserver.
vi.stubGlobal("ResizeObserver", class {
  observe() {}
  unobserve() {}
  disconnect() {}
});

const deleteAccount = vi.fn();
const logout = vi.fn();

vi.mock("@/hooks/use-fetcher", () => ({
  default: () => ({ trigger: deleteAccount, isMutating: false }),
}));
vi.mock("@/hooks/use-logout", () => ({
  useLogout: () => ({ logout }),
}));
vi.mock("@/hooks/use-store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/hooks/use-store")>()),
  useStore: () => ({ user: { email: "grootxyz@gmail.com" } }),
}));
vi.mock("@/features/pricing/use-subscription-summary", () => ({
  useSubscriptionSummary: () => ({ summary: { tier: "pro" } }),
}));

describe("DeleteAccount", () => {
  beforeEach(() => {
    deleteAccount.mockReset().mockResolvedValue({ success: true });
    logout.mockReset().mockResolvedValue(undefined);
  });

  it("explains what happens, records a reason, then deletes only after DELETE is typed", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccount open close={vi.fn()} />);

    expect(screen.getByText(/14 days/)).toBeInTheDocument();
    expect(screen.getByText("Your Pro plan benefits end immediately.")).toBeInTheDocument();

    await user.click(screen.getByRole("combobox", { name: /Why are you leaving/ }));
    await user.click(await screen.findByRole("option", { name: "Something else" }));
    await user.type(screen.getByLabelText("Tell us more"), "Moving to paper");

    await user.click(screen.getByRole("button", { name: "Continue" }));
    const submit = screen.getByRole("button", { name: "Delete account" });
    expect(submit).toBeDisabled();
    expect(screen.getByText(/groot\*\*\*gmail\.com/)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/to confirm/), "DELETE");
    await user.click(screen.getByRole("checkbox"));
    await user.click(submit);

    await waitFor(() =>
      expect(deleteAccount).toHaveBeenCalledWith({
        reason: "other",
        details: "Moving to paper",
        export_data: true,
      }),
    );
    expect(logout).toHaveBeenCalledWith({ localOnly: true });
  });

  it("lets people leave without giving a reason", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccount open close={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.type(screen.getByLabelText(/to confirm/), "DELETE");
    await user.click(screen.getByRole("button", { name: "Delete account" }));

    await waitFor(() => expect(deleteAccount).toHaveBeenCalled());
    expect(deleteAccount.mock.calls[0][0]).not.toHaveProperty("details", "Moving to paper");
  });
});
