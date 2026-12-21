import { Wordmark } from "@/components/wordmark";
import { Fragment } from "react";
import { Link, useLocation } from "react-router-dom";
import { PanelLeftOpen, SquarePen } from "lucide-react";
import { isActiveLink, railSections, type NavigationLink } from "./navigation";
import { useNavIconMotion } from "./use-nav-icon-motion";
import type { SidebarAction } from "./dashboard-sidebar";
import { ProfileDropdown } from "./profile-dropdown";
import { useModal } from "@/hooks/use-modal";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/utility";

const itemClass =
  "flex size-10 items-center justify-center rounded-xl text-icon-neutral-weak transition-colors hover:bg-fill-neutral-weak hover:text-icon-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong motion-reduce:transition-none";

function RailLink({ title, link, Icon, ActiveIcon, active }: NavigationLink & { active: boolean }) {
  const { iconRef, notePress } = useNavIconMotion(title, active);
  const ShownIcon = active ? ActiveIcon : Icon;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          to={link}
          aria-label={title}
          aria-current={active ? "page" : undefined}
          onClick={notePress}
          className={cn(itemClass, active && "text-[var(--nav-active)] hover:text-[var(--nav-active)]")}
        >
          <span ref={iconRef} className="flex">
            <ShownIcon className="size-5" strokeWidth={1.75} aria-hidden />
          </span>
        </Link>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8} className="z-[120]">{title}</TooltipContent>
    </Tooltip>
  );
}

/**
 * The sidebar when collapsed, on computers and tablets: the main pages as icons, Write
 * and the account menu. Everything else is one click away in the full sidebar.
 */
export function NavRail({ className, onExpand, current }: {
  className?: string;
  /** Only for pages without the top bar, which otherwise holds the button that reopens the sidebar. */
  onExpand?: () => void;
  /** Set beside a full-screen page, which none of these links lead to. */
  current?: SidebarAction;
}) {
  const { pathname } = useLocation();
  const { open } = useModal();

  return (
    <TooltipProvider delayDuration={200}>
      <nav
        aria-label="Main"
        className={cn(
          "navigation-sidebar relative z-[46] h-full w-[72px] shrink-0 flex-col items-center",
          className,
        )}
      >
        <div className="flex h-[73px] shrink-0 items-center">
          <Link to="/overview" aria-label="Memento home" className="rounded-lg px-1 no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-stroke-neutral-strong"><Wordmark short className="text-text-neutral-weak" /></Link>
        </div>
        {onExpand ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" aria-label="Expand sidebar" data-sidebar-toggle="" onClick={onExpand} className={cn(itemClass, "mb-3 shrink-0")}>
                <PanelLeftOpen className="size-5" strokeWidth={1.75} aria-hidden />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8} className="z-[120]">Expand sidebar</TooltipContent>
          </Tooltip>
        ) : null}
        <div className="hide-scrollbar flex min-h-0 flex-1 flex-col items-center gap-2 overflow-y-auto px-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Write a story"
                onClick={() => open("create-memory")}
                className="flex size-10 shrink-0 items-center justify-center rounded-2xl text-icon-neutral-strong transition-[transform,background-color] hover:bg-fill-tab-active hover:text-text-tab-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-stroke-neutral-strong active:scale-[0.97] motion-reduce:transition-none"
              >
                <SquarePen className="size-5" strokeWidth={1.75} aria-hidden />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8} className="z-[120]">Write a story</TooltipContent>
          </Tooltip>
          {railSections.map((links) => (
            <Fragment key={links[0].link}>
              <span aria-hidden className="h-1" />
              {links.map((item) => (
                <RailLink key={item.link} {...item} active={!current && isActiveLink(pathname, item.link)} />
              ))}
            </Fragment>
          ))}
        </div>
        <div className="shrink-0 pb-5 pt-2">
          <ProfileDropdown variant="avatar" side="right" contentClassName="z-[120]" />
        </div>
      </nav>
    </TooltipProvider>
  );
}
