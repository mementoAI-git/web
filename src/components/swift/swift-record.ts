import { useSyncExternalStore } from "react";

/**
 * Swift's one recorder lives in the shell, so a recording keeps going from page to page and shows in
 * the dock. The shell shares its start here, so other Record buttons (Home's capture card) use it too.
 */
type StartRecording = () => void;

let current: StartRecording | null = null;
const listeners = new Set<() => void>();

export function setSwiftRecord(next: StartRecording | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

/** Starts Swift's recorder, or null outside Swift (the caller records on its own). */
export function useSwiftRecord() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => null,
  );
}
