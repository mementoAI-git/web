/**
 * Who has the microphone, as in the mobile app: a voice call and a recording
 * can't use it at the same time, and only one recording runs at once.
 */
export const MICROPHONE_IN_CALL_MESSAGE =
  "The microphone is busy with a call. End the call, then record.";
export const MICROPHONE_RECORDING_MESSAGE =
  "You’re recording. Stop the recording to use the microphone.";
export const ALREADY_RECORDING_MESSAGE =
  "You’re already recording. Stop that recording, then start this one.";

let call = false;
const recordings = new Set<object>();

export function setCallUsingMicrophone(active: boolean) {
  call = active;
}

/** Counts a recorder as holding the microphone from its start until it stops or fails. */
export function trackRecording(recorder: MediaRecorder) {
  if (typeof recorder.addEventListener !== "function") return;
  const release = () => recordings.delete(recorder);
  recorder.addEventListener("start", () => recordings.add(recorder));
  recorder.addEventListener("stop", release);
  recorder.addEventListener("error", release);
}

/** Why a new recording can't start right now, or null. */
export function recordingBlockedMessage(): string | null {
  if (call) return MICROPHONE_IN_CALL_MESSAGE;
  if (recordings.size > 0) return ALREADY_RECORDING_MESSAGE;
  return null;
}

/** Why a voice call can't start right now, or null. */
export function callBlockedMessage(): string | null {
  return recordings.size > 0 ? MICROPHONE_RECORDING_MESSAGE : null;
}

/** Tests only. */
export function resetMicrophoneOwner() {
  call = false;
  recordings.clear();
}
