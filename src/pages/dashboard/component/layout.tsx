import { VoiceSessionProvider } from "@/contexts/voice-session";
import { AiConsentDialogHost } from "@/features/chat/ai-consent-dialog";
import { DigitalMindAccountSync } from "@/features/chat/digital-mind-account-sync";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/utility";
import { Outlet, useLocation, useMatch, useNavigate } from "react-router-dom";
import AuthCheck from "@/components/layouts/auth-check";
import OnboardingGuard from "@/components/layouts/onboarding-guard";
import { WebsiteReflectionSync } from "@/features/website-reflection/sync-component";
import { OnboardingNudgeBanner } from "@/features/onboarding-groot";
import { SecurityNudgeBanner } from "@/components/security-nudge-banner";
import { TrialBanner } from "@/components/trial-banner";
import { useIsMobile } from "@/hooks/use-mobile";
import "@/components/motion/navigation-motion.css";
import { useModal } from "@/hooks/use-modal";
import { useChatSidebar } from "@/contexts/chat-sidebar";
import { useStoryMobileViewport } from "@/components/modal/memory/story-reader-utils";
import { useMdViewport } from "@/hooks/use-md-viewport";
import { ChatSwitcher } from "@/pages/dashboard/chat/chat-switcher";
import { isChatWorkspace } from "./chat-workspace";
import { isSkyCardPage } from "./sky-card-page";
import { DashboardHeader } from "./dashboard-header";
import { DashboardSideBar } from "./dashboard-sidebar";
import { ClassicSideBar } from "./classic-sidebar";
import { useLayoutMode } from "@/hooks/use-layout-mode";
import { SwiftShell } from "@/components/swift/swift-shell";
import { NavRail } from "./nav-rail";
import { SidebarCollapseContext } from "./sidebar-collapse";
import { DashboardChatSidebar } from "./dashboard-chat-sidebar";
import Modal from "@/components/modal";
import { ConversationChromeProvider } from "@/contexts/conversation-chrome";
import { DASHBOARD_RIGHT_COLUMN_ID } from "@/components/memory/chat-settings-inline";

/** Swift names the page in its top bar where the page has no visible title of its own. */
function swiftPageTitle(pathname: string) {
  // Stories keeps its own main heading for screen readers, so the bar's title is plain text there.
  if (pathname === "/stories") return { text: "Stories", heading: false };
  if (pathname === "/explore") return { text: "Topics", heading: true };
  // A category and a topic reply keep their own headings; the bar names the section they sit in.
  if (pathname.startsWith("/explore/categories/") || pathname.startsWith("/chat/reply/")) return { text: "Topics", heading: false };
  // A daily reflection reply keeps the question as its heading; the bar names where it came from.
  if (pathname.startsWith("/chat/reflection/")) return { text: "Reflection", heading: false };
  if (pathname === "/insights") return { text: "Insights", heading: true };
  if (pathname === "/settings") return { text: "Settings", heading: true };
  // A settings section keeps its own heading and back button; the bar names where it sits.
  if (pathname.startsWith("/settings/")) return { text: "Settings", heading: false };
  return undefined;
}

export default function DashboardLayout() {
  const isMobile = useIsMobile();
  const shellRef = useRef<HTMLDivElement>(null);
  const restoreSidebarFocus = useRef(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mainSidebarCollapsed, setMainSidebarCollapsed] = useState(false);
  const sidebarCollapse = useMemo(
    () => ({ collapsed: mainSidebarCollapsed, setCollapsed: setMainSidebarCollapsed }),
    [mainSidebarCollapsed],
  );
  const { chatOpen, setChatOpen } = useChatSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  /** Chat handles its own scroll column; outer overflow-y-auto breaks sticky composer on small viewports. */
  const isChatRoute = location.pathname.startsWith("/chat");
  const mdUp = useMdViewport();
  /** Phones have no panel, so there the top bar carries the avatar and name. */
  const chatHeadInPanel = mdUp && isChatWorkspace(location.pathname);
  // Swift's own chat has its own head (title, settings, streak and profile); a connection's keeps the switcher.
  const swiftOwnChat = isChatWorkspace(location.pathname) && !new URLSearchParams(location.search).get("person");
  const isPeopleRoute = location.pathname === "/people" || location.pathname.startsWith("/people/");
  const isSettingsRoute = location.pathname === "/settings" || location.pathname.startsWith("/settings/");
  /** These pages scroll their own content column. */
  const isInsightsRoute = location.pathname === "/insights";
  /** Phones and tablets read a story full screen, with its own back button. */
  const isStoryViewport = useStoryMobileViewport();
  const storyRoute = useMatch({ path: "/stories/:id", end: true });
  const isMobileStoryRoute = isStoryViewport && Boolean(storyRoute);
  const { open } = useModal();
  const isVoiceChatRoute = Boolean(
    useMatch({ path: "/chat/:id/voice", end: true }),
  );
  const headerShown = !isVoiceChatRoute && !isMobileStoryRoute;
  /** Classic keeps the original frame: the emoji sidebar beside an open page, no inset panel or rail. */
  const layout = useLayoutMode();
  const classic = layout === "classic";
  /** Swift has no sidebar or top bar: the streak and profile sit top right and a dock sits at the foot. */
  const swift = layout === "swift";
  const rightColumn = (
    // Filled by panels such as Chat settings.
    <div id={DASHBOARD_RIGHT_COLUMN_ID} className="hidden min-h-0 shrink-0 md:flex" />
  );

  useEffect(() => {
    const { openModal: modalName, openModalProps } = (location.state ?? {}) as {
      openModal?: string;
      openModalProps?: unknown;
    };
    if (modalName) {
      open(modalName, openModalProps);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, open, navigate]);

  useEffect(() => () => setChatOpen(false), [setChatOpen]);

  // The mobile menu sits over the page, so going anywhere has to reveal it.
  useEffect(() => setSidebarOpen(false), [location.pathname]);

  useLayoutEffect(() => {
    if (!restoreSidebarFocus.current) return;
    restoreSidebarFocus.current = false;
    const toggles = shellRef.current?.querySelectorAll<HTMLButtonElement>("[data-sidebar-toggle]");
    const visibleToggle = Array.from(toggles ?? []).find(
      (button) => getComputedStyle(button).display !== "none" && !button.closest("[inert]"),
    );
    visibleToggle?.focus();
  }, [sidebarOpen, mainSidebarCollapsed]);

  const handleMainSidebarToggle = () => {
    // The control just used goes away, so focus moves to the one that replaces it.
    restoreSidebarFocus.current = true;
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(min-width: 768px)").matches
    ) {
      setMainSidebarCollapsed((c) => !c);
    } else {
      setSidebarOpen((o) => !o);
    }
  };

  return (
    <AuthCheck>
      <WebsiteReflectionSync />
      <OnboardingGuard>
        <SidebarCollapseContext.Provider value={sidebarCollapse}>
        <VoiceSessionProvider>
        {swift ? (
        <div ref={shellRef} data-sky-card-page="" className="bg-background w-full h-full flex flex-col overflow-hidden hide-scrollbar dynamic-height pt-[env(safe-area-inset-top)]">
          <Modal />
          <AiConsentDialogHost />
          <DigitalMindAccountSync />
          <ConversationChromeProvider>
            <SwiftShell
              // Home sets the streak and profile beside its greeting.
              hideTopBar={!headerShown || location.pathname === "/overview" || location.pathname === "/" || swiftOwnChat}
              pageScrollsItself={isChatRoute || isPeopleRoute || isSettingsRoute || isInsightsRoute}
              // Settings is a place to change things, not to go from; it has no dock.
              hideDock={isSettingsRoute}
              fillsFrame={location.pathname === "/overview" || location.pathname === "/"}
              chatDock={isChatWorkspace(location.pathname)}
              // Chat and replies keep the dock small while you write; it grows back under the pointer.
              dockRests={location.pathname.startsWith("/chat")}
              topBarTitle={swiftPageTitle(location.pathname)}
              banners={
                !isSettingsRoute && !isMobileStoryRoute ? (
                  <div className="relative z-[46] shrink-0 [&>*:not(:first-child)]:hidden">
                    <OnboardingNudgeBanner />
                    <TrialBanner />
                    <SecurityNudgeBanner />
                  </div>
                ) : null
              }
              aside={
                <>
                  <aside
                    className={cn(
                      "flex w-full flex-shrink-0 flex-col overflow-hidden rounded-[20px] md:mx-2 md:mb-[var(--swift-dock-clearance)] md:w-[300px] md:max-w-[315px] lg:w-[315px] bg-v3-fill-weak",
                      !chatOpen && "hidden",
                    )}
                  >
                    <DashboardChatSidebar onClose={() => setChatOpen(false)} />
                  </aside>
                  {rightColumn}
                </>
              }
            >
              <div
                data-chat-head={isChatWorkspace(location.pathname) && !swiftOwnChat ? "" : undefined}
                className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col"
              >
                {isChatWorkspace(location.pathname) && !swiftOwnChat ? (
                  // Whose Memento this is, centred over the messages, which fade out beneath it.
                  <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center px-4 [&>*]:pointer-events-auto">
                    <ChatSwitcher />
                  </div>
                ) : null}
                <Outlet />
              </div>
            </SwiftShell>
          </ConversationChromeProvider>
        </div>
        ) : (
        <div ref={shellRef} data-sky-card-page={isSkyCardPage(location.pathname) ? "" : undefined} className={cn(!classic && "dashboard-shell", "bg-background w-full h-full flex flex-col overflow-hidden hide-scrollbar dynamic-height pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]")}>
          <Modal />
          <AiConsentDialogHost />
          <DigitalMindAccountSync />
          {!isSettingsRoute && !isMobileStoryRoute ? (
            // App-wide strips sit above the whole page, sidebar included, in both layouts.
            // One at a time, in priority order: the first that renders shows;
            // the next appears once it is dismissed or done.
            <div className="shrink-0 [&>*:not(:first-child)]:hidden">
              <OnboardingNudgeBanner />
              <TrialBanner />
              <SecurityNudgeBanner />
            </div>
          ) : null}
          <ConversationChromeProvider>
          {/* On computers and tablets the sidebar runs the full height beside the top bar, and the
              page sits in an inset panel under that bar. Only the panel scrolls. */}
          <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden md:flex-row">
          <div
            data-open={sidebarOpen}
            className="navigation-sidebar-scrim fixed inset-0 bg-overlay-backdrop z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
          {/* On computers and tablets the sidebar collapses to a slim rail; on phones it is a side menu. */}
          {mainSidebarCollapsed && !classic ? <NavRail className="hidden md:flex" onExpand={headerShown ? undefined : handleMainSidebarToggle} /> : null}
          <div
              inert={isMobile ? !sidebarOpen : mainSidebarCollapsed}
              data-open={sidebarOpen}
              onClick={(event) => {
                // Items that open a modal stay on this route, so they close it here.
                if ((event.target as HTMLElement).closest('[data-slot="sidebar-menu-button"]'))
                  setSidebarOpen(false);
              }}
              className={cn(
                sidebarOpen
                  ? "translate-x-0"
                  : "-translate-x-full md:translate-x-0",
                "fixed inset-y-0 left-0 z-50 md:relative md:inset-auto md:z-[46]",
                "navigation-sidebar",
                "w-[80%] shrink-0 overflow-hidden rounded-r-[12px] md:rounded-none",
                "md:w-[252px]",
                mainSidebarCollapsed &&
                  "md:!w-0 md:!min-w-0 md:overflow-hidden md:opacity-0",
              )}
            >
              {classic ? (
                <ClassicSideBar onCollapse={handleMainSidebarToggle} />
              ) : (
                <DashboardSideBar compact={false} toggleInHeader={headerShown} onCollapse={handleMainSidebarToggle} />
              )}
            </div>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {headerShown ? (
            <DashboardHeader
              onMenuClick={() => setSidebarOpen(true)}
              mobileSidebarOpen={sidebarOpen}
              mainSidebarCollapsed={mainSidebarCollapsed}
              onMainSidebarToggle={handleMainSidebarToggle}
            />
          ) : null}
          <main
            className={cn(
              "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
              !classic && "dashboard-panel md:mb-4 md:mr-4 md:rounded-3xl md:border md:border-stroke-neutral-weaker",
              !classic && !headerShown && "md:mt-4",
            )}
          >
                <div
                  className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row"
                >
                  <div
                    data-chat-head={chatHeadInPanel ? "" : undefined}
                    className="relative flex min-w-0 flex-1 flex-col overflow-hidden"
                  >
                    {chatHeadInPanel ? (
                      // Whose Memento this is, centred over the messages, which fade out beneath it.
                      <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-4 [&>*]:pointer-events-auto">
                        <ChatSwitcher />
                      </div>
                    ) : null}
                    <div
                      className={cn(
                        "hide-scrollbar h-full min-h-0 w-full flex-1",
                        isChatRoute || isPeopleRoute || isSettingsRoute || isInsightsRoute ? "overflow-hidden" : "overflow-y-auto",
                      )}
                    >
                      <Outlet />
                    </div>
                  </div>
                  <aside
                    className={cn(
                      "flex w-full flex-shrink-0 flex-col overflow-hidden rounded-[16px] md:mx-2 md:my-2 md:w-[300px] md:max-w-[315px] lg:w-[315px] bg-v3-fill-weak",
                      !chatOpen && "hidden",
                    )}
                  >
                    <DashboardChatSidebar onClose={() => setChatOpen(false)} />
                  </aside>
                  {/* The panel's right-hand column. Classic runs it the full height of the window instead. */}
                  {classic ? null : rightColumn}
                </div>
          </main>
          </div>
          {classic ? rightColumn : null}
          </div>
          </ConversationChromeProvider>
        </div>
        )}
      </VoiceSessionProvider>
      </SidebarCollapseContext.Provider>
      </OnboardingGuard>
    </AuthCheck>
  );
}
