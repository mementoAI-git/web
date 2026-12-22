import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, type ReactNode } from "react";
import { cn } from "@/utility";

export type SwipeTrackHandle = { go: (index: number) => void };

/**
 * Full-width slides you swipe between: touch and trackpads scroll natively and snap; a mouse can drag.
 * Reports the slide in view, and `go` moves to one (for arrows and dots).
 */
export const SwipeTrack = forwardRef<
  SwipeTrackHandle,
  { slides: ReactNode[]; onIndex: (index: number) => void; className?: string; label: string }
>(function SwipeTrack({ slides, onIndex, className, label }, ref) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const go = useCallback((index: number) => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: index * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  }, []);
  useImperativeHandle(ref, () => ({ go }), [go]);

  // The slide nearest the middle is the one in view.
  const onScroll = () => {
    const el = track.current;
    if (el && el.clientWidth) onIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  // Back to the first slide when the set changes (a shuffle).
  const count = slides.length;
  useEffect(() => {
    track.current?.scrollTo({ left: 0 });
  }, [count]);

  return (
    <div
      ref={track}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onScroll={onScroll}
      onPointerDown={(event) => {
        if (event.pointerType !== "mouse" || event.button !== 0 || !track.current) return;
        drag.current = { x: event.clientX, left: track.current.scrollLeft, moved: false };
      }}
      onPointerMove={(event) => {
        const el = track.current;
        const state = drag.current;
        if (!el || !state) return;
        const dx = event.clientX - state.x;
        if (!state.moved && Math.abs(dx) < 6) return;
        if (!state.moved) {
          state.moved = true;
          el.setPointerCapture(event.pointerId);
          el.style.scrollSnapType = "none";
        }
        el.scrollLeft = state.left - dx;
      }}
      onPointerUp={(event) => {
        const el = track.current;
        const state = drag.current;
        drag.current = null;
        if (!el || !state?.moved) return;
        suppressClick.current = true;
        el.releasePointerCapture(event.pointerId);
        el.style.scrollSnapType = "";
        const dx = event.clientX - state.x;
        const from = Math.round(state.left / el.clientWidth);
        // A short flick is enough to move one slide.
        const to = Math.abs(dx) > 40 ? from + (dx < 0 ? 1 : -1) : from;
        go(Math.max(0, Math.min(count - 1, to)));
      }}
      onClickCapture={(event) => {
        if (!suppressClick.current) return;
        suppressClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
      className={cn(
        "hide-scrollbar flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain select-none",
        className,
      )}
    >
      {slides.map((slide, index) => (
        <div
          key={index}
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${count}`}
          className="relative size-full shrink-0 snap-start snap-always"
        >
          {slide}
        </div>
      ))}
    </div>
  );
});

/** Dots under a swipe track; the current one is a short bar. Clicking one goes there. */
export function SwipeDots({
  count,
  index,
  onGo,
  tone = "dark",
  className,
}: {
  count: number;
  index: number;
  onGo: (index: number) => void;
  tone?: "dark" | "light";
  className?: string;
}) {
  if (count < 2) return null;
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      {Array.from({ length: count }, (_, dot) => (
        <button
          key={dot}
          type="button"
          aria-label={`Show ${dot + 1} of ${count}`}
          aria-current={dot === index ? "true" : undefined}
          onClick={() => onGo(dot)}
          className="flex h-4 cursor-pointer items-center"
        >
          <span
            className={cn(
              "h-1.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none",
              dot === index ? "w-[18px]" : "w-1.5",
              tone === "light"
                ? dot === index
                  ? "bg-white"
                  : "bg-[rgba(250,250,250,0.45)]"
                : dot === index
                  ? "bg-[var(--swift-text)]"
                  : "bg-[var(--swift-text-muted)] opacity-35",
            )}
          />
        </button>
      ))}
    </div>
  );
}
