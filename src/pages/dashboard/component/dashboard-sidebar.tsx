import type { CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { topNavigations, bottomNavigations } from "./navigation";
import SideBarItem from "./sidebar-item";
import { ProfileDropdown } from "./profile-dropdown";
import Logo from "@/components/logo";
import { useModal } from "@/hooks/use-modal";
import { useSubscription } from "@/contexts/subscription";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarProvider,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { PanelLeftClose } from "lucide-react";
import linkIcon from "@/assets/icon/sidebar/link.svg";
import lightBulbIcon from "@/assets/icon/sidebar/light-bulb.svg";
import upArrowIcon from "@/assets/icon/sidebar/up-arrow.svg";
type DashboardSideBarProps = {
  onCollapse?: () => void;
  compact?: boolean;
  /** Lifts the profile menu when the sidebar sits above an overlay. */
  profileMenuClassName?: string;
};

export function DashboardSideBar({
  onCollapse,
  compact = false,
  profileMenuClassName,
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
        className="dynamic-height border-r border-stroke-neutral-weak bg-transparent"
      >
        <SidebarHeader className="flex-row items-center justify-between pb-3 pl-7 pr-4 pt-6">
          {compact ? <Link to="/overview" aria-label="Memento home" className="rounded-lg font-garamond text-3xl text-text-neutral-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-stroke-neutral-strong">M.</Link> : <Logo className="text-[24px] font-normal leading-9 text-foreground" />}
          {!compact && <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Collapse sidebar"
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

        <SidebarContent>
          <SidebarGroup className="px-4 py-3">
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {topNavigations.map((navigation) => (
                  <SideBarItem
                    {...navigation}
                    active={
                      pathname.startsWith("/chat/reply/") ? navigation.link === "/explore" : navigation.link === pathname ||
                      pathname.startsWith(`${navigation.link}/`) ||
                      (navigation.link === "/overview" && pathname === "/")
                    }
                    key={navigation.link}
                  />
                ))}
                <SideBarItem
                  icon={lightBulbIcon}
                  title="Insights"
                  link="/insights"
                  active={pathname === "/insights"}
                />
                {bottomNavigations.map((navigation) => (
                  <SideBarItem
                    {...navigation}
                    active={
                      pathname === navigation.link ||
                      pathname.startsWith(`${navigation.link}/`)
                    }
                    key={navigation.link}
                  />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="gap-0 p-0">
          <SidebarSeparator className="mx-0" />
          <SidebarGroup className="px-4 pb-2 pt-8">
            <SidebarGroupContent>
              <SidebarMenu>
                <SideBarItem
                  icon={linkIcon}
                  deepenOnSky
                  title="Invite friends"
                  onClick={() => open("invite-friends")}
                />
                <SideBarItem
                  emoji="📝"
                  title="Feedback"
                  onClick={() => {
                    open("create-feedback");
                  }}
                />
                {isProOrAbove ? null : (
                  <SideBarItem
                    icon={upArrowIcon}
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
          <div className={compact ? "hidden" : "px-4 pb-8"}>
            {/* Under the name: the member's plan ("Free" or "Pro"). */}
            <ProfileDropdown contentClassName={profileMenuClassName} />
          </div>
        </SidebarFooter>
      </Sidebar>
    </SidebarProvider>
  );
}
