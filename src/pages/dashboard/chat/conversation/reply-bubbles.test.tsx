import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Bubble from "./bubble";
import { joinReplyBubbles, replyBubbleBreaks, splitReplyBubbles } from "./reply-bubbles";

describe("reply bubbles", () => {
  it("splits a reply at lines of only dashes", () => {
    expect(splitReplyBubbles("You kept coming back to Lagos.\n\n---\n\nWant to start there?")).toEqual([
      "You kept coming back to Lagos.",
      "Want to start there?",
    ]);
    expect(splitReplyBubbles("One\n---\nTwo\n  ----  \nThree")).toEqual(["One", "Two", "Three"]);
  });

  it("leaves ordinary text, lists and hyphens alone", () => {
    expect(splitReplyBubbles("A well-known place.\n- first\n- second")).toEqual(["A well-known place.\n- first\n- second"]);
  });

  it("hides a break that is still arriving while the reply types out", () => {
    expect(splitReplyBubbles("First bubble.\n--")).toEqual(["First bubble."]);
    expect(splitReplyBubbles("First bubble.\n---")).toEqual(["First bubble."]);
  });

  it("copies the reply as one block and finds where to pause", () => {
    const text = "One\n---\nTwo";
    expect(joinReplyBubbles(text)).toBe("One\n\nTwo");
    expect(replyBubbleBreaks(text)).toEqual([{ start: 3, end: 8 }]);
  });

  it("shows each part of Memento's reply as its own bubble", () => {
    const { container } = render(<Bubble role="ai" text={"I noticed Lagos comes up a lot.\n---\nWant to start there?"} />);
    const surfaces = container.querySelectorAll('[data-chat-surface="ai"]');
    expect([...surfaces].map((surface) => surface.textContent)).toEqual([
      "I noticed Lagos comes up a lot.",
      "Want to start there?",
    ]);
  });

  it("keeps the host's own message whole", () => {
    const { container } = render(<Bubble role="user" text={"One\n---\nTwo"} />);
    expect(container.querySelectorAll('[data-chat-surface="user"]')).toHaveLength(1);
  });
});
