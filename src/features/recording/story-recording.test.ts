import { describe, expect, it } from "vitest";
import { storyRecording } from "./story-recording";

const audio = { _id: "a1", name: "clip.m4a", type: "audio/mp4", url: "/clip.m4a", size: 1 };
const transcript = "<p><strong>You</strong> Hi</p><p><strong>Memento</strong> Hello</p>";

describe("storyRecording", () => {
  it("opens a recording with no words as the recording", () => {
    expect(storyRecording({ attachments: [audio], body: "" })).toBe(audio);
  });

  it("opens a voice-mode call as the recording, though its body is the transcript", () => {
    expect(storyRecording({ attachments: [audio], body: transcript, capture_source: "voice_call" })).toBe(audio);
    const live = { ...audio, name: "voice-call-6f1c2a9e.wav" };
    expect(storyRecording({ attachments: [live], body: transcript })).toBe(live);
  });

  it("keeps written stories with audio, and stories with photos, as stories", () => {
    expect(storyRecording({ attachments: [audio], body: "<p>Grandma's recipe</p>" })).toBeUndefined();
    const photo = { _id: "p1", name: "a.jpg", type: "image/jpeg", url: "/a.jpg", size: 1 };
    expect(storyRecording({ attachments: [photo, audio], body: "", capture_source: "voice_call" })).toBeUndefined();
  });
});
