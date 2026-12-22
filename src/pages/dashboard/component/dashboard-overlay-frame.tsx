import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/utility";
import { DashboardSideBar, type SidebarAction } from "./dashboard-sidebar";
import { NavRail } from "./nav-rail";
import { ClassicSideBar } from "./classic-sidebar";
import { useLayoutMode } from "@/hooks/use-layout-mode";
import "@/components/swift/swift.css";
import { SidebarCollapseContext } from "./sidebar-collapse";

const OverlaySidebarContext = createContext<{
  expanded: boolean;
  toggle: () => void;
} | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useOverlaySidebar = () => useContext(OverlaySidebarContext);

/**
 * Gives full-screen pages the dashboard's layout: on computers and tablets the
 * sidebar and top bar around an inset page panel, on phones a side menu that
 * covers the page.
 */
export function DashboardOverlayFrame({
  header,
  current,
  children,
}: PropsWithChildren<{
  header: ReactNode;
  /** The sidebar item that opened this page, so it is marked instead of the page beneath. */
  current?: SidebarAction;
}>) {
  const isMobile = useIsMobile();
  const [menuOpen, setMenuOpen] = useState(false);
  const own = useState(false);
  const shared = useContext(SidebarCollapseContext);
  const collapsed = shared?.collapsed ?? own[0];
  const setCollapsed = shared?.setCollapsed ?? own[1];
  const expanded = isMobile ? menuOpen : !collapsed;
  const sidebarRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const toggled = useRef(false);
  const layout = useLayoutMode();
  const classic = layout === "classic";

  // Start on the page, or the dialog's focus trap lands on the first sidebar control.
  useEffect(() => {
    contentRef.current?.focus({ preventScroll: true });
  }, []);

  // On phones each state hides the control that was just used, so focus has to move.
  useEffect(() => {
    if (!toggled.current) return;
    toggled.current = false;
    const next =
      isMobile && expanded
        ? sidebarRef.current?.querySelector<HTMLElement>(
            '[aria-label="Collapse sidebar"]',
          )
        : contentRef.current?.querySelector<HTMLElement>("[data-sidebar-toggle]");
    next?.focus();
  }, [expanded, isMobile]);

  const toggle = () => {
    toggled.current = true;
    if (isMobile) setMenuOpen(!menuOpen);
    else setCollapsed(!collapsed);
  };

  // Swift has no sidebar, so a full-screen page is just its bar over the page.
  if (layout === "swift") {
    return (
      <OverlaySidebarContext.Provider value={null}>
        <div className="swift-shell flex min-h-0 w-full flex-1 flex-col">
          <div ref={contentRef} tabIndex={-1} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden outline-none">
            {header}
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
          </div>
        </div>
      </OverlaySidebarContext.Provider>
    );
  }

  return (
    <OverlaySidebarContext.Provider value={{ expanded, toggle }}>
      <div className={cn(!classic && "dashboard-shell", "flex min-h-0 w-full flex-1")}>
        {collapsed && !classic ? <NavRail className="hidden md:flex" current={current} /> : null}
        <div
          ref={sidebarRef}
          inert={!expanded}
          data-open={expanded}
          className={cn(
            menuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
            "fixed inset-y-0 left-0 z-50 md:relative md:z-auto",
            "navigation-sidebar overlay-sidebar w-full shrink-0 md:w-[252px]",
            collapsed && "md:!w-0 md:!min-w-0 md:overflow-hidden md:opacity-0",
          )}
          onClick={(event) => {
            const target = event.target as HTMLElement;
            if (target.closest('[data-slot="sidebar-menu-button"]'))
              setMenuOpen(false);
          }}
        >
          {classic ? (
            <ClassicSideBar current={current} onCollapse={toggle} />
          ) : (
            <DashboardSideBar toggleInHeader current={current} onCollapse={toggle} />
          )}
        </div>
        <div
          ref={contentRef}
          tabIndex={-1}
          className="flex min-w-0 flex-1 flex-col overflow-hidden outline-none"
        >
          {header}
          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col overflow-hidden",
              !classic && "dashboard-panel md:mb-4 md:mr-4 md:rounded-3xl md:border md:border-stroke-neutral-weaker",
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </OverlaySidebarContext.Provider>
  );
}
