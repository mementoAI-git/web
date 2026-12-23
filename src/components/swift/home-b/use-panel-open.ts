import { useCallback, useState } from "react";

export const PANEL_STORAGE_KEY = "memento:swift-home-panel";

/** Below this width the panel starts hidden, so the feed keeps its room; it can still be opened. */
export const PANEL_AUTO_OPEN_MIN_WIDTH = 1100;

function storedOpen() {
  try {
    return window.localStorage.getItem(PANEL_STORAGE_KEY) !== "hidden";
  } catch {
    return true;
  }
}

/** Whether Home B's widget panel is showing. Hiding or showing it is remembered on this device. */
export function usePanelOpen() {
  const [open, setOpen] = useState(
    () => typeof window !== "undefined" && window.innerWidth >= PANEL_AUTO_OPEN_MIN_WIDTH && storedOpen(),
  );
  const toggle = useCallback((next?: boolean) => {
    setOpen((current) => {
      const value = next ?? !current;
      try {
        window.localStorage.setItem(PANEL_STORAGE_KEY, value ? "shown" : "hidden");
      } catch {
        // Keep the choice for this visit when storage is unavailable.
      }
      return value;
    });
  }, []);
  return [open, toggle] as const;
}
