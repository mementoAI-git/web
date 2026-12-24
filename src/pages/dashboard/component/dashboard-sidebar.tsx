import type { CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { isActiveLink, navigationSections, settingsLink } from "./navigation";
import { ProfileDropdown } from "./profile-dropdown";
import SideBarItem from "./sidebar-item";
import { usePhrase } from "@/i18n/phrases";
import { Wordmark } from "@/components/wordmark";
import { useModal } from "@/hooks/use-modal";
import { useSubscription } from "@/contexts/subscription";
import { Button } from "@/components/ui/button";
import { cn } from "@/utility";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { CircleArrowUp, Link2, MessageSquareText, PanelLeftClose, SquarePen } from "lucide-react";

import { CircleArrowUpFilled, MessageSquareTextFilled } from "./filled-icons";

/** Sidebar items that open a full-screen page over the current one. */
export type SidebarAction = "feedback" | "plan";

type DashboardSideBarProps = {
  onCollapse?: () => void;
  compact?: boolean;
  /** The top bar holds the collapse button on computers and tablets, so the sidebar leaves it out there. */
  toggleInHeader?: boolean;
  /** The full-screen page this sidebar sits beside, marked instead of the page beneath it. */
  current?: SidebarAction;
};

export function DashboardSideBar({
  onCollapse,
  compact = false,
  toggleInHeader = false,
  current,
}: DashboardSideBarProps) {
  const location = useLocation();
  const { open } = useModal();
  // Paid members manage their plan from Settings; no upsell for them.
  const { isProOrAbove } = useSubscription();

  const pathname = location.pathname;
  const phrase = usePhrase();

  return (
    <SidebarProvider
      className="navigation-sidebar-content h-full min-h-0"
      data-compact={compact}
      style={{ "--sidebar-width": "100%" } as CSSProperties}
    >
      <Sidebar
        collapsible="none"
        className="h-full bg-transparent"
      >
        <SidebarHeader className="flex-row items-center justify-between pb-3 pl-7 pr-4 pt-6 md:h-[73px] md:shrink-0 md:py-0">
          {compact ? <Link to="/overview" aria-label="Memento home" className="rounded-lg no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-stroke-neutral-strong"><Wordmark short className="text-text-neutral-weak" /></Link> : <Link to="/overview" aria-label="Memento home" className="rounded-lg no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-stroke-neutral-strong"><Wordmark className="text-text-neutral-weak" /></Link>}
          {!compact && <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Collapse sidebar"
            data-sidebar-toggle=""
            onClick={onCollapse}
            className={cn("navigation-button size-10 shrink-0 rounded-full bg-fill-neutral-weak p-0 [&_svg]:size-5", toggleInHeader && "md:hidden")}
          >
            <PanelLeftClose
              data-icon="inline-start"
              className="text-icon-neutral-weak"
              aria-hidden
            />
          </Button>}
        </SidebarHeader>

        <SidebarContent className="gap-2 md:gap-4">
          {/* On computers it starts level with the top of the page panel. */}
          <SidebarGroup className="px-4 pb-1 pt-3 md:pt-0">
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <Button
                    type="button"
                    variant="pebble-secondary"
                    // The phone menu closes when one of its items is pressed.
                    data-slot="sidebar-menu-button"
                    // On computers it lines up with the links and fills on hover; touch has no hover, so phones keep the fill.
                    className="navigation-button w-full gap-2.5 focus-visible:ring-inset md:h-10 md:justify-start md:bg-transparent md:px-3 md:text-sm md:hover:bg-fill-tab-active md:hover:text-text-tab-active"
                    onClick={() => open("create-memory")}
                  >
                    <span className="flex shrink-0 items-center justify-center md:size-6">
                      <SquarePen className="size-[18px]" strokeWidth={1.75} aria-hidden />
                    </span>
                    {/* Its own element, so the translation compiler sees plain text rather than text mixed with the icon. */}
                    <span>Write a story</span>
                  </Button>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          {navigationSections.map(({ label, links }) => (
            <SidebarGroup key={label ?? "everyday"} role="group" aria-label={label && phrase(label)} className="px-4 py-1">
              {label ? <SidebarGroupLabel aria-hidden className="h-8 px-3 font-inter text-xs font-medium text-text-neutral-weaker">{phrase(label)}</SidebarGroupLabel> : null}
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {links.map((navigation) => (
                    <SideBarItem
                      {...navigation}
                      active={!current && isActiveLink(pathname, navigation.link)}
                      key={navigation.link}
                    />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        {/* At the foot when there is room; on short windows it scrolls with the rest. */}
        <SidebarFooter className="mt-auto shrink-0 gap-0 p-0">
          <SidebarGroup role="group" aria-label="Account" className="px-4 pb-6 pt-2 md:pb-0">
            {/* On computers its place at the foot says enough. */}
            <SidebarGroupLabel aria-hidden className="h-8 px-3 font-inter text-xs font-medium text-text-neutral-weaker md:hidden">Account</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                <SideBarItem {...settingsLink} active={!current && isActiveLink(pathname, settingsLink.link)} />
                <SideBarItem
                  Icon={Link2}
                  title="Invite friends"
                  onClick={() => open("invite-friends")}
                />
                <SideBarItem
                  Icon={MessageSquareText}
                  ActiveIcon={MessageSquareTextFilled}
                  title="Feedback"
                  active={current === "feedback"}
                  onClick={() => {
                    open("create-feedback");
                  }}
                />
                {isProOrAbove ? null : (
                  <SideBarItem
                    Icon={CircleArrowUp}
                    ActiveIcon={CircleArrowUpFilled}
                    title="Upgrade plan"
                    active={current === "plan"}
                    onClick={() => {
                      open("pricing");
                    }}
                  />
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarFooter>
        </SidebarContent>
        {/* Always in reach at the bottom, however far the links scroll. Phones keep the account menu in the top bar. */}
        <div data-slot="sidebar-account" className="hidden shrink-0 px-4 pb-4 pt-2 md:block">
          {/* Raised so it also opens over full-screen pages such as My plan. */}
          <ProfileDropdown contentClassName="z-[120]" />
        </div>
      </Sidebar>
    </SidebarProvider>
  );
}
