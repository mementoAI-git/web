import type { CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { isActiveLink, navigationSections, settingsLink } from "./navigation";
import SideBarItem from "./sidebar-item";
import Logo from "@/components/logo";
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
  SidebarProvider,
} from "@/components/ui/sidebar";
import { CircleArrowUp, Link2, MessageSquareText, PanelLeftClose, SquarePen } from "lucide-react";

type DashboardSideBarProps = {
  onCollapse?: () => void;
  compact?: boolean;
  /** The dashboard's top bar already shows the logo on computers, so the sidebar leaves it out there. */
  logoInHeader?: boolean;
};

export function DashboardSideBar({
  onCollapse,
  compact = false,
  logoInHeader = false,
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
        className="h-full border-stroke-neutral-weak bg-transparent md:border-r"
      >
        <SidebarHeader className={cn("flex-row items-center justify-between pb-3 pl-7 pr-4 pt-6", logoInHeader && "md:pb-0 md:pl-4 md:pt-2")}>
          {compact ? <Link to="/overview" aria-label="Memento home" className="rounded-lg font-garamond text-3xl text-text-neutral-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-stroke-neutral-strong">M.</Link> : <Logo className={cn("text-[24px] font-normal leading-9 text-foreground", logoInHeader && "md:hidden")} />}
          {!compact && <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Collapse sidebar"
            data-sidebar-toggle=""
            onClick={onCollapse}
            className="navigation-button size-10 shrink-0 rounded-full bg-fill-neutral-weak p-0 [&_svg]:size-5"
          >
            <PanelLeftClose
              data-icon="inline-start"
              className="text-icon-neutral-weak"
              aria-hidden
            />
          </Button>}
        </SidebarHeader>

        <SidebarContent className="gap-2">
          <SidebarGroup className="px-4 pb-1 pt-3">
            <SidebarGroupContent>
              <SidebarMenu>
                <SideBarItem Icon={SquarePen} title="Write a story" tone="action" onClick={() => open("create-memory")} />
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
                      active={isActiveLink(pathname, navigation.link)}
                      key={navigation.link}
                    />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        {/* At the foot when there is room; on short windows it scrolls with the rest. */}
        <SidebarFooter className="mt-auto shrink-0 gap-0 p-0">
          <SidebarGroup role="group" aria-label="Account" className="px-4 pb-6 pt-2">
            <SidebarGroupLabel aria-hidden className="h-8 px-3 font-inter text-xs font-medium text-text-neutral-weaker">Account</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                <SideBarItem {...settingsLink} active={isActiveLink(pathname, settingsLink.link)} />
                <SideBarItem
                  Icon={Link2}
                  title="Invite friends"
                  onClick={() => open("invite-friends")}
                />
                <SideBarItem
                  Icon={MessageSquareText}
                  title="Feedback"
                  onClick={() => {
                    open("create-feedback");
                  }}
                />
                {isProOrAbove ? null : (
                  <SideBarItem
                    Icon={CircleArrowUp}
                    title="Upgrade plan"
                    tone="brand"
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
      </Sidebar>
    </SidebarProvider>
  );
}
