import type { AriaRole, MouseEvent, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/utility";

type StripBannerProps = {
  children: ReactNode;
  className?: string;
  role?: AriaRole;
  /**
   * The banner's one main action. Clicking anywhere on the surface runs it, as
   * if the banner's link had been clicked. Its own links and buttons keep
   * their behaviour, so keyboard and screen reader users still reach the
   * action through them.
   */
  onActivate?: () => void;
};

/** Clicks on a link, button or field inside the banner are theirs, not the banner's. */
const INTERACTIVE = "a, button, input, select, textarea, [role='button']";

/**
 * Shared app-wide strip banner: a full-width strip across the top of the page,
 * above the sidebar and header. Theme tokens keep it adaptive in every theme;
 * portaled overlays still cover it.
 */
export function StripBanner({
  children,
  className,
  role = "status",
  onActivate,
}: StripBannerProps) {
  const handleClick = onActivate
    ? (event: MouseEvent<HTMLDivElement>) => {
        const target = event.target as HTMLElement;
        const hit = target.closest(INTERACTIVE);
        if (hit && event.currentTarget.contains(hit)) return;
        onActivate();
      }
    : undefined;
  return (
    // A solid page-colour base under an amber tint, so the strip stays opaque
    // over the sky and glass backgrounds in every theme.
    <div className="relative z-[45] w-full min-w-0 shrink-0 bg-bg-neutral-solid">
      <div
        className={cn(
          "w-full border-b border-stroke-warning-strong/30 bg-fill-warning-strong/15 text-text-neutral-strong",
          onActivate &&
            "cursor-pointer transition-colors hover:bg-fill-warning-strong/20 motion-reduce:transition-none",
          className,
        )}
        role={role}
        onClick={handleClick}
      >
        {children}
      </div>
    </div>
  );
}

/** Small desktop button for a banner's main action. Phones tap the banner itself. */
export function StripBannerAction({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size="xs"
      className="hidden shrink-0 rounded-full md:inline-flex"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
