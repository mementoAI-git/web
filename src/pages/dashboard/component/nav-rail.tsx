import { Wordmark } from "@/components/wordmark";
import { Fragment, type ReactElement } from "react";
import { Link, useLocation } from "react-router-dom";
import { CircleArrowUp, Link2, MessageSquareText, PanelLeftOpen, SquarePen } from "lucide-react";
import { CircleArrowUpFilled, MessageSquareTextFilled, type NavIcon } from "./filled-icons";
import { isActiveLink, navigationSections, settingsLink, type NavigationLink } from "./navigation";
import { useNavIconMotion } from "./use-nav-icon-motion";
import { SidebarIcon } from "./sidebar-emoji";
import { usePhrase } from "@/i18n/phrases";
import { useEmojiSidebarIcons } from "@/hooks/use-sidebar-icons";
import type { SidebarAction } from "./dashboard-sidebar";
import { ProfileDropdown } from "./profile-dropdown";
import { useSubscription } from "@/contexts/subscription";
import { useModal } from "@/hooks/use-modal";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/utility";

const itemClass =
  "flex size-10 items-center justify-center rounded-xl text-icon-neutral-weak transition-colors hover:bg-fill-neutral-weak hover:text-icon-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong motion-reduce:transition-none";

const railItemClass = (active: boolean, emoji: boolean) =>
  cn(
    itemClass,
    "shrink-0 focus-visible:ring-inset",
    active && "text-[var(--nav-active)] hover:text-[var(--nav-active)]",
    // An emoji can't take the brand colour, so the page you are on gets a fill instead.
    active && emoji && "bg-fill-neutral-weak",
  );

function RailTooltip({ title, children }: { title: string; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={8} className="z-[120]">{usePhrase()(title)}</TooltipContent>
    </Tooltip>
  );
}

function RailLink({ title, link, Icon, ActiveIcon, active }: NavigationLink & { active: boolean }) {
  const { iconRef, notePress } = useNavIconMotion(title, active);
  const ShownIcon = active ? ActiveIcon : Icon;
  const emoji = useEmojiSidebarIcons();
  const label = usePhrase()(title);
  return (
    <RailTooltip title={title}>
      <Link
        to={link}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        onClick={notePress}
        className={railItemClass(active, emoji)}
      >
        <span ref={iconRef} className="flex">
          <SidebarIcon title={title} lineIcon={<ShownIcon className="size-5" strokeWidth={1.75} aria-hidden />} />
        </span>
      </Link>
    </RailTooltip>
  );
}

/** An item that opens something over the page. With `ActiveIcon` it opens a page of its own, marked while it shows. */
function RailAction({ title, Icon, ActiveIcon, active = false, onClick }: {
  title: string;
  Icon: NavIcon;
  ActiveIcon?: NavIcon;
  active?: boolean;
  onClick: () => void;
}) {
  const { iconRef, notePress, playNow } = useNavIconMotion(title, active);
  const ShownIcon = active && ActiveIcon ? ActiveIcon : Icon;
  const emoji = useEmojiSidebarIcons();
  const label = usePhrase()(title);
  return (
    <RailTooltip title={title}>
      <button
        type="button"
        aria-label={label}
        aria-current={active ? "page" : undefined}
        onClick={() => {
          if (ActiveIcon) notePress();
          else playNow();
          onClick();
        }}
        className={railItemClass(active, emoji)}
      >
        <span ref={iconRef} className="flex">
          <SidebarIcon title={title} lineIcon={<ShownIcon className="size-5" strokeWidth={1.75} aria-hidden />} />
        </span>
      </button>
    </RailTooltip>
  );
}

/**
 * The sidebar when collapsed, on computers and tablets: everything the full one has, in the
 * same order and groups, as icons with their names on hover.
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
  // Paid members manage their plan from Settings, as in the full sidebar.
  const { isProOrAbove } = useSubscription();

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
        <div className="hide-scrollbar flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto px-2">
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
          {navigationSections.map(({ links }) => (
            <Fragment key={links[0].link}>
              <span aria-hidden className="h-2 shrink-0" />
              {links.map((item) => (
                <RailLink key={item.link} {...item} active={!current && isActiveLink(pathname, item.link)} />
              ))}
            </Fragment>
          ))}
          {/* At the foot when there is room; on short windows it scrolls with the rest. */}
          <div role="group" aria-label="Account" className="mt-auto flex shrink-0 flex-col items-center gap-1 pt-2">
            <RailLink {...settingsLink} active={!current && isActiveLink(pathname, settingsLink.link)} />
            <RailAction title="Invite friends" Icon={Link2} onClick={() => open("invite-friends")} />
            <RailAction
              title="Feedback"
              Icon={MessageSquareText}
              ActiveIcon={MessageSquareTextFilled}
              active={current === "feedback"}
              onClick={() => open("create-feedback")}
            />
            {isProOrAbove ? null : (
              <RailAction
                title="Upgrade plan"
                Icon={CircleArrowUp}
                ActiveIcon={CircleArrowUpFilled}
                active={current === "plan"}
                onClick={() => open("pricing")}
              />
            )}
          </div>
        </div>
        <div className="shrink-0 pb-5 pt-2">
          <ProfileDropdown variant="avatar" side="right" contentClassName="z-[120]" />
        </div>
      </nav>
    </TooltipProvider>
  );
}
