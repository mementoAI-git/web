import { describe, expect, it } from "vitest";
import { appendInspiration, reasonOptions, savedReasonValues } from "./flow-options";

describe("saved onboarding reasons", () => {
  it("keeps known reasons in option order and drops unknown values", () => {
    expect(
      savedReasonValues(["explorer", "nope", 3, "self_understanding", "explorer"]),
    ).toEqual(["self_understanding", "explorer"]);
  });

  it("reads the IDs older mobile builds saved", () => {
    expect(
      savedReasonValues([
        "preserve_memories",
        "self_reflection",
        "life_record",
        "organize_thoughts",
        "legacy_for_loved_ones",
        "exploring",
      ]),
    ).toEqual(reasonOptions.map((option) => option.value));
  });
});

describe("inspiration prompts", () => {
  it("starts an empty introduction with the prompt", () => {
    expect(appendInspiration("", "I care about ")).toBe("I care about ");
    expect(appendInspiration("  \n", "I care about ")).toBe("I care about ");
  });

  it("adds the prompt as a new sentence", () => {
    expect(appendInspiration("I live in Dublin.", "I care about ")).toBe("I live in Dublin. I care about ");
    expect(appendInspiration("I live in Dublin", "I care about ")).toBe("I live in Dublin. I care about ");
    expect(appendInspiration("Is it me?  ", "I care about ")).toBe("Is it me? I care about ");
  });

  it("doesn't add the same unanswered prompt twice", () => {
    expect(appendInspiration("Hi. I care about ", "I care about ")).toBe("Hi. I care about ");
  });
});
