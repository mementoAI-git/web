import { describe, expect, it } from "vitest";
import { backLabel, opensAsRecording } from "./swift-back-label";

describe("backLabel", () => {
  it("names the page a recording returns to", () => {
    expect(backLabel("/overview")).toBe("Home");
    expect(backLabel("/stories")).toBe("Stories");
    expect(backLabel("/stories/abc")).toBe("Back");
    expect(backLabel("/chat/reply/abc")).toBe("Topics");
    expect(backLabel("/chat/abc")).toBe("Chat");
    expect(backLabel("/people/1")).toBe("People");
    expect(backLabel("/somewhere")).toBe("Back");
  });
});

describe("opensAsRecording", () => {
  it("is true when the preview opens on audio", () => {
    expect(opensAsRecording({ files: [{ name: "voice_call_1762870000000.m4a" }] })).toBe(true);
    expect(opensAsRecording({ files: [{ name: "a.jpg", type: "image/jpeg" }, { name: "b.mp3", type: "audio/mpeg" }], startIndex: 1 })).toBe(true);
  });
  it("is false for other files or no files", () => {
    expect(opensAsRecording({ files: [{ name: "a.jpg", type: "image/jpeg" }] })).toBe(false);
    expect(opensAsRecording({ files: [] })).toBe(false);
    expect(opensAsRecording(undefined)).toBe(false);
  });
});
