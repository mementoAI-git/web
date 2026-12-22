import { dashboardInset } from "./dashboard-inset";
import { ChatSwitcher } from "../chat/chat-switcher";
import "@/components/motion/icon-swap.css";
import { OverviewDesignIcon } from "@/components/overview-design-icon";
import { QuickTools } from "@/components/quick-tools";
import zapIcon from "@/assets/icon/zap.svg";
import {
  ChevronLeft,
  ChevronRight,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  SlidersHorizontal,
  X,
} from "lucide-react";
import dayjs from "dayjs";
import { useEffect, useRef, type ReactNode } from "react";
import { useModal } from "@/hooks/use-modal";
import { useStore } from "@/hooks/use-store";
import StreakTracker from "@/components/streak-tracker";
import { Link, useLocation, useMatch } from "react-router-dom";
import { ProfileDropdown } from "./profile-dropdown";
import { cn } from "@/utility";
import { useMdViewport } from "@/hooks/use-md-viewport";
import { isChatWorkspace } from "./chat-workspace";
import { SearchIcon as IconSearch } from "@/components/icons";
import { useConversationChrome } from "@/contexts/conversation-chrome";
import { Button } from "@/components/ui/button";
import { useOverlaySidebar } from "./dashboard-overlay-frame";
import { usePageTitle } from "./page-title";
import { useIsClassicLayout, useIsSwiftLayout } from "@/hooks/use-layout-mode";

const defaultHeaderTitle: Record<string, string> = {
  memories: "my memories",
  stories: "my stories",
  chat: "Chat",
  explore: "topics",
  overview: "overview",
  insights: "insights",
  settings: "settings",
  people: "people",
  capsule: "time capsules",
  "time-capsule": "time capsules",
  "": "overview",
};

const truncateText = (text: string, maxLength = 32): string => {
  if (!text) return "";
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength)}...`;
};

interface DashboardHeaderProps {
  /** Full-screen overlays reuse the dashboard navigation controls. */
  overlay?: {
    title: ReactNode;
    searchLabel: string;
    closeLabel: string;
    searchExpanded?: boolean;
    /** Adds the streak to the overlay's controls. */
    showAccountControls?: boolean;
    onSearch: () => void;
    onClose: () => void;
  };
  onMenuClick?: () => void;
  /** Mobile drawer open (main left nav) */
  mobileSidebarOpen?: boolean;
  /** Desktop: main left nav width collapsed */
  mainSidebarCollapsed?: boolean;
  /** Toggle main left nav (drawer on mobile, rail on md+) */
  onMainSidebarToggle?: () => void;
}

const convIconBtn =
  "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

const overviewActionClass =
  "size-10 shrink-0 rounded-full bg-fill-neutral-weak p-0 md:bg-transparent md:hover:bg-fill-neutral-weak [&_svg]:size-5";

function OverviewStreakButton() {
  const { user } = useStore();
  return (
    <StreakTracker>
      <button
        type="button"
        aria-label={`Streak: ${user?.streak || 0} days`}
        className={cn(
          overviewActionClass,
          "relative flex cursor-pointer items-center justify-center transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong",
        )}
      >
        <OverviewDesignIcon name="streak" alt="Streak" />
        <span
          aria-hidden
          className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-bg-neutral px-1 font-geist text-[10px] font-semibold leading-none text-text-neutral-strong ring-1 ring-stroke-neutral-weak md:right-0 md:top-0 md:bg-transparent md:px-0 md:ring-0"
        >
          {user?.streak || 0}
        </span>
      </button>
    </StreakTracker>
  );
}

/** Matches the dashboard's own sidebar control. */
function OverlaySidebarToggle() {
  const sidebar = useOverlaySidebar();
  // Swift's full-screen pages have no sidebar to bring back.
  if (useIsSwiftLayout()) return null;
  return <OverlaySidebarToggleButton sidebar={sidebar} />;
}

function OverlaySidebarToggleButton({ sidebar }: { sidebar: ReturnType<typeof useOverlaySidebar> }) {
  const mdUp = useMdViewport();
  const expanded = sidebar?.expanded ?? false;
  // Classic's sidebar carries its own collapse button, so this one only brings it back.
  const classic = useIsClassicLayout();
  const Icon = !mdUp ? Menu : expanded ? PanelLeftClose : PanelLeftOpen;
  return (
    <button
      type="button"
      data-sidebar-toggle=""
      onClick={sidebar?.toggle}
      aria-expanded={expanded}
      aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
      className={cn(
        convIconBtn,
        !mdUp && "sidebar-reopen-button",
        "md:-ml-2 md:bg-transparent md:hover:bg-fill-neutral-weak",
        classic && expanded && "md:hidden",
      )}
    >
      <Icon className="size-5" strokeWidth={1.75} aria-hidden />
    </button>
  );
}

export function DashboardHeader(props: DashboardHeaderProps) {
  const overlay = props.overlay;
  useEffect(() => {
    if (!overlay) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k")
        return;
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea") || target?.isContentEditable)
        return;
      event.preventDefault();
      event.stopPropagation();
      overlay.onSearch();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [overlay]);

  if (!overlay) return <DashboardPageHeader {...props} />;
  return (
    <header
      data-slot="dashboard-overlay-header"
      className="navigation-header grid shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-4 py-2.5 sm:flex sm:justify-between sm:px-8 sm:py-6 md:h-[73px] md:pl-6 md:pr-8 md:py-0"
    >
      <div className="contents sm:flex sm:min-w-0 sm:items-center sm:gap-4 md:gap-3">
        <OverlaySidebarToggle />
        <div className="min-w-0">{overlay.title}</div>
      </div>
      <div className="flex items-center justify-end gap-2 sm:gap-3 md:gap-1">
        <Button
          variant="ghost"
          size="icon-lg"
          className={overviewActionClass}
          aria-label={overlay.searchLabel}
          aria-expanded={overlay.searchExpanded}
          onClick={overlay.onSearch}
        >
          <IconSearch aria-hidden />
        </Button>
        <QuickTools
          overview
          icon={<OverviewDesignIcon name="tools" />}
          className={overviewActionClass}
          contentClassName="z-[120]"
        />
        {overlay.showAccountControls ? <OverviewStreakButton /> : null}
        <Button
          variant="ghost"
          size="icon-lg"
          className={overviewActionClass}
          aria-label={overlay.closeLabel}
          onClick={overlay.onClose}
        >
          <X aria-hidden />
        </Button>
      </div>
    </header>
  );
}

function DashboardPageHeader({
  onMenuClick,
  mobileSidebarOpen = false,
  mainSidebarCollapsed = false,
  onMainSidebarToggle,
}: DashboardHeaderProps) {
  const location = useLocation();
  const mdUp = useMdViewport();
  const chatConversationMatch = useMatch({ path: "/chat/:id", end: true });
  const chatVoiceMatch = useMatch({ path: "/chat/:id/voice", end: true });
  const topicConversationMatch = useMatch({
    path: "/chat/reply/:id",
    end: true,
  });
  const { chrome } = useConversationChrome();

  const path =
    location.pathname === "/chat/people"
      ? "chat"
      : location.pathname.replace("/", "");
  const pathForTitle = path.startsWith("settings")
    ? "settings"
    : path.startsWith("capsule") || path.startsWith("time-capsule")
      ? "capsule"
      : path;
  const { user, headerTitle } = useStore();
  const { open } = useModal();
  const barRef = useRef<HTMLDivElement>(null);
  const pageTitle = usePageTitle(location.pathname, barRef);
  const sectionTitle =
    defaultHeaderTitle[pathForTitle] ||
    headerTitle ||
    defaultHeaderTitle[pathForTitle.split("/")[0]];
  // A page that names itself keeps the bar quiet until its heading scrolls away.
  const navTitleShown = !pageTitle.kind || pageTitle.past;
  const navTrail =
    pageTitle.kind === "detail" && pageTitle.past && pageTitle.text
      ? pageTitle.text
      : null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.metaKey && !e.ctrlKey) return;
      if (e.key !== "k" && e.key !== "K") return;
      const el = e.target as HTMLElement | null;
      if (!el) return;
      const tag = el.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable) {
        return;
      }
      e.preventDefault();
      open("search-memory");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const showConversationNav = Boolean(
    (chatConversationMatch || chatVoiceMatch || topicConversationMatch) &&
      chrome,
  );

  const host = showConversationNav ? chrome?.hostChat : undefined;
  const conversationTitle =
    host?.title ?? headerTitle ?? chrome?.memory?.title ?? "New conversation";
  const createdLine =
    chrome?.memory?.created_at &&
    dayjs(chrome.memory.created_at).format("MMM DD, YYYY");
  const metaLine = host?.subtitle ?? createdLine;

  const showChatWorkspace = isChatWorkspace(location.pathname);
  const usesOverviewNav =
    showChatWorkspace ||
    showConversationNav ||
    !pathForTitle.startsWith("chat") ||
    pathForTitle.startsWith("chat/reply/");
  const railExpanded = mdUp ? !mainSidebarCollapsed : mobileSidebarOpen;
  // Classic's sidebar carries its own collapse button, so this one only brings it back.
  const classic = useIsClassicLayout();
  const toggleMainSidebar = onMainSidebarToggle ?? onMenuClick;

  return (
    <div
      ref={barRef}
      className={cn(
        "navigation-header dashboard-header-surface relative z-[45] w-full h-[60px] flex items-center",
        dashboardInset(location.pathname),
        showChatWorkspace
          ? // The avatar lines up with the buttons; its name hangs just below. A shorter fade leaves room for the chat.
            "dashboard-header-surface--short h-[76px] items-start pt-3 sm:h-[84px] sm:pt-5"
          : usesOverviewNav
            ? "sm:h-[76px] sm:items-start sm:pb-4 sm:pt-6"
            : "border-b border-border",
        // Beside the sidebar and above the page panel, one height on every page.
        "md:h-[73px] md:items-center md:border-b-0 md:pl-6 md:pr-8 md:py-0",
      )}
    >
      <div className="dashboard-header-blur" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <header
        className={cn(
          "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 lg:gap-x-4",
        )}
      >
        <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            data-sidebar-toggle=""
            onClick={toggleMainSidebar}
            className={cn(
              convIconBtn,
              !railExpanded && !mdUp && "sidebar-reopen-button",
              "md:-ml-2 md:bg-transparent md:hover:bg-fill-neutral-weak",
              classic && !mainSidebarCollapsed && "md:hidden",
            )}
            aria-expanded={railExpanded}
            aria-label={
              showConversationNav && !mdUp
                ? "Open sidebar"
                : railExpanded
                  ? "Collapse sidebar"
                  : "Expand sidebar"
            }
          >
            <span
              className="t-icon-swap"
              data-state={railExpanded ? "b" : "a"}
              aria-hidden
            >
              <span className="t-icon" data-icon="a">
                {mdUp ? <PanelLeftOpen className="size-5" strokeWidth={1.75} /> : <Menu className="size-5" strokeWidth={1.75} />}
              </span>
              <span className="t-icon" data-icon="b">
                {mdUp ? <PanelLeftClose className="size-5" strokeWidth={1.75} /> : <PanelLeft className="size-5" strokeWidth={1.75} />}
              </span>
            </span>
          </button>
          {chatVoiceMatch?.params?.id ? (
            <Link
              to={`/chat/${chatVoiceMatch.params.id}`}
              replace
              className={cn(convIconBtn, "no-underline")}
              aria-label="Back to chat"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </Link>
          ) : null}
          {showChatWorkspace ? (
            // Centred over the chat, as in the app. Computers and tablets show it inside the page panel; see DashboardLayout.
            mdUp ? null : (
              <div className="absolute left-1/2 top-3 z-10 -translate-x-1/2 sm:top-5">
                <ChatSwitcher />
              </div>
            )
          ) : showConversationNav ? (
            <div className="flex min-w-0 items-center gap-1">
              <h1
                className="min-w-0 truncate font-inter text-base font-semibold text-foreground"
                title={conversationTitle}
              >
                Chat
              </h1>
              {metaLine ? (
                <>
                  <span
                    aria-hidden
                    className="hidden size-[5px] shrink-0 rounded-full bg-text-neutral-weaker lg:block"
                  />
                  <span
                    className="hidden min-w-0 truncate font-geist text-sm text-text-neutral-weaker lg:inline"
                    aria-label={
                      host?.subtitle ? metaLine : `Created ${metaLine}`
                    }
                  >
                    {host?.subtitle ? metaLine : `Active since ${metaLine}`}
                  </span>
                </>
              ) : null}
            </div>
          ) : (
            <span
              data-slot="nav-page-title"
              data-state={navTitleShown ? "shown" : "hidden"}
              aria-hidden={navTitleShown ? undefined : true}
              className="flex min-w-0 items-center gap-1 font-inter text-base font-semibold text-foreground transition-[opacity,transform] duration-200 ease-out data-[state=hidden]:pointer-events-none data-[state=hidden]:translate-y-1 data-[state=hidden]:opacity-0 motion-reduce:transition-none"
            >
              <span
                className={cn(
                  "shrink-0 capitalize",
                  navTrail && "text-text-neutral-weaker",
                )}
              >
                {truncateText(sectionTitle, 32)}
              </span>
              {navTrail ? (
                <>
                  <ChevronRight
                    className="size-4 shrink-0 text-text-neutral-weaker"
                    aria-hidden
                  />
                  <span className="min-w-0 truncate">{navTrail}</span>
                </>
              ) : null}
            </span>
          )}
        </div>


        <div
          className={cn(
            "col-start-2 flex items-center justify-end",
            usesOverviewNav ? "gap-2 sm:gap-3 md:gap-1" : "gap-2 md:gap-1",
          )}
        >
          {pathForTitle !== "stories" ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              // On phones the centred chat name needs the room.
              className={cn(overviewActionClass, showChatWorkspace && "max-sm:hidden")}
              onClick={() =>
                host?.onSearch ? host.onSearch() : open("search-memory")
              }
              data-search-trigger
              aria-label={
                showConversationNav ? "Search memories" : "Open search"
              }
              aria-haspopup="dialog"
            >
              <IconSearch aria-hidden />
            </Button>
          ) : null}
          <QuickTools
            overview={usesOverviewNav}
            icon={
              usesOverviewNav ? <OverviewDesignIcon name="tools" /> : undefined
            }
            className={cn(overviewActionClass, showChatWorkspace && "max-sm:hidden")}
          />
          {showConversationNav ? (
            <>
              {chrome?.onOpenChatPreferences ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  className={overviewActionClass}
                  aria-label="Chat settings"
                  onClick={chrome.onOpenChatPreferences}
                >
                  <SlidersHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
                </Button>
              ) : null}
            </>
          ) : (
            <StreakTracker>
              <button
                type="button"
                aria-label={`Streak: ${user?.streak || 0} days`}
                className={cn(
                  overviewActionClass,
                  "relative flex cursor-pointer items-center justify-center transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong",
                )}
              >
                {usesOverviewNav ? (
                  <OverviewDesignIcon name="streak" alt="Streak" />
                ) : (
                  <img
                    src={zapIcon}
                    alt="Streak"
                    className="size-5 object-contain opacity-80"
                  />
                )}
                <span
                  aria-hidden
                  className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-bg-neutral px-1 font-geist text-[10px] font-semibold leading-none text-text-neutral-strong ring-1 ring-stroke-neutral-weak md:right-0 md:top-0 md:bg-transparent md:px-0 md:ring-0"
                >
                  {user?.streak || 0}
                </span>
              </button>
            </StreakTracker>
          )}
          {/* Computers and tablets have the account menu at the foot of the sidebar. */}
          <div className="contents md:hidden">
            <ProfileDropdown variant="avatar" />
          </div>
        </div>
      </header>
    </div>
  );
}
