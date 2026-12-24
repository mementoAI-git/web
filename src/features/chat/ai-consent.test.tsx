import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.unmock("@/features/chat/ai-consent");

import {
  AI_CONSENT_STORAGE_KEY,
  AI_CONSENT_VERSION,
  createAiConsentGate,
  ensureAiConsent,
  hasAcceptedAiConsent,
  hasAiConsentNow,
  readAiConsent,
  syncAiConsentFromAccount,
} from "./ai-consent";
import { getDigitalMind, syncDigitalMindFromAccount } from "./digital-mind";
import { AiConsentDialogHost } from "./ai-consent-dialog";

describe("AI consent rules (shared with the app)", () => {
  it("needs an account and the current disclosure version", () => {
    const acceptedAt = "2026-12-18T00:00:00.000Z";
    expect(hasAcceptedAiConsent({}, "u1")).toBe(false);
    expect(hasAcceptedAiConsent({ u1: { version: AI_CONSENT_VERSION, acceptedAt } }, null)).toBe(false);
    expect(hasAcceptedAiConsent({ u1: { version: AI_CONSENT_VERSION - 1, acceptedAt } }, "u1")).toBe(false);
    expect(hasAcceptedAiConsent({ u1: { version: AI_CONSENT_VERSION, acceptedAt } }, "u1")).toBe(true);
  });

  it("shares one prompt between overlapping requests and asks again after Not now", async () => {
    const accepted = new Set<string>();
    const present = vi.fn();
    const gate = createAiConsentGate({
      isAccepted: (id) => Boolean(id && accepted.has(id)),
      accept: (id) => id && accepted.add(id),
      present: (handlers) => {
        present(handlers);
        return true;
      },
    });

    const first = gate("u1");
    const second = gate("u1");
    expect(present).toHaveBeenCalledTimes(1);
    present.mock.calls[0][0].onDecline();
    await expect(Promise.all([first, second])).resolves.toEqual([false, false]);

    const third = gate("u1");
    expect(present).toHaveBeenCalledTimes(2);
    present.mock.calls[1][0].onAgree();
    await expect(third).resolves.toBe(true);
    await expect(gate("u1")).resolves.toBe(true);
    expect(present).toHaveBeenCalledTimes(2);
  });

  it("treats a prompt that can't be shown as not agreed", async () => {
    const gate = createAiConsentGate({ isAccepted: () => false, accept: vi.fn(), present: () => false });
    await expect(gate("u1")).resolves.toBe(false);
  });

  it("ignores unreadable storage", () => {
    expect(readAiConsent({ getItem: () => "not json" })).toEqual({});
    expect(readAiConsent({ getItem: () => "[1]" })).toEqual({});
  });
});

describe("AI consent dialog", () => {
  it("asks before the first message, remembers Agree for this account only", async () => {
    localStorage.removeItem(AI_CONSENT_STORAGE_KEY);
    const user = userEvent.setup();
    render(<AiConsentDialogHost />);

    let answer!: Promise<boolean>;
    act(() => {
      answer = ensureAiConsent("member-1");
    });
    const dialog = await screen.findByRole("dialog", { name: "Before you talk with Memento" });
    expect(dialog).toHaveTextContent("Google’s Gemini AI service");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("target", "_blank");

    await user.click(screen.getByRole("button", { name: "Agree and continue" }));
    await expect(answer).resolves.toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(hasAiConsentNow("member-1")).toBe(true);
    expect(hasAiConsentNow("member-2")).toBe(false);
    localStorage.removeItem(AI_CONSENT_STORAGE_KEY);
  });

  it("sends nothing when the member chooses Not now", async () => {
    localStorage.removeItem(AI_CONSENT_STORAGE_KEY);
    const user = userEvent.setup();
    render(<AiConsentDialogHost />);

    let answer!: Promise<boolean>;
    act(() => {
      answer = ensureAiConsent("member-1");
    });
    await user.click(await screen.findByRole("button", { name: "Not now" }));
    await expect(answer).resolves.toBe(false);
    expect(hasAiConsentNow("member-1")).toBe(false);
  });
});

describe("settings that follow the account", () => {
  it("takes consent given on another device, but not an older disclosure", () => {
    localStorage.removeItem(AI_CONSENT_STORAGE_KEY);
    syncAiConsentFromAccount("member-9", { version: AI_CONSENT_VERSION - 1 });
    expect(hasAiConsentNow("member-9")).toBe(false);
    syncAiConsentFromAccount("member-9", { version: AI_CONSENT_VERSION });
    expect(hasAiConsentNow("member-9")).toBe(true);
    localStorage.removeItem(AI_CONSENT_STORAGE_KEY);
  });

  it("shows the Memento name and look chosen on the phone", () => {
    localStorage.removeItem("memento.digital-mind");
    syncDigitalMindFromAccount("member-9", { name: "Sage", style: "triangle", colour: "green" });
    expect(getDigitalMind("member-9")).toEqual({ name: "Sage", style: "triangle", colour: "green" });
    expect(getDigitalMind("member-8").name).toBe("My Memento");
    localStorage.removeItem("memento.digital-mind");
  });
});
