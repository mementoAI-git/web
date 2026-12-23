import { useSyncExternalStore } from "react";

/**
 * Which Swift Home to show while both are being tried: "a", the widget board, or "b", the widget
 * panel beside a feed. Only one will stay.
 */
export type SwiftHomeVariant = "a" | "b";

export const SWIFT_HOME_STORAGE_KEY = "memento:swift-home";

export const swiftHomeOptions: { value: SwiftHomeVariant; label: string }[] = [
  { value: "a", label: "Home A · Board" },
  { value: "b", label: "Home B · Panel and feed" },
];

const listeners = new Set<() => void>();

function read(): SwiftHomeVariant {
  try {
    return window.localStorage.getItem(SWIFT_HOME_STORAGE_KEY) === "b" ? "b" : "a";
  } catch {
    return "a";
  }
}

let current: SwiftHomeVariant = typeof window === "undefined" ? "a" : read();

export function setSwiftHomeVariant(variant: SwiftHomeVariant) {
  current = variant;
  try {
    window.localStorage.setItem(SWIFT_HOME_STORAGE_KEY, variant);
  } catch {
    // Keep the choice for this visit when storage is unavailable.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SWIFT_HOME_STORAGE_KEY) return;
    current = read();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSwiftHomeVariant(): SwiftHomeVariant {
  return useSyncExternalStore(subscribe, () => current, () => "a");
}
