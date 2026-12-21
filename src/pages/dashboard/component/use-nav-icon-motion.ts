import "@/components/motion/nav-icon-motion.css";
import { useLayoutEffect, useRef } from "react";

/** Longer than this after the press, the page was reached some other way. */
const PRESS_WINDOW_MS = 1500;

/**
 * Kept outside React: Feedback and My plan open beside a sidebar of their own, so the item
 * that was pressed and the one that lights up can be different elements.
 */
let lastPress = { title: "", at: -Infinity };

const motionName = (title: string) => title.toLowerCase().replace(/\s+/g, "-");

/** Plays a sidebar icon's small animation when it is selected by a press, not on page load. */
export function useNavIconMotion(title: string, active: boolean) {
  const iconRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const icon = iconRef.current;
    if (!icon) return;
    if (!active) delete icon.dataset.navMotion;
    else if (lastPress.title === title && performance.now() - lastPress.at < PRESS_WINDOW_MS)
      icon.dataset.navMotion = motionName(title);
  }, [active, title]);

  const notePress = () => {
    lastPress = { title, at: performance.now() };
  };

  /** For items that open something without becoming the current page. */
  const playNow = () => {
    const icon = iconRef.current;
    if (!icon) return;
    delete icon.dataset.navMotion;
    void icon.offsetWidth; // Restarts the animation on a second press.
    icon.dataset.navMotion = motionName(title);
  };

  return { iconRef, notePress, playNow };
}
