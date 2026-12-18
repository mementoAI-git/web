import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders, server } from "@/test";
import { StoryCalendar } from "./story-calendar";

const API = "http://localhost:3000/api";

describe("StoryCalendar", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 12));
  });
  afterEach(() => vi.useRealTimers());

  it("ticks days with stories and lists a day's stories", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${API}/memories/stories`, ({ request }) => {
        const from = new Date(new URL(request.url).searchParams.get("from")!);
        const docs = from.getDate() === 1 || from.getDate() === 3
          ? [{ _id: "s1", title: "Lighthouse walk", created_at: new Date(2026, 11, 3, 19).toISOString(), attachments: [] }]
          : [];
        return HttpResponse.json({ success: true, data: { docs } });
      }),
    );
    renderWithProviders(<StoryCalendar />, { auth: true });
    expect(await screen.findByRole("button", { name: "December 3, 2026, stories added" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "December 19, 2026" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next month" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "December 3, 2026, stories added" }));
    const dialog = await screen.findByRole("dialog", { name: "December 3, 2026" });
    expect(await within(dialog).findByRole("button", { name: "View Lighthouse walk" })).toBeInTheDocument();
  });

  it("says a day without stories was quiet", async () => {
    const user = userEvent.setup();
    server.use(http.get(`${API}/memories/stories`, () => HttpResponse.json({ success: true, data: { docs: [] } })));
    renderWithProviders(<StoryCalendar />, { auth: true });
    await user.click(screen.getByRole("button", { name: "December 10, 2026" }));
    expect(await screen.findByText("A quiet day")).toBeInTheDocument();
  });

  it("jumps to another month from Choose a date", async () => {
    const user = userEvent.setup();
    server.use(http.get(`${API}/memories/stories`, () => HttpResponse.json({ success: true, data: { docs: [] } })));
    renderWithProviders(<StoryCalendar />, { auth: true });
    await user.click(screen.getByRole("button", { name: "December 2026. Choose a date" }));
    await user.selectOptions(screen.getByLabelText("Month"), "March");
    await user.selectOptions(screen.getByLabelText("Year"), "2024");
    await user.click(screen.getByRole("button", { name: "Go" }));
    expect(screen.getByRole("button", { name: "March 2024. Choose a date" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next month" })).toBeEnabled();
  });
});
