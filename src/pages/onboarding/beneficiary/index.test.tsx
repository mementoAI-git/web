import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { renderWithProviders, mockUser } from "@/test";
import { server } from "@/test/mocks/server";
import { initialStates, StoreValueProvider } from "@/hooks/use-store";
import BeneficiaryPage from "./index";

function renderPeopleStep(user: typeof mockUser, setUser = vi.fn()) {
  return renderWithProviders(
    <StoreValueProvider value={{ ...initialStates, user, setUser }}>
      <Routes>
        <Route path="/onboarding/beneficiary" element={<BeneficiaryPage />} />
        <Route path="/onboarding/summary" element={<p>Summary destination</p>} />
        <Route path="/overview" element={<p>Dashboard destination</p>} />
      </Routes>
    </StoreValueProvider>,
    { route: "/onboarding/beneficiary", auth: true },
  );
}

describe("after the summary saved onboarding", () => {
  const finished = { ...mockUser, onboarded: true, onboarding_status: "completed" as const };

  it.each(["Continue", "Skip for now"])("%s opens the app without skipping onboarding", async (name) => {
    const skip = vi.fn();
    server.use(http.post("*/users/onboarding/skip", () => { skip(); return HttpResponse.json({ success: true }); }));
    renderPeopleStep(finished);
    await userEvent.click(screen.getByRole("button", { name }));
    expect(await screen.findByText("Dashboard destination")).toBeInTheDocument();
    expect(skip).not.toHaveBeenCalled();
  });

  it("goes back to the summary", async () => {
    renderPeopleStep(finished);
    await userEvent.click(screen.getByRole("button", { name: "Prev" }));
    expect(await screen.findByText("Summary destination")).toBeInTheDocument();
  });
});

describe("opened before finishing onboarding", () => {
  const unfinished = { ...mockUser, onboarded: false, onboarding_status: "never" as const };

  it("Skip for now skips onboarding and saves that before leaving", async () => {
    const setUser = vi.fn();
    const skip = vi.fn();
    server.use(http.post("*/users/onboarding/skip", () => { skip(); return HttpResponse.json({ success: true }); }));
    renderPeopleStep(unfinished, setUser);
    await userEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    await waitFor(() => expect(skip).toHaveBeenCalledOnce());
    expect(setUser).toHaveBeenCalledWith(expect.objectContaining({ onboarding_status: "skipped" }));
    expect(await screen.findByText("Dashboard destination")).toBeInTheDocument();
  });

  it("Continue moves on to the summary to save the answers, without skipping", async () => {
    const skip = vi.fn();
    server.use(http.post("*/users/onboarding/skip", () => { skip(); return HttpResponse.json({ success: true }); }));
    renderPeopleStep(unfinished);
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Summary destination")).toBeInTheDocument();
    expect(skip).not.toHaveBeenCalled();
  });
});

it("creates onboarding invitations with People’s shared-only default", async () => {
  let payload: unknown;
  server.use(http.post("*/beneficiaries", async ({request}) => {payload = await request.json(); return HttpResponse.json({success: true});}));
  renderWithProviders(<BeneficiaryPage />, {route: "/onboarding/beneficiary", auth: true});
  await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");
  await userEvent.click(screen.getByRole("button", {name: "Send invite"}));
  await waitFor(() => expect(payload).toMatchObject({email: "ada@example.com", access_scope: "shared_only"}));
});
