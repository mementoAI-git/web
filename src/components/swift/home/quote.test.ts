import { describe, expect, it } from "vitest";
import type { IMemory } from "@/utility/interface";
import { pickQuote, quoteScore } from "./quote";

const story = (body: string, _id = "s1") => ({ _id, title: "A story", body, created_at: "2026-12-01" }) as unknown as IMemory;

describe("In your words quote", () => {
  it("keeps a whole reflective sentence about you", () => {
    expect(quoteScore("I'm very grateful for the opportunities that I had this year.")).toBeGreaterThan(0);
  });

  it("leaves out fragments, filler, questions, work talk and lines said to your Memento", () => {
    expect(quoteScore(", maybe I should have gotten more, but those were the ones that aligned.")).toBe(0);
    expect(quoteScore("Um, you know, it's a few days to Christmas and I love it.")).toBe(0);
    expect(quoteScore("Can you check that my family photos are saved properly?")).toBe(0);
    expect(quoteScore("I hope the app build goes out to everyone this week.")).toBe(0);
    expect(quoteScore("It's good to give yourself time when life doesn't feel right.")).toBe(0);
  });

  it("takes only your lines from a call and skips repeated lines such as a chorus", () => {
    const call = story(
      "<p><strong>Memento</strong> I always love hearing about your family and your home.</p>" +
        "<p><strong>You</strong> I never forgot the lesson my father taught me at home.</p>",
    );
    const song = story("<p>Remember to let her into your heart, my friend.</p><p>Remember to let her into your heart, my friend.</p>", "s2");
    expect(pickQuote([call, song], 0)?.text).toBe("I never forgot the lesson my father taught me at home.");
  });

  it("shows nothing when no line is worth keeping", () => {
    expect(pickQuote([story("<p>Testing the recording button.</p>")], 0)).toBeUndefined();
  });
});
