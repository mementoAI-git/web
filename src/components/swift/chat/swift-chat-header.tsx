import { SlidersHorizontal } from "lucide-react";
import { cn } from "@/utility";

/** Opens Chat settings. It sits beside the streak, top right, and turns dark while they're open. */
export function SwiftChatSettingsButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-label="Chat settings"
      title="Chat settings"
      aria-pressed={open}
      onClick={onToggle}
      className={cn(
        "flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full transition-[background-color,color,transform] duration-200 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong",
        open ? "bg-[#0a0a0a] text-white" : "swift-chip text-[#0a0a0a]",
      )}
    >
      <SlidersHorizontal className="size-5" strokeWidth={2} aria-hidden />
    </button>
  );
}
