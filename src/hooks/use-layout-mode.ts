import { useSyncExternalStore } from "react";

/**
 * How the dashboard is framed.
 * "new": the slim sidebar with line icons, collapsing to a rail, around an inset page panel.
 * "classic": the original sidebar with emoji icons beside an open page, as first launched.
 * Only the frame changes; every page and card inside is the same in both.
 */
export type LayoutMode = "new" | "classic";

export const LAYOUT_STORAGE_KEY = "memento:layout";

export const layoutOptions: { value: LayoutMode; label: string }[] = [
  { value: "new", label: "New" },
  { value: "classic", label: "Classic" },
];

const listeners = new Set<() => void>();

function read(): LayoutMode {
  try {
    return window.localStorage.getItem(LAYOUT_STORAGE_KEY) === "classic" ? "classic" : "new";
  } catch {
    return "new";
  }
}

let current: LayoutMode = typeof window === "undefined" ? "new" : read();

export function setLayoutMode(mode: LayoutMode) {
  current = mode;
  try {
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, mode);
  } catch {
    // Keep the choice for this visit when storage is unavailable.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changing the layout changes it here too.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== LAYOUT_STORAGE_KEY) return;
    current = read();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLayoutMode(): LayoutMode {
  return useSyncExternalStore(subscribe, () => current, () => "new");
}

export const useIsClassicLayout = () => useLayoutMode() === "classic";
