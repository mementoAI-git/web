import { useEffect } from "react";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test";
import { mockUser } from "@/test/fixtures";
import { useStore } from "@/hooks/use-store";
import type { IUser } from "@/utility/interface";
import { ChatEmptyState } from "./chat-empty-state";

function SeedUser({ profile, onPrompt }: { profile: IUser; onPrompt: (prompt: string) => void }) {
  const { setUser } = useStore();
  useEffect(() => { setUser(profile); }, [profile, setUser]);
  return <ChatEmptyState onPrompt={onPrompt} />;
}

describe("ChatEmptyState", () => {
  it("asks what to talk about and sends the chosen suggestion, as in the mobile app", async () => {
    const user = userEvent.setup();
    const onPrompt = vi.fn();
    renderWithProviders(<SeedUser profile={mockUser} onPrompt={onPrompt} />, { auth: true });
    expect(screen.getByRole("heading", { name: "What shall we talk about?" })).toBeInTheDocument();
    const suggestions = screen.getByRole("list", { name: "Suggestions" });
    expect(within(suggestions).getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Help me write down a memory as a story.",
      "What should I write about today?",
      "What have you learned about me so far?",
    ]);
    await user.click(screen.getByRole("button", { name: "What should I write about today?" }));
    expect(onPrompt).toHaveBeenCalledWith("What should I write about today?");
  });
});
