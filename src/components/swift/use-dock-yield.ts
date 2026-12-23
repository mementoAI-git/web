import { useEffect, useState, type RefObject } from "react";

/** How long after the last scroll the dock waits before it grows back. */
const REST_MS = 650;
/** A scroll only counts if the person just used the wheel, a finger or a key; the app's own scrolling doesn't. */
const INPUT_WINDOW_MS = 1200;

/**
 * True while the person is scrolling the page inside `root`, as on iPhone, where the tab bar shrinks
 * out of the way as you scroll and grows back when you stop.
 */
export function useDockYield(root: RefObject<HTMLElement | null>, enabled: boolean) {
  const [yielding, setYielding] = useState(false);

  useEffect(() => {
    const element = root.current;
    if (!enabled || !element) return;
    let lastInput = 0;
    let rest: number | undefined;
    const onInput = () => {
      lastInput = Date.now();
    };
    const onScroll = (event: Event) => {
      if (Date.now() - lastInput > INPUT_WINDOW_MS) return;
      // Only the page itself: not a menu, the settings column or the dock.
      if (!(event.target instanceof Element) || !event.target.closest("main") || event.target.closest("aside")) return;
      setYielding(true);
      window.clearTimeout(rest);
      rest = window.setTimeout(() => setYielding(false), REST_MS);
    };
    const inputs = ["wheel", "touchmove", "pointerdown", "keydown"] as const;
    for (const name of inputs) element.addEventListener(name, onInput, { capture: true, passive: true });
    // Scroll events don't bubble, so they're caught on the way down.
    element.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      for (const name of inputs) element.removeEventListener(name, onInput, { capture: true });
      element.removeEventListener("scroll", onScroll, { capture: true });
      window.clearTimeout(rest);
      setYielding(false);
    };
  }, [root, enabled]);

  return enabled && yielding;
}
