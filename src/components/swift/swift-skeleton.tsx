import type { CSSProperties } from "react";
import { cn } from "@/utility";
import { SwiftTopBar } from "./swift-top-bar";
import "./loading-shapes.css";

/**
 * Swift's loading shapes. "bone" sits on the sky (a frosted block), "line" sits inside a card.
 * Both carry one slow light sweep (see swift.css), and stand still for reduced motion.
 */
export function Bone({ className, style, line = false }: { className?: string; style?: CSSProperties; line?: boolean }) {
  return <span aria-hidden className={cn("swift-bone block", line && "swift-bone--line", className)} style={style} />;
}

/** Rows of cards with a title and a line under it: lists of insights, observations, questions. */
export function SwiftCardRowsSkeleton({ label, rows = 4, className }: { label: string; rows?: number; className?: string }) {
  return (
    <div role="status" aria-label={label} className={cn("flex flex-col gap-3", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="swift-bone-card flex flex-col gap-3 rounded-[22px] px-5 py-[18px]">
          <Bone line className="h-4 rounded-full" style={{ width: `${[72, 58, 66, 50][i % 4]}%` }} />
          <Bone line className="h-3 w-[38%] rounded-full" />
        </div>
      ))}
    </div>
  );
}

/**
 * The Swift chat while the conversation loads, laid out like the real page: the bar, whose Memento
 * it is, a few bubbles each way, and the composer pill. `topBar` is for Swift's own chat, which
 * draws its own bar; a connection's chat sits under the shell's.
 */
export function SwiftChatSkeleton({ topBar }: { topBar: boolean }) {
  const bubbles: { mine: boolean; width: string; height: number }[] = [
    { mine: false, width: "72%", height: 88 },
    { mine: true, width: "46%", height: 46 },
    { mine: false, width: "64%", height: 66 },
    { mine: true, width: "38%", height: 46 },
  ];
  return (
    <div role="status" aria-label="Loading your conversation" className="relative flex h-full min-h-0 min-w-0 flex-1 justify-center self-stretch overflow-hidden px-4 sm:px-6">
      {topBar ? <SwiftTopBar heading title="Chat" className="pointer-events-none absolute inset-x-0 top-0 z-10 [&>*]:pointer-events-auto" /> : null}
      <div className="flex min-h-0 w-full min-w-0 max-w-[600px] flex-col">
        <div className={cn("flex shrink-0 flex-col items-center gap-2", topBar ? "pt-[72px] sm:pt-5" : "pt-5")}>
          <Bone className="size-12 rounded-full" />
          <Bone className="h-3 w-24 rounded-full" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col justify-end gap-3 overflow-hidden pb-4 pt-6">
          <Bone className="mx-auto mb-1 h-3 w-16 rounded-full" />
          {bubbles.map((bubble, i) => (
            <Bone
              key={i}
              className={cn("rounded-[20px]", bubble.mine ? "ml-auto" : "swift-bone--paper")}
              style={{ width: bubble.width, height: bubble.height, maxWidth: 512 }}
            />
          ))}
        </div>
        <div className="shrink-0 pb-3 pt-1">
          <div className="swift-bone-card flex h-[58px] items-center gap-3 rounded-full p-[7px]">
            <Bone line className="size-11 shrink-0 rounded-full" />
            <Bone line className="h-3.5 w-40 rounded-full" />
            <Bone line className="ml-auto size-11 shrink-0 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
