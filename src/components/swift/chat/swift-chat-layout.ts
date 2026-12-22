import { useSyncExternalStore } from "react";

/** The settings panel's width beside the chat column, as in the design. */
export const SWIFT_CHAT_SETTINGS_WIDTH = 400;
/** The room between the chat column and the panel. */
export const SWIFT_CHAT_SETTINGS_GAP = 56;
/** Below this the column and panel don't fit side by side, so settings open as a drawer instead. */
export const SWIFT_CHAT_SETTINGS_MIN_VIEWPORT = 1120;

const query = `(min-width: ${SWIFT_CHAT_SETTINGS_MIN_VIEWPORT}px)`;
const canMatch = () => typeof window !== "undefined" && typeof window.matchMedia === "function";
const subscribe = (onChange: () => void) => {
  if (!canMatch()) return () => {};
  const list = window.matchMedia(query);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
};

/** Whether the chat column and its settings panel fit side by side. */
export function useSwiftChatIsWide() {
  return useSyncExternalStore(subscribe, () => (canMatch() ? window.matchMedia(query).matches : true), () => true);
}
