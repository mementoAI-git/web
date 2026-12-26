import "@/components/motion/nav-icon-motion.css";
import { useRef, type PointerEvent } from "react";

const motionName = (title: string) => title.toLowerCase().replace(/\s+/g, "-");

/**
 * Plays a sidebar icon's small animation when the pointer comes onto its item, line icon or emoji
 * alike. Only a mouse: a tap has no hover, and pressing an item doesn't play it.
 */
export function useNavIconMotion(title: string) {
  const iconRef = useRef<HTMLSpanElement>(null);

  const playOnHover = (event: PointerEvent) => {
    const icon = iconRef.current;
    if (event.pointerType !== "mouse" || !icon) return;
    delete icon.dataset.navMotion;
    void icon.offsetWidth; // Restarts the animation when the pointer comes back.
    icon.dataset.navMotion = motionName(title);
  };

  return { iconRef, playOnHover };
}
