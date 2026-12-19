import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router-dom";
import { toast } from "sonner";
import { renderWithProviders, server } from "@/test";
import SettingsPage from "@/pages/dashboard/settings";
import { authService } from "@/utility/auth-service";

import { vi } from "vitest";

// Radix's checkbox (delete flow) measures itself; jsdom has no ResizeObserver.
vi.stubGlobal("ResizeObserver", class {
  observe() {}
  unobserve() {}
  disconnect() {}
});

function show(tab = "privacy") {
  renderWithProviders(<Routes><Route path="/settings/:tab" element={<SettingsPage />} /><Route path="/login" element={<p>Login destination</p>} /></Routes>, { auth: true, route: `/settings/${tab}` });
}
// As in the app, logging out of all devices is on Security; deleting the account is on Privacy.
it.each([["Log out of all devices", "security"], ["Delete account", "privacy"]])("returns keyboard focus to %s after cancellation", async (name, tab) => {
  const user = userEvent.setup();
  show(tab);
  const trigger = screen.getByRole("button", { name, exact: true });
  await user.click(trigger);
  await screen.findByRole("dialog");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  await waitFor(() => expect(trigger).toHaveFocus());
});
it("keeps a rejected deletion open, guards pending dismissal and clears auth only after success", async () => {
  let finish!: () => void;
  let failed = true;
  let calls = 0;
  server.use(http.delete("http://localhost:3000/api/users/account", async () => {
    calls++;
    if (failed) await new Promise<void>(resolve => { finish = resolve; });
    return HttpResponse.json(failed ? { success: false, message: "Try again later" } : { success: true });
  }));
  show();
  await userEvent.click(screen.getByRole("button", { name: "Delete account", exact: true }));
  await userEvent.click(await screen.findByRole("button", { name: "Start deletion process" }));
  const confirmButton = screen.getByRole("button", { name: "Log out and delete account" });
  expect(confirmButton).toBeDisabled();
  await userEvent.type(screen.getByLabelText(/to confirm this action/), "DELETE");
  await userEvent.dblClick(confirmButton);
  await waitFor(() => expect(calls).toBe(1));
  await userEvent.keyboard("{Escape}");
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  finish();
  await screen.findByRole("button", { name: "Log out and delete account" });
  expect(authService.getAuthData()).not.toBeNull();
  failed = false;
  await userEvent.click(screen.getByRole("button", { name: "Log out and delete account" }));
  await screen.findByText("Login destination");
  expect(authService.getAuthData()).toBeNull();
});
it("logs out only the other devices and keeps this one signed in", async () => {
  const paths: string[] = [];
  let failOther = true;
  server.use(
    http.delete("http://localhost:3000/api/auth/logout/other", () => {
      paths.push("other");
      return HttpResponse.json({ success: !failOther }, { status: failOther ? 503 : 200 });
    }),
    http.delete("http://localhost:3000/api/auth/logout", () => { paths.push("current"); return HttpResponse.json({ success: true }); }),
  );
  const success = vi.spyOn(toast, "success");
  success.mockClear();
  show("security");
  await userEvent.click(screen.getByRole("button", { name: "Log out of all devices", exact: true }));
  const dialog = await screen.findByRole("dialog", { name: "Log out of all other devices?" });
  await userEvent.click(within(dialog).getByRole("button", { name: "Log out", exact: true }));
  await waitFor(() => expect(within(dialog).getByRole("button", { name: "Log out", exact: true })).toBeEnabled());
  expect(paths).toEqual(["other"]);
  expect(success).not.toHaveBeenCalled();
  failOther = false;
  await userEvent.click(within(dialog).getByRole("button", { name: "Log out", exact: true }));
  await waitFor(() => expect(success).toHaveBeenCalledWith("Logged out of your other devices"));
  expect(paths).toEqual(["other", "other"]);
  expect(authService.getAuthData()).not.toBeNull();
});
