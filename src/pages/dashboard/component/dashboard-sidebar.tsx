import type { CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { isActiveLink, navigationSections, settingsLink } from "./navigation";
import { ProfileDropdown } from "./profile-dropdown";
import SideBarItem from "./sidebar-item";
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
          {compact ? <Link to="/overview" aria-label="Memento home" className="rounded-lg font-garamond text-3xl text-text-neutral-weak focus-visible:outline focus-visible:outline-2 focus-visible:outline-stroke-neutral-strong">M.</Link> : <Link to="/overview" aria-label="Memento home" className="rounded-lg no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-stroke-neutral-strong"><Wordmark className="text-[24px] leading-9 text-text-neutral-weak sm:text-[26px]" /></Link>}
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
          <SidebarGroup className="px-4 pb-1 pt-3">
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <Button
                    type="button"
                    variant="pebble-secondary"
                    // The phone menu closes when one of its items is pressed.
                    data-slot="sidebar-menu-button"
                    className="navigation-button w-full gap-2.5"
                    onClick={() => open("create-memory")}
                  >
                    <SquarePen className="size-[18px]" strokeWidth={1.75} aria-hidden />
                    Write a story
                  </Button>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          {navigationSections.map(({ label, links }) => (
            <SidebarGroup key={label ?? "everyday"} role="group" aria-label={label} className="px-4 py-1">
              {label ? <SidebarGroupLabel aria-hidden className="h-8 px-3 font-inter text-xs font-medium text-text-neutral-weaker">{label}</SidebarGroupLabel> : null}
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
