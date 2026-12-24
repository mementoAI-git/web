import { useSyncExternalStore } from "react";

/** Swaps the New layout's line icons in the sidebar and rail for the emoji ones it first launched with. */
export const SIDEBAR_ICONS_STORAGE_KEY = "memento:sidebar-icons";

const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_ICONS_STORAGE_KEY) === "emoji";
  } catch {
    return false;
  }
}

let current = typeof window === "undefined" ? false : read();

export function setEmojiSidebarIcons(on: boolean) {
  current = on;
  try {
    if (on) window.localStorage.setItem(SIDEBAR_ICONS_STORAGE_KEY, "emoji");
    else window.localStorage.removeItem(SIDEBAR_ICONS_STORAGE_KEY);
  } catch {
    // Keep the choice for this visit when storage is unavailable.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changing it changes it here too.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SIDEBAR_ICONS_STORAGE_KEY) return;
    current = read();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useEmojiSidebarIcons(): boolean {
  return useSyncExternalStore(subscribe, () => current, () => false);
}
