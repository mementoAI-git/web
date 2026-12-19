import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { mockUser, renderWithProviders } from "@/test";
import { server } from "@/test/mocks/server";
import { useStore } from "@/hooks/use-store";
import TwoFactorAuthenticator from "./two-fa";

vi.mock("@/hooks/use-store", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/use-store")>();
  return { ...actual, useStore: vi.fn() };
});

function renderStatus(enabled: boolean, hasPassword = true) {
  vi.mocked(useStore).mockReturnValue({
    hydrated: true,
    user: { ...mockUser, two_factor: { secret: "", enabled }, has_password: hasPassword },
    auth: null,
    headerTitle: null,
  });
  renderWithProviders(<TwoFactorAuthenticator />);
}

describe("Two-factor authentication status", () => {
  it("shows the current enabled status and turn-off action without duplicate instructions", () => {
    renderStatus(true);
    expect(screen.getByText("On")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Turn off 2FA" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Set up authenticator" })).not.toBeInTheDocument();
    expect(screen.queryByText(/adds a verification step/)).not.toBeInTheDocument();
  });

  it("shows the current disabled status and setup action", () => {
    renderStatus(false);
    expect(screen.getByText("Off")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Set up authenticator" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Turn off 2FA" })).not.toBeInTheDocument();
  });
});

describe("Turn off 2FA confirmation dialog", () => {
  it("opens a dialog when clicking Turn off 2FA", async () => {
    const user = userEvent.setup();
    renderStatus(true);
    await user.click(screen.getByRole("button", { name: "Turn off 2FA" }));
    expect(screen.getByRole("dialog", { name: "Turn off 2FA" })).toBeVisible();
    expect(screen.getByLabelText("Authenticator code")).toBeVisible();
  });

  it("shows the password-switch option only when the account has a password", async () => {
    const user = userEvent.setup();
    renderStatus(true, true);
    await user.click(screen.getByRole("button", { name: "Turn off 2FA" }));
    expect(screen.getByText("Use your password instead")).toBeVisible();
  });

  it("hides the password-switch option for OAuth-only accounts", async () => {
    const user = userEvent.setup();
    renderStatus(true, false);
    await user.click(screen.getByRole("button", { name: "Turn off 2FA" }));
    expect(screen.queryByText("Use your password instead")).not.toBeInTheDocument();
  });

  it("switches between code and password modes", async () => {
    const user = userEvent.setup();
    renderStatus(true);
    await user.click(screen.getByRole("button", { name: "Turn off 2FA" }));
    expect(screen.getByLabelText("Authenticator code")).toBeVisible();
    await user.click(screen.getByText("Use your password instead"));
    expect(screen.getByLabelText("Account password")).toBeVisible();
    await user.click(screen.getByText("Use your authenticator code instead"));
    expect(screen.getByLabelText("Authenticator code")).toBeVisible();
  });

  it("shows an inline error from the API", async () => {
    server.use(
      http.delete("http://localhost:3000/api/users/2fa/disable", () =>
        HttpResponse.json(
          { message: "That code is incorrect. Enter the 6-digit code from your authenticator app." },
          { status: 400 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderStatus(true);
    await user.click(screen.getByRole("button", { name: "Turn off 2FA" }));
    await user.type(screen.getByLabelText("Authenticator code"), "123456");
    await user.click(screen.getByRole("button", { name: "Turn off 2FA" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/code is incorrect/i);
    });
  });

  it("validates that the code is 6 digits before submitting", async () => {
    const user = userEvent.setup();
    renderStatus(true);
    await user.click(screen.getByRole("button", { name: "Turn off 2FA" }));
    const dialog = screen.getByRole("dialog");
    // Submit button disabled with an empty field
    expect(within(dialog).getByRole("button", { name: "Turn off 2FA" })).toBeDisabled();
    // Type a partial code and submit via Enter — validation error appears
    await user.type(screen.getByLabelText("Authenticator code"), "123");
    await user.keyboard("{Enter}");
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/6-digit code/i);
    });
  });

  it("dismisses the dialog on Dismiss click", async () => {
    const user = userEvent.setup();
    renderStatus(true);
    await user.click(screen.getByRole("button", { name: "Turn off 2FA" }));
    expect(screen.getByRole("dialog")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
