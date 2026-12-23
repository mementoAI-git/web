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

/** The settings panel's width for the page as it is now, following resizes. */
export function useSwiftChatPanelWidth(page: RefObject<HTMLElement | null>, enabled: boolean): number | null {
  const [width, setWidth] = useState<number | null>(null);
  useEffect(() => {
    const element = page.current;
    if (!enabled || !element) return;
    const measure = () => setWidth(swiftChatPanelWidth(element.clientWidth));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [page, enabled]);
  return enabled ? width : null;
}
