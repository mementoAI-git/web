import { useStore } from "@/hooks/use-store";
import StreakTracker from "@/components/streak-tracker";
import streakFlame from "@/assets/image/streak-flame.webp";
import { ProfileDropdown } from "@/pages/dashboard/component/profile-dropdown";
import { cn } from "@/utility";

/** Swift's top right: the streak chip (flame and count), then the profile picture, which opens the account menu. */
export function SwiftTopBar({ className }: { className?: string }) {
  const { user } = useStore();
  const streak = user?.streak || 0;

  return (
    <div
      className={cn(
        "pointer-events-none flex items-center justify-end gap-2 px-4 pt-3 sm:px-6 sm:pt-5 [&>*]:pointer-events-auto",
        className,
      )}
    >
      <StreakTracker>
        <button
          type="button"
          aria-label={`Streak: ${streak} ${streak === 1 ? "day" : "days"}`}
          className="swift-card flex h-10 cursor-pointer items-center gap-1.5 !rounded-full !px-3.5 !py-0 font-rounded text-[15px] font-semibold text-text-neutral-strong transition-transform duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
        >
          <img src={streakFlame} alt="" aria-hidden className="size-5 object-contain" />
          <span className="tabular-nums">{streak}</span>
        </button>
      </StreakTracker>
      <ProfileDropdown variant="avatar" side="bottom" contentClassName="z-[120]" />
    </div>
  );
}
