import type { CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { isActiveLink } from "./navigation";
import ClassicSideBarItem from "./classic-sidebar-item";
import { ProfileDropdown } from "./profile-dropdown";
import type { SidebarAction } from "./dashboard-sidebar";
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
import globeIcon from "@/assets/icon/sidebar/globe.svg";
import cardFileBoxIcon from "@/assets/icon/sidebar/card-file-box.svg";
import gearIcon from "@/assets/icon/sidebar/gear.svg";
import linkIcon from "@/assets/icon/sidebar/link.svg";
import lightBulbIcon from "@/assets/icon/sidebar/light-bulb.svg";
import upArrowIcon from "@/assets/icon/sidebar/up-arrow.svg";

/** The original sidebar, with emoji icons, kept for the Classic layout. */
const classicLinks = [
  { icon: globeIcon, title: "Overview", link: "/overview" },
  { emoji: "💬", title: "Chat", link: "/chat" },
  { icon: cardFileBoxIcon, title: "My Stories", link: "/stories" },
  { emoji: "🧭", title: "Topics", link: "/explore" },
  { icon: lightBulbIcon, title: "Insights", link: "/insights" },
  { icon: gearIcon, title: "Settings", link: "/settings", deepenOnSky: true },
];

type ClassicSideBarProps = {
  onCollapse?: () => void;
  /** The full-screen page this sidebar sits beside, so the page beneath is not marked. */
  current?: SidebarAction;
};

export function ClassicSideBar({ onCollapse, current }: ClassicSideBarProps) {
  const { pathname } = useLocation();
  const { open } = useModal();
  // Paid members manage their plan from Settings; no upsell for them.
  const { isProOrAbove } = useSubscription();

  return (
    <SidebarProvider
      className="navigation-sidebar-content h-full min-h-0"
      style={{ "--sidebar-width": "100%" } as CSSProperties}
    >
      <Sidebar
        collapsible="none"
        className="dynamic-height border-r border-stroke-neutral-weak bg-transparent"
      >
        <SidebarHeader className="flex-row items-center justify-between pb-3 pl-7 pr-4 pt-6">
          <Link
            to="/overview"
            aria-label="Memento home"
            className="rounded-lg font-garamond text-[24px] font-normal capitalize leading-9 text-foreground no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-stroke-neutral-strong"
          >
            memento.
          </Link>
          <Button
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
          </Button>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup className="px-4 py-3">
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {classicLinks.map((navigation) => (
                  <ClassicSideBarItem
                    {...navigation}
                    active={!current && isActiveLink(pathname, navigation.link)}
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
                <ClassicSideBarItem
                  icon={linkIcon}
                  deepenOnSky
                  title="Invite friends"
                  onClick={() => open("invite-friends")}
                />
                <ClassicSideBarItem
                  emoji="📝"
                  title="Feedback"
                  active={current === "feedback"}
                  onClick={() => open("create-feedback")}
                />
                {isProOrAbove ? null : (
                  <ClassicSideBarItem
                    icon={upArrowIcon}
                    title="Upgrade plan"
                    tone="brand"
                    active={current === "plan"}
                    onClick={() => open("pricing")}
                  />
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <div className="px-4 pb-8">
            {/* Raised so it also opens over full-screen pages such as My plan. */}
            <ProfileDropdown subtitle="Host user" contentClassName="z-[120]" />
          </div>
        </SidebarFooter>
      </Sidebar>
    </SidebarProvider>
  );
}
