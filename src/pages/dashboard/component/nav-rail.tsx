import { Link, useLocation } from "react-router-dom";
import { SquarePen } from "lucide-react";
import { topNavigations } from "./navigation";
import lightBulbIcon from "@/assets/icon/sidebar/light-bulb.svg";
import linkIcon from "@/assets/icon/sidebar/link.svg";
import gearIcon from "@/assets/icon/sidebar/gear.svg";
import { useModal } from "@/hooks/use-modal";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/utility";

type RailLink = { title: string; link: string; icon?: string; emoji?: string };

/** The same places and icons as the full sidebar, Insights included. */
const railLinks: RailLink[] = [...topNavigations, { icon: lightBulbIcon, title: "Insights", link: "/insights" }];

const isActiveLink = (pathname: string, link: string) => {
  if (pathname.startsWith("/chat/reply/")) return link === "/explore";
  if (link === "/overview" && pathname === "/") return true;
  if (link === "/insights") return pathname === link;
  return pathname === link || pathname.startsWith(`${link}/`);
};

const itemClass =
  "flex size-10 items-center justify-center rounded-xl text-icon-neutral-weak transition-colors hover:bg-fill-neutral-weak hover:text-icon-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong motion-reduce:transition-none";

/**
 * The slim navigation rail for computers and tablets: the Memento mark on top, the
 * main places as icons in the middle, and Write as the one bright action. The
 * account menu lives in the header, at the top right.
 */
export function NavRail({ className }: { className?: string }) {
  const { pathname } = useLocation();
  const { open } = useModal();
  const settingsActive = pathname === "/settings" || pathname.startsWith("/settings/");

  return (
    <TooltipProvider delayDuration={200}>
      <nav
        aria-label="Main"
        className={cn(
          "navigation-sidebar relative z-[46] h-full w-16 shrink-0 flex-col items-center",
          className,
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-2">
          {railLinks.map(({ title, link, icon, emoji }) => {
            const active = isActiveLink(pathname, link);
            return (
              <Tooltip key={link}>
                <TooltipTrigger asChild>
                  <Link
                    to={link}
                    aria-label={title}
                    aria-current={active ? "page" : undefined}
                    className={cn(itemClass, active && "bg-fill-neutral-weak text-icon-neutral-strong")}
                  >
                    {emoji ? (
                      <span className="select-none text-xl leading-none" aria-hidden>{emoji}</span>
                    ) : (
                      <img src={icon} alt="" aria-hidden className="size-5 shrink-0 object-contain" />
                    )}
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>{title}</TooltipContent>
              </Tooltip>
            );
          })}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Write a story"
                onClick={() => open("create-memory")}
                className="flex size-10 items-center justify-center rounded-xl bg-fill-brand-strong text-text-inverse-strong transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-brand-strong focus-visible:ring-offset-2 active:scale-[0.97] motion-reduce:transition-none"
              >
                <SquarePen className="size-5" strokeWidth={1.75} aria-hidden />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>Write a story</TooltipContent>
          </Tooltip>
        </div>
        {/* Account places, at the foot of the rail like the full sidebar's footer. */}
        <div className="flex flex-col items-center gap-2 pb-6">
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" aria-label="Invite friends" onClick={() => open("invite-friends")} className={itemClass}>
                <img src={linkIcon} alt="" aria-hidden className="sky-deepen-icon size-5 shrink-0 object-contain" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>Invite friends</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to="/settings"
                aria-label="Settings"
                aria-current={settingsActive ? "page" : undefined}
                className={cn(itemClass, settingsActive && "bg-fill-neutral-weak text-icon-neutral-strong")}
              >
                <img src={gearIcon} alt="" aria-hidden className="sky-deepen-icon size-5 shrink-0 object-contain" />
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>Settings</TooltipContent>
          </Tooltip>
        </div>
      </nav>
    </TooltipProvider>
  );
}
