import { useEffect, useState, type RefObject } from "react";

/** The chat column's width, as in the design. */
export const SWIFT_CHAT_COLUMN_WIDTH = 600;
/** The page's side margin from the sm breakpoint up. */
const PAGE_MARGIN = 24;
/** The room kept between the chat column and the settings panel. */
const PANEL_GAP = 24;
const PANEL_MAX_WIDTH = 336;
/** Narrower than this the settings are cramped, so they open as a drawer instead. */
const PANEL_MIN_WIDTH = 280;

/**
 * How wide the settings panel can be in the room to the right of the centred chat column, so it
 * opens without moving the chat. Null when there isn't enough room for it.
 */
export function swiftChatPanelWidth(pageWidth: number): number | null {
  const room = (pageWidth - SWIFT_CHAT_COLUMN_WIDTH) / 2 - PAGE_MARGIN - PANEL_GAP;
  return room >= PANEL_MIN_WIDTH ? Math.min(PANEL_MAX_WIDTH, Math.floor(room)) : null;
}

/** Where the settings panel sits: as wide as the room allows, under the top bar, at the page's right margin. */
export type SwiftChatPanelPlace = { width: number; top: number; right: number };

/** The space from the top of the chat page to the top of the settings panel, under the top bar. */
const PANEL_TOP = 84;

/** Where the settings panel goes on the page as it is now, following resizes. Null when it doesn't fit. */
export function useSwiftChatPanelPlace(page: RefObject<HTMLElement | null>, enabled: boolean): SwiftChatPanelPlace | null {
  const [place, setPlace] = useState<SwiftChatPanelPlace | null>(null);
  useEffect(() => {
    const element = page.current;
    if (!enabled || !element) return;
    const measure = () => {
      const width = swiftChatPanelWidth(element.clientWidth);
      const rect = element.getBoundingClientRect();
      setPlace((previous) => {
        if (width === null) return null;
        const next = { width, top: Math.round(rect.top + PANEL_TOP), right: Math.round(window.innerWidth - rect.right + PAGE_MARGIN) };
        return previous && previous.width === next.width && previous.top === next.top && previous.right === next.right ? previous : next;
      });
    };
    measure();
    window.addEventListener("resize", measure);
    if (typeof ResizeObserver === "undefined") return () => window.removeEventListener("resize", measure);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      window.removeEventListener("resize", measure);
      observer.disconnect();
    };
  }, [page, enabled]);
  return enabled ? place : null;
}
