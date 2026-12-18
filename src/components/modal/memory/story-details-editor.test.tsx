import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, server } from "@/test";
import type { IMemory } from "@/utility/interface";
import StoryDetailsEditor from "./story-details-editor";

const API = "http://localhost:3000/api";

const memory = {
  _id: "story-1", user: "u", type: "story", status: "save", title: "Quick note",
  body: "A note", tags: ["family"], attachments: [], visibility: "private",
  created_at: "2026-11-04T10:00:00.000Z",
} as unknown as IMemory;

describe("Story details", () => {
  it("saves only what changed, when the member presses Save", async () => {
    const update = vi.fn();
    server.use(http.put(`${API}/memories/story-1`, async ({ request }) => {
      update(await request.json());
      return HttpResponse.json({ success: true, data: {} });
    }));
    renderWithProviders(<StoryDetailsEditor data={{ memory }} />, { auth: true });
    expect(await screen.findByRole("dialog", { name: "Story details" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Remove family/i }));
    expect(update).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(update).toHaveBeenCalledExactlyOnceWith({ tags: [] }));
  });
});
