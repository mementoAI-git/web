import { useSyncExternalStore } from "react";
import { setEmojiSidebarIcons } from "./use-sidebar-icons";

/**
 * How the dashboard is framed.
 * "new" (shown as "Classic"): the slim sidebar with line icons, collapsing to a rail, around an inset page panel.
 * "swift": an iPad-like frame with a widget Home, a pop-out dock at the foot and calm single-column pages.
 * Only the frame changes; the pages inside keep their logic in every layout.
 */
export type LayoutMode = "new" | "swift";

/** What's picked in the layout menus. */
export type LayoutChoice = LayoutMode;

export const LAYOUT_STORAGE_KEY = "memento:layout";

export const layoutOptions: { value: LayoutChoice; label: string }[] = [
  { value: "swift", label: "Swift" },
  { value: "new", label: "Classic" },
];

const listeners = new Set<() => void>();

function read(): LayoutChoice {
  try {
    const stored = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    // Classic was retired: its people move to New and keep the emoji icons they had.
    if (stored === "classic") {
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, "new");
      setEmojiSidebarIcons(true);
      return "new";
    }
    // Swift is the default until someone picks Classic. The Swift B experiment became Swift, so
    // anyone who had picked it lands there too.
    return stored === "new" ? "new" : "swift";
  } catch {
    return "swift";
  }
}

/** Lets layout-wide styles, such as Swift's own sky, key off the root element. */
function mark(choice: LayoutChoice) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.layout = choice;
}

let current: LayoutChoice = typeof window === "undefined" ? "swift" : read();
mark(current);

export function setLayoutMode(choice: LayoutChoice) {
  current = choice;
  mark(choice);
  try {
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, choice);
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

/** The layout as picked; for the layout menus. */
export function useLayoutChoice(): LayoutChoice {
  return useSyncExternalStore(subscribe, () => current, () => "swift");
}

/** How the dashboard is framed. */
export const useLayoutMode = useLayoutChoice;

export const useIsSwiftLayout = () => useLayoutMode() === "swift";
