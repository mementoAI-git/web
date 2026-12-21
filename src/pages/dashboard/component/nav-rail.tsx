import { Fragment } from "react";
import { Link, useLocation } from "react-router-dom";
import { PanelLeftOpen, SquarePen } from "lucide-react";
import { isActiveLink, railSections } from "./navigation";
import { useModal } from "@/hooks/use-modal";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/utility";

const itemClass =
  "flex size-10 items-center justify-center rounded-xl text-icon-neutral-weak transition-colors hover:bg-fill-neutral-weak hover:text-icon-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong motion-reduce:transition-none";

/**
 * The sidebar when collapsed, on computers and tablets: the main pages as icons and
 * Write. Everything else is one click away in the full sidebar or the account menu.
 */
export function NavRail({ className, onExpand }: { className?: string; onExpand: () => void }) {
  const { pathname } = useLocation();
  const { open } = useModal();

  return (
    <TooltipProvider delayDuration={200}>
      <nav
        aria-label="Main"
        className={cn(
          "navigation-sidebar relative z-[46] h-full w-16 shrink-0 flex-col items-center border-r border-stroke-neutral-weak",
          className,
        )}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" aria-label="Expand sidebar" data-sidebar-toggle="" onClick={onExpand} className={cn(itemClass, "mb-3 mt-2 shrink-0")}>
              <PanelLeftOpen className="size-5" strokeWidth={1.75} aria-hidden />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8}>Expand sidebar</TooltipContent>
        </Tooltip>
        <div className="flex flex-col items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Write a story"
                onClick={() => open("create-memory")}
                className="flex size-10 items-center justify-center rounded-full border border-stroke-neutral-weak bg-fill-neutral-weak text-icon-neutral-strong transition-[transform,background-color] hover:bg-fill-neutral-weaker focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong active:scale-[0.97] motion-reduce:transition-none"
              >
                <SquarePen className="size-5" strokeWidth={1.75} aria-hidden />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>Write a story</TooltipContent>
          </Tooltip>
          {railSections.map((links) => (
            <Fragment key={links[0].link}>
              <span aria-hidden className="h-1" />
              {links.map(({ title, link, Icon }) => {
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
                    <Icon className="size-5" strokeWidth={active ? 2 : 1.75} aria-hidden />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>{title}</TooltipContent>
              </Tooltip>
            );
              })}
            </Fragment>
          ))}
        </div>
      </nav>
    </TooltipProvider>
  );
}
