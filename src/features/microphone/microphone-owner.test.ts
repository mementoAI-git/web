import { beforeEach, describe, expect, it } from "vitest";
import {
  ALREADY_RECORDING_MESSAGE,
  MICROPHONE_IN_CALL_MESSAGE,
  MICROPHONE_RECORDING_MESSAGE,
  callBlockedMessage,
  recordingBlockedMessage,
  resetMicrophoneOwner,
  setCallUsingMicrophone,
  trackRecording,
} from "./microphone-owner";

const fakeRecorder = () => new EventTarget() as unknown as MediaRecorder;

describe("microphone owner", () => {
  beforeEach(resetMicrophoneOwner);

  it("keeps recordings off the microphone during a call", () => {
    expect(recordingBlockedMessage()).toBeNull();
    setCallUsingMicrophone(true);
    expect(recordingBlockedMessage()).toBe(MICROPHONE_IN_CALL_MESSAGE);
    setCallUsingMicrophone(false);
    expect(recordingBlockedMessage()).toBeNull();
  });

  it("keeps calls and second recordings off the microphone while recording", () => {
    const recorder = fakeRecorder();
    trackRecording(recorder);
    expect(callBlockedMessage()).toBeNull();
    recorder.dispatchEvent(new Event("start"));
    expect(callBlockedMessage()).toBe(MICROPHONE_RECORDING_MESSAGE);
    expect(recordingBlockedMessage()).toBe(ALREADY_RECORDING_MESSAGE);
    recorder.dispatchEvent(new Event("stop"));
    expect(callBlockedMessage()).toBeNull();
  });

  it("frees the microphone when a recording fails", () => {
    const recorder = fakeRecorder();
    trackRecording(recorder);
    recorder.dispatchEvent(new Event("start"));
    recorder.dispatchEvent(new Event("error"));
    expect(recordingBlockedMessage()).toBeNull();
  });
});
