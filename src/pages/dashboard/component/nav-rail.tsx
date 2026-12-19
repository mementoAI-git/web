import { Link, useLocation } from "react-router-dom";
import { SquarePen } from "lucide-react";
import { topNavigations } from "./navigation";
import lightBulbIcon from "@/assets/icon/sidebar/light-bulb.svg";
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
  "flex size-11 items-center justify-center rounded-xl text-icon-neutral-weak transition-colors hover:bg-fill-neutral-weak hover:text-icon-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong motion-reduce:transition-none";

/**
 * The slim navigation rail for computers and tablets: the Memento mark on top, the
 * main places as icons in the middle, and Write as the one bright action. The
 * account menu lives in the header, at the top right.
 */
export function NavRail({ className }: { className?: string }) {
  const { pathname } = useLocation();
  const { open } = useModal();

  return (
    <TooltipProvider delayDuration={200}>
      <nav
        aria-label="Main"
        className={cn(
          "navigation-sidebar relative z-[46] h-full w-[88px] shrink-0 flex-col items-center",
          className,
        )}
      >
        <Link
          to="/overview"
          aria-label="Memento home"
          className="mt-6 rounded-lg font-garamond text-3xl leading-none text-text-neutral-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-stroke-neutral-strong"
        >
          M.
        </Link>
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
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
                      <span className="select-none text-[23.896px] leading-none" aria-hidden>{emoji}</span>
                    ) : (
                      <img src={icon} alt="" aria-hidden className="size-6 shrink-0 object-contain" />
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
                className="mt-2 flex size-14 items-center justify-center rounded-full bg-fill-brand-strong text-text-inverse-strong shadow-sm transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-brand-strong focus-visible:ring-offset-2 active:scale-[0.97] motion-reduce:transition-none"
              >
                <SquarePen className="size-6" strokeWidth={2} aria-hidden />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>Write a story</TooltipContent>
          </Tooltip>
        </div>
      </nav>
    </TooltipProvider>
  );
}
