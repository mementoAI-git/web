import { useStore } from "@/hooks/use-store";
import StreakTracker from "@/components/streak-tracker";
import { ProfileDropdown } from "@/pages/dashboard/component/profile-dropdown";
import type { ReactNode } from "react";
import { OverviewDesignIcon } from "@/components/overview-design-icon";
import { cn } from "@/utility";
import { useModal } from "@/hooks/use-modal";
import { SearchIcon } from "@/components/icons";
import { ChevronLeft } from "lucide-react";

/** Back to the page underneath, named after it, where the page's title would be. */
export function SwiftBackChip({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className="swift-chip flex h-12 max-w-full cursor-pointer items-center gap-1 rounded-full pl-3 pr-5 font-rounded text-[17px] font-semibold text-[var(--swift-text)] transition-transform duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
    >
      <ChevronLeft aria-hidden className="size-5 shrink-0" strokeWidth={2.2} />
      <span className="truncate">{label}</span>
    </button>
  );
}

/**
 * Swift's top right: a search button that opens memory search, the streak chip (flame and count), then
 * the profile picture, which opens the account menu.
 */
export function SwiftAccountControls({ className }: { className?: string }) {
  const { user } = useStore();
  const { open } = useModal();
  const streak = user?.streak || 0;
  return (
    <div className={cn("flex shrink-0 items-center gap-3", className)}>
      <button
        type="button"
        data-search-trigger
        aria-label="Search memories"
        aria-haspopup="dialog"
        onClick={() => open?.("search-memory")}
        className="swift-chip flex size-12 cursor-pointer items-center justify-center rounded-full transition-[background-color,transform] duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
      >
        <SearchIcon aria-hidden className="size-5" />
      </button>
      <StreakTracker>
        <button
          type="button"
          aria-label={`Streak: ${streak} ${streak === 1 ? "day" : "days"}`}
          className="swift-chip flex h-12 cursor-pointer items-center gap-2 rounded-full pl-4 pr-[18px] font-rounded text-base font-semibold transition-[background-color,transform] duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
        >
          <OverviewDesignIcon name="streak" />
          <span className="tabular-nums">{streak}</span>
        </button>
      </StreakTracker>
      <ProfileDropdown variant="avatar" large side="bottom" contentClassName="z-[120]" />
    </div>
  );
}

/**
 * The bar at the top of every Swift page: the page's title on the left, then any control of the
 * page's own, the streak and the profile on the right. Same place and margins on every page.
 */
export function SwiftTopBar({ className, title, heading = false, lead, children }: {
  className?: string;
  /** Sits where the title would, such as a page's back button. */
  lead?: ReactNode;
  /** The page's name, or Home's greeting. */
  title?: ReactNode;
  /** Make the title the page's main heading, for pages that have no other. */
  heading?: boolean;
  /** A page's own control, set to the left of the streak. */
  children?: ReactNode;
}) {
  const Title = heading ? "h1" : "p";
  return (
    <div className={cn("flex w-full items-center justify-between gap-3 px-4 pb-4 pt-4 sm:px-6 sm:pt-5", className)}>
      {lead ? <div className="min-w-0">{lead}</div> : title ? (
        <Title className="min-w-0 truncate font-garamond text-[30px] font-medium leading-[48px] text-[var(--swift-text)] sm:text-[36px]">
          {title}
        </Title>
      ) : <span />}
      <div className="flex shrink-0 items-center gap-3">
        {children}
        <SwiftAccountControls />
      </div>
    </div>
  );
}
