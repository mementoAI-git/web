import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { ChatSwitcher } from "@/pages/dashboard/chat/chat-switcher";
import { cn } from "@/utility";
import { SwiftAccountControls } from "../swift-top-bar";

/**
 * The head of Swift's Chat: a small label, the title (which switches to a connection's Memento),
 * and the settings button. The streak and profile join it where the page has no room beside it.
 */
export function SwiftChatHeader({
  label,
  title,
  settingsOpen,
  onToggleSettings,
  showAccount,
}: {
  label: string;
  title: string;
  settingsOpen?: boolean;
  onToggleSettings?: () => void;
  /** Put the streak and profile in the header, for narrow screens. */
  showAccount?: boolean;
}) {
  return (
    <header className="flex shrink-0 items-end justify-between gap-3 pt-4 sm:pt-10">
      <div className="min-w-0">
        <p
          className={cn(
            "font-azeret text-[11px] font-medium uppercase leading-4 tracking-[0.1em] max-sm:hidden text-[var(--swift-text-muted)] transition-opacity",
            settingsOpen && "min-[1100px]:opacity-0",
          )}
        >
          {label}
        </p>
        <ChatSwitcher>
          <button
            type="button"
            aria-label={`${title}. Change Memento`}
            className="group mt-1.5 flex max-w-full cursor-pointer items-center gap-1.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
          >
            <h1 className="min-w-0 truncate font-garamond text-[32px] font-medium leading-[40px] text-[var(--swift-text)] sm:text-[36px]">
              {title}
            </h1>
            <ChevronDown
              className="size-5 shrink-0 text-[var(--swift-text-muted)] opacity-60 transition-opacity group-hover:opacity-100"
              strokeWidth={2}
              aria-hidden
            />
          </button>
        </ChatSwitcher>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {onToggleSettings ? (
          <button
            type="button"
            aria-label="Chat settings"
            aria-pressed={Boolean(settingsOpen)}
            onClick={onToggleSettings}
            className={cn(
              "flex size-11 cursor-pointer items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong",
              settingsOpen
                ? "bg-[#0a0a0a] text-white"
                : "swift-chip text-[var(--swift-text)]",
            )}
          >
            <SlidersHorizontal className="size-[18px]" strokeWidth={2} aria-hidden />
          </button>
        ) : null}
        {showAccount ? <SwiftAccountControls className="min-[1100px]:hidden" /> : null}
      </div>
    </header>
  );
}
