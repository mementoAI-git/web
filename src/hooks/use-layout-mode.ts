import { useSyncExternalStore } from "react";
import { setEmojiSidebarIcons } from "./use-sidebar-icons";

/**
 * How the dashboard is framed.
 * "new" (shown as "Classic"): the slim sidebar with line icons, collapsing to a rail, around an inset page panel.
 * "swift": an iPad-like frame with a widget Home, a pop-out dock at the foot and calm single-column pages.
 * Only the frame changes; the pages inside keep their logic in every layout.
 */
export type LayoutMode = "new" | "swift";

/**
 * What's picked in the layout menus. "swift-b" is an experiment: Swift everywhere, with Home's widgets
 * as a column of small tiles on the right instead of the frosted panel on the left. It frames every
 * page as "swift"; only Home reads the variant (useSwiftVariant).
 */
export type LayoutChoice = LayoutMode | "swift-b";

export const LAYOUT_STORAGE_KEY = "memento:layout";

export const layoutOptions: { value: LayoutChoice; label: string }[] = [
  { value: "swift", label: "Swift" },
  { value: "swift-b", label: "Swift B" },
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
    // Swift is the default until someone picks Classic or the Swift B experiment.
    return stored === "new" || stored === "swift-b" ? stored : "swift";
  } catch {
    return "swift";
  }
}

const modeOf = (choice: LayoutChoice): LayoutMode => (choice === "swift-b" ? "swift" : choice);

/** Lets layout-wide styles, such as Swift's own sky, key off the root element. */
function mark(choice: LayoutChoice) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.layout = modeOf(choice);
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

/** The layout as picked, Swift B included; for the layout menus. */
export function useLayoutChoice(): LayoutChoice {
  return useSyncExternalStore(subscribe, () => current, () => "swift");
}

/** How the dashboard is framed: Swift B frames pages as Swift. */
export function useLayoutMode(): LayoutMode {
  return modeOf(useLayoutChoice());
}

/** Which Swift Home: "a", the panel on the left, or "b", the experiment with tiles on the right. */
export const useSwiftVariant = (): "a" | "b" => (useLayoutChoice() === "swift-b" ? "b" : "a");

export const useIsSwiftLayout = () => useLayoutMode() === "swift";
