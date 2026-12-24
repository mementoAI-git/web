import { useSyncExternalStore } from "react";
import { setEmojiSidebarIcons } from "./use-sidebar-icons";

/**
 * How the dashboard is framed.
 * "new" (shown as "Classic"): the slim sidebar with line icons, collapsing to a rail, around an inset page panel.
 * "swift": an iPad-like frame with a widget Home, a pop-out dock at the foot and calm single-column pages.
 * Only the frame changes; the pages inside keep their logic in every layout.
 */
export type LayoutMode = "new" | "swift";

export const LAYOUT_STORAGE_KEY = "memento:layout";

export const layoutOptions: { value: LayoutMode; label: string }[] = [
  { value: "swift", label: "Swift" },
  { value: "new", label: "Classic" },
];

const listeners = new Set<() => void>();

function read(): LayoutMode {
  try {
    const stored = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    // Classic was retired: its people move to New and keep the emoji icons they had.
    if (stored === "classic") {
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, "new");
      setEmojiSidebarIcons(true);
      return "new";
    }
    // Swift is the default until someone picks Classic.
    return stored === "new" ? stored : "swift";
  } catch {
    return "swift";
  }
}

/** Lets layout-wide styles, such as Swift's own sky, key off the root element. */
function mark(mode: LayoutMode) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.layout = mode;
}

let current: LayoutMode = typeof window === "undefined" ? "swift" : read();
mark(current);

export function setLayoutMode(mode: LayoutMode) {
  current = mode;
  mark(mode);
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
    mark(current);
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLayoutMode(): LayoutMode {
  return useSyncExternalStore(subscribe, () => current, () => "swift");
}

export const useIsSwiftLayout = () => useLayoutMode() === "swift";
