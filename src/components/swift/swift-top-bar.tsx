import { Flame } from "lucide-react";
import { useStore } from "@/hooks/use-store";
import StreakTracker from "@/components/streak-tracker";
import { ProfileDropdown } from "@/pages/dashboard/component/profile-dropdown";
import type { ReactNode } from "react";
import { cn } from "@/utility";

/** Swift's top right: the streak chip (flame and count), then the profile picture, which opens the account menu. */
export function SwiftAccountControls({ className }: { className?: string }) {
  const { user } = useStore();
  const streak = user?.streak || 0;
  return (
    <div className={cn("flex shrink-0 items-center gap-3", className)}>
      <StreakTracker>
        <button
          type="button"
          aria-label={`Streak: ${streak} ${streak === 1 ? "day" : "days"}`}
          className="swift-chip flex h-12 cursor-pointer items-center gap-2 rounded-full pl-4 pr-[18px] font-rounded text-base font-semibold text-[#0a0a0a] transition-transform duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
        >
          <Flame className="size-5 text-[#FD661A]" strokeWidth={2} aria-hidden />
          <span className="tabular-nums">{streak}</span>
        </button>
      </StreakTracker>
      <ProfileDropdown variant="avatar" large side="bottom" contentClassName="z-[120]" />
    </div>
  );
}

/** The top right on every page but Home, which puts these beside its greeting. */
export function SwiftTopBar({ className, children }: {
  className?: string;
  /** A page's own control, set to the left of the streak. */
  children?: ReactNode;
}) {
  return (
    <div className={cn("mx-auto flex w-full max-w-[1248px] items-center justify-end gap-3 px-4 pt-4 sm:px-6 sm:pt-[54px]", className)}>
      {children}
      <SwiftAccountControls />
    </div>
  );
}
