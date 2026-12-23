import { useStore } from "@/hooks/use-store";
import StreakTracker from "@/components/streak-tracker";
import { ProfileDropdown } from "@/pages/dashboard/component/profile-dropdown";
import type { ReactNode } from "react";
import { OverviewDesignIcon } from "@/components/overview-design-icon";
import { cn } from "@/utility";
import { useLocation } from "react-router-dom";
import { useModal } from "@/hooks/use-modal";
import { SearchIcon } from "@/components/icons";

/**
 * Swift's top right: a search bar that opens memory search, the streak chip (flame and count), then
 * the profile picture, which opens the account menu. Stories has its own search, so it skips the bar.
 */
export function SwiftAccountControls({ className }: { className?: string }) {
  const { user } = useStore();
  const { open } = useModal();
  const { pathname } = useLocation();
  const streak = user?.streak || 0;
  return (
    <div className={cn("flex shrink-0 items-center gap-3", className)}>
      {pathname.startsWith("/stories") ? null : (
        <button
          type="button"
          data-search-trigger
          aria-label="Search memories"
          aria-haspopup="dialog"
          onClick={() => open?.("search-memory")}
          className="swift-chip flex h-12 cursor-pointer items-center gap-2.5 rounded-full px-4 font-rounded text-base transition-[background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong md:w-[220px]"
        >
          <SearchIcon aria-hidden className="size-5 shrink-0 opacity-70" />
          <span className="hidden opacity-60 md:inline">Search</span>
        </button>
      )}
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
export function SwiftTopBar({ className, title, heading = false, children }: {
  className?: string;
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
      {title ? (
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
