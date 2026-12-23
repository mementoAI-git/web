import { useSyncExternalStore } from "react";

/** A page laid over the Swift frame (a recording) puts its back button in the top bar. */
export type SwiftBack = { label: string; onBack: () => void };

let current: SwiftBack | null = null;
const listeners = new Set<() => void>();

export function setSwiftBack(next: SwiftBack | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function useSwiftBack() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => null,
  );
}
