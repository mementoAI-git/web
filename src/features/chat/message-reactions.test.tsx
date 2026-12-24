import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test";
import Bubble from "@/pages/dashboard/chat/conversation/bubble";
import { mergeSavedMessages, toggleReaction, withoutFile } from "./message-reactions";

describe("message reactions", () => {
  it("toggles like the app: same emoji clears, another replaces", () => {
    expect(toggleReaction(undefined, "💛")).toBe("💛");
    expect(toggleReaction("💛", "💛")).toBeNull();
    expect(toggleReaction("💛", "👍")).toBe("👍");
  });

  it("gives messages sent here their saved ids and picks up Memento's reaction", () => {
    const current = [
      { _id: "a1", role: "ai", text: "Earlier" },
      { role: "user", text: "I rebuilt Grandpa's bike" },
      { role: "ai", text: "That's wonderful." },
    ];
    const saved = [
      { _id: "a1", role: "ai", text: "Earlier", reactions: { member: "👍" } },
      { _id: "u2", role: "user", text: "I rebuilt Grandpa's bike", reactions: { memento: "💛" } },
      { _id: "a3", role: "ai", text: "That's wonderful." },
    ];
    const merged = mergeSavedMessages(current, saved);
    expect(merged.map((message) => message._id)).toEqual(["a1", "u2", "a3"]);
    expect(merged[0].reactions).toEqual({ member: "👍" });
    expect(merged[1].reactions).toEqual({ memento: "💛" });
    expect(mergeSavedMessages(merged, saved)).toBe(merged);
  });

  it("lets the member react from the message row and shows both reactions on the bubble", async () => {
    const user = userEvent.setup();
    const onReact = vi.fn();
    const { rerender } = renderWithProviders(
      <Bubble role="ai" text="That's wonderful." createdAt="2026-12-18T10:00:00Z" onReact={onReact} />,
      { auth: true },
    );
    await user.click(screen.getByRole("button", { name: "React to message" }));
    expect(screen.getByRole("toolbar", { name: "Reactions" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "React with 💛" }));
    expect(onReact).toHaveBeenCalledWith("💛");

    rerender(
      <Bubble
        role="ai"
        text="That's wonderful."
        createdAt="2026-12-18T10:00:00Z"
        reactions={{ member: "💛" }}
        onReact={onReact}
      />,
    );
    expect(screen.getAllByRole("button", { name: "Your reaction 💛. Change reaction" })).toHaveLength(2);

    rerender(<Bubble role="user" text="I rebuilt Grandpa's bike" reactions={{ memento: "⚡" }} />);
    expect(screen.getByRole("img", { name: "Your Memento reacted ⚡" })).toBeInTheDocument();
  });
});

describe("withoutFile", () => {
  const photo = (id: string) => ({ _id: id, name: `${id}.jpg`, type: "image/jpeg", url: `/${id}.jpg`, size: 1 });
  it("drops the file, or the whole message when nothing is left", () => {
    const message = { _id: "m1", text: "Look", attachments: [photo("a"), photo("b")] };
    expect(withoutFile(message, "a", false)?.attachments).toEqual([photo("b")]);
    expect(withoutFile(message, "a", true)).toBeNull();
  });
});
