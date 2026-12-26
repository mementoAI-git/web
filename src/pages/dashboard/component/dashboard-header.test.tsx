import type { ReactElement } from "react";
import { useEffect, useState } from "react";
import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test";
import { DashboardOverlayFrame } from "./dashboard-overlay-frame";
import { SidebarCollapseContext } from "./sidebar-collapse";
import {
  ConversationChromeProvider,
  useConversationChrome,
} from "@/contexts/conversation-chrome";
import { ChatSidebarProvider } from "@/contexts/chat-sidebar";
import { useStore } from "@/hooks/use-store";
import { useTheme } from "@/contexts/theme";
import { DashboardHeader } from "./dashboard-header";
import type { IMemory } from "@/utility/interface";

vi.mock("@/hooks/use-background-music", () => ({
  useBackgroundMusic: () => ({
    stopTrack: vi.fn(), pauseTrack: vi.fn(), resumeTrack: vi.fn(), setVolume: vi.fn(), playTrack: vi.fn(),
    isPlaying: false, currentTrack: "moonlight", volume: 50,
    audioFiles: [{ title: "Moonlight", key: "moonlight" }],
  }),
}));

// The Quick tools popover measures itself.
vi.stubGlobal("ResizeObserver", class {
  observe() {}
  unobserve() {}
  disconnect() {}
});

const noop = () => {};

function DashboardHeaderWithConversationChrome({
  memory,
  onOpenSettings = noop,
}: {
  memory: Partial<IMemory> & { _id: string; title: string };
  onOpenSettings?: () => void;
}) {
  const { setChrome } = useConversationChrome();
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    setChrome({
      memory: memory as IMemory,
      onOpenChatPreferences: onOpenSettings,
      spokenReplies: { enabled, supported: true, onToggle: () => setEnabled(value => !value) },
      hostChat: {
        title: "Chat",
        subtitle: "Active since Mar 29, 2026",
        onSearch: () => {},
      },
    });
    return () => setChrome(null);
  }, [memory, setChrome, enabled, onOpenSettings]);
  return <DashboardHeader />;
}

function DashboardHeaderWithTitle({ title }: { title: string }) {
  const { setHeaderTitle } = useStore();

  useEffect(() => {
    setHeaderTitle?.(title);
    return () => setHeaderTitle?.("");
  }, [setHeaderTitle, title]);

  return <DashboardHeader />;
}

/** Switches the theme, now that Quick tools no longer offers it. */
function UseLightSky() {
  const { setTheme } = useTheme();
  return <button type="button" onClick={() => setTheme("light-sky")}>Use Light sky</button>;
}

function renderDashboardHeader(ui: ReactElement, options?: { route?: string }) {
  return renderWithProviders(
    <ChatSidebarProvider>
      <ConversationChromeProvider>{ui}</ConversationChromeProvider>
    </ChatSidebarProvider>,
    { route: "/overview", auth: true, ...options },
  );
}

describe("DashboardHeader", () => {
  it("uses the chat navigation for topic replies", async () => {
    const user = userEvent.setup();
    const onOpenSettings = vi.fn();
    renderDashboardHeader(
      <DashboardHeaderWithConversationChrome memory={{ _id: "topic-conversation", title: "A topic reply" }} onOpenSettings={onOpenSettings} />,
      { route: "/chat/reply/topic-1" },
    );
    expect(screen.getByRole("heading", { name: "Chat" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search memories" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Streak:/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Read AI replies aloud" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Chat settings" }));
    expect(onOpenSettings).toHaveBeenCalledOnce();
  });

  it("leaves the theme to the profile menu and the logo to the sidebar", async () => {
    const user = userEvent.setup();
    renderDashboardHeader(<DashboardHeader />);
    expect(screen.queryByRole("button", { name: "Choose theme" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Memento home" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Quick tools" }));
    expect(await screen.findByRole("region", { name: "Quick actions" })).toBeVisible();
    expect(screen.queryByRole("radiogroup", { name: "Theme" })).not.toBeInTheDocument();
  });

  it("renders the original inline SVG icons and switches their colours with the theme", async () => {
    const user = userEvent.setup();
    renderDashboardHeader(<><DashboardHeader /><UseLightSky /></>);
    const toolsButton = screen.getByRole("button", { name: "Quick tools" });
    const originalToolsFill = toolsButton.querySelector("svg path")?.getAttribute("fill");
    expect(toolsButton.querySelector("svg path")).not.toBeNull();
    expect(screen.getByRole("img", { name: "Streak" }).tagName.toLowerCase()).toBe("svg");
    expect(screen.getByRole("img", { name: "Streak" }).querySelector("linearGradient")).not.toBeNull();
    expect(toolsButton.querySelector("img")).toBeNull();
    // Dark is the default, so switch to a light theme.
    await user.click(screen.getByRole("button", { name: "Use Light sky" }));
    expect(toolsButton.querySelector("svg path")?.getAttribute("fill")).not.toBe(originalToolsFill);
  });

  it("shows the streak control in the default header", () => {
    const { container } = renderDashboardHeader(<DashboardHeader />);

    expect(screen.getByRole("img", { name: "Streak" })).toBeTruthy();

    const searchTrigger = container.querySelector('[aria-label="Open search"]');
    expect(searchTrigger).not.toBeNull();
    expect(searchTrigger).toHaveClass("size-10", "rounded-full");
    expect(searchTrigger?.querySelector("svg")).not.toBeNull();
  });

  it("uses the overview navigation on nested Explore routes and keeps the page title", () => {
    const { container } = renderDashboardHeader(
      <DashboardHeaderWithTitle title="Topics" />,
      { route: "/explore/categories/growing-up" },
    );

    expect(screen.getByText("Topics")).toBeInTheDocument();
    expect(container.querySelector(".dashboard-header-surface")).toHaveClass("sm:h-[76px]");
    expect(container.querySelector(".dashboard-header-surface")).not.toHaveClass("border-b");
    expect(screen.getByRole("button", { name: "Open search" })).toHaveClass("size-10", "rounded-full");
    expect(
      screen
        .getByRole("button", { name: "Open search" })
        .querySelector('[data-slot="search-command-shortcut"]'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quick tools" })).toHaveClass(
      "size-10",
      "rounded-full",
      "bg-fill-neutral-weak",
    );
    const streakIcon = screen.getByRole("img", { name: "Streak" });
    expect(streakIcon).toHaveClass("size-5");
    expect(streakIcon.parentElement).toHaveClass(
      "size-10",
      "rounded-full",
    );
    expect(streakIcon.parentElement).toHaveTextContent("0");
  });

  it("uses the overview navigation on other non-Chat dashboard routes", () => {
    const { container } = renderDashboardHeader(<DashboardHeader />, {
      route: "/settings/general",
    });

    expect(screen.getByText("settings")).toBeInTheDocument();
    expect(container.querySelector(".dashboard-header-surface")).toHaveClass("sm:h-[76px]");
    expect(container.querySelector(".dashboard-header-surface")).not.toHaveClass("border-b");
    expect(screen.getByRole("button", { name: "Open search" })).toHaveClass("size-10", "rounded-full");
  });

  it("places the workspace switcher in the Chat header", () => {
    const { container } = renderDashboardHeader(<DashboardHeader />, {
      route: "/chat",
    });

    expect(screen.getByRole("button", { name: "Change Memento" })).toBeInTheDocument();
    expect(container.querySelector(".dashboard-header-surface")).toHaveClass("sm:h-[84px]");
    expect(container.querySelector(".dashboard-header-surface")).not.toHaveClass("sm:h-[76px]");
    expect(screen.getByRole("button", { name: "Open search" })).toHaveClass("size-10", "rounded-full");
    expect(
      screen
        .getByRole("button", { name: "Open search" })
        .querySelector('[data-slot="search-command-shortcut"]'),
    ).not.toBeInTheDocument();
  });

  it("keeps the search button on the stories page, which has no search field of its own", () => {
    renderDashboardHeader(<DashboardHeader />, { route: "/stories" });

    expect(screen.getByRole("button", { name: "Open search" })).toBeInTheDocument();
  });

  it("uses semantic surfaces and foregrounds in the default header", () => {
    const { container } = renderDashboardHeader(<DashboardHeader />);
    const shell = container.querySelector(".dashboard-header-surface");
    expect(shell).toHaveClass("sm:h-[76px]");
    expect(shell).not.toHaveClass("bg-background");
    expect(shell?.querySelector(".dashboard-header-blur")).toHaveAttribute("aria-hidden", "true");
    expect(shell).not.toHaveClass("bg-card");
    expect(shell).not.toHaveClass("bg-white");
    expect(screen.getByText("overview").closest('[data-slot="nav-page-title"]')).toHaveClass("text-foreground");
    expect(screen.getByRole("button", { name: "Open search" })).toHaveClass("bg-fill-neutral-weak");
  });

  it("opens the side menu from the home button on phones", async () => {
    const onMainSidebarToggle = vi.fn();
    renderDashboardHeader(<DashboardHeader onMainSidebarToggle={onMainSidebarToggle} />);

    const home = screen.getByRole("button", { name: "Expand sidebar" });
    expect(home).toHaveClass("sidebar-reopen-button");
    expect(home).not.toHaveClass("hidden");
    expect(screen.queryByRole("button", { name: "Open sidebar" })).not.toBeInTheDocument();
    await userEvent.setup().click(home);
    expect(onMainSidebarToggle).toHaveBeenCalledOnce();
  });

  it("holds the quiet sidebar toggle on computers, in chats too", async () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    try {
      const onMainSidebarToggle = vi.fn();
      renderDashboardHeader(<DashboardHeader mainSidebarCollapsed onMainSidebarToggle={onMainSidebarToggle} />, { route: "/chat/m1" });
      const toggle = screen.getByRole("button", { name: "Expand sidebar" });
      expect(toggle).not.toHaveClass("sidebar-reopen-button");
      await userEvent.setup().click(toggle);
      expect(onMainSidebarToggle).toHaveBeenCalledOnce();
    } finally {
      window.matchMedia = matchMedia;
    }
  });

  it("resolves the dashboard title for /capsule like other sections", () => {
    renderDashboardHeader(<DashboardHeader />, { route: "/capsule" });

    expect(screen.getByText(/time capsules/i)).toBeTruthy();
    expect(screen.getByRole("img", { name: "Streak" })).toBeTruthy();
  });

  it("shows the conversation actions for a normal chat route", () => {
    renderWithProviders(
      <ChatSidebarProvider>
        <ConversationChromeProvider>
          <DashboardHeaderWithConversationChrome
            memory={{ _id: "m1", title: "Test thread", bookmarked: false }}
          />
        </ConversationChromeProvider>
      </ChatSidebarProvider>,
      { route: "/chat/m1", auth: true },
    );

    expect(screen.getByRole("button", { name: "Quick tools" })).toHaveClass("size-10", "rounded-full", "bg-fill-neutral-weak");
    expect(screen.getByRole("button", { name: "Quick tools" }).querySelector("svg path")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Choose theme" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Chat settings" })).toHaveClass("size-10", "rounded-full", "bg-fill-neutral-weak");
    expect(screen.queryByRole("img", { name: "Streak" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /search memories/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Change Memento" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /voice mode/i })).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /chat settings/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /share conversation/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /open memory sidebar/i }),
    ).not.toBeInTheDocument();
  });

  it("opens chat settings from the header, where narration now lives", async () => {
    const user = userEvent.setup();
    const onOpenSettings = vi.fn();
    renderDashboardHeader(<DashboardHeaderWithConversationChrome memory={null} onOpenSettings={onOpenSettings} />, { route: "/chat/new" });
    expect(screen.queryByRole("button", { name: "Read AI replies aloud" })).not.toBeInTheDocument();
    const settings = screen.getByRole("button", { name: "Chat settings" });
    // Chat settings sits last among the page actions, just before the phone's account menu.
    const account = screen.getByRole("button", { name: "Account menu" });
    expect(settings.nextElementSibling).toContainElement(account);
    expect(account.parentElement).toHaveClass("md:hidden");
    await user.click(settings);
    expect(onOpenSettings).toHaveBeenCalledOnce();
  });

  it("uses semantic surfaces and foregrounds in the conversation header", () => {
    const { container } = renderDashboardHeader(
      <DashboardHeaderWithConversationChrome
        memory={{ _id: "m1", title: "Test thread", bookmarked: false }}
      />,
      { route: "/chat/m1" },
    );

    const shell = container.querySelector(".dashboard-header-surface");
    expect(shell).toHaveClass("sm:h-[84px]");
    expect(shell).not.toHaveClass("bg-background");
    expect(shell?.querySelector(".dashboard-header-blur")).toHaveAttribute("aria-hidden", "true");
    expect(shell).not.toHaveClass("bg-card");
    expect(shell).not.toHaveClass("bg-white");
    expect(screen.getByRole("button", { name: "Change Memento" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /(?:expand|collapse) sidebar/i }),
    ).not.toBeInTheDocument();
  });
});

it("uses a menu icon for the collapsed sidebar and preserves its toggle action", async () => {
  const toggle = vi.fn();
  const user = userEvent.setup();
  renderDashboardHeader(<DashboardHeader mainSidebarCollapsed onMainSidebarToggle={toggle} />);
  const button = screen.getByRole("button", { name: "Expand sidebar" });
  expect(button).toHaveAttribute("aria-expanded", "false");
  expect(button).toHaveClass("sidebar-reopen-button");
  expect(button.querySelector(".t-icon-swap")).toHaveAttribute("data-state", "a");
  expect(button.querySelector('[data-icon="a"] svg')).toHaveClass("lucide-menu");
  await user.click(button);
  expect(toggle).toHaveBeenCalledOnce();
});


describe("full-screen pages", () => {
  const page = (onClose = vi.fn(), current?: "feedback" | "plan") => (
    <DashboardOverlayFrame
      current={current}
      header={
        <DashboardHeader
          overlay={{
            title: <h1>My plan</h1>,
            searchLabel: "Search",
            closeLabel: "Close",
            onSearch: vi.fn(),
            onClose,
          }}
        />
      }
    >
      <p>Page</p>
    </DashboardOverlayFrame>
  );

  it("sit in the page panel beside the open sidebar, which the top bar collapses", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderDashboardHeader(page(onClose));
    expect(screen.getByText("Page").closest(".dashboard-panel")).not.toBeNull();
    expect(screen.getByRole("heading", { name: "My plan" }).closest(".dashboard-panel")).toBeNull();
    const toggle = document.querySelector("header [data-sidebar-toggle]")!;
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("open with the sidebar as the dashboard left it", async () => {
    const setCollapsed = vi.fn();
    renderDashboardHeader(
      <SidebarCollapseContext.Provider value={{ collapsed: true, setCollapsed }}>
        {page()}
      </SidebarCollapseContext.Provider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(setCollapsed).toHaveBeenCalledWith(false);
  });

  it("mark their own sidebar item instead of the page beneath", () => {
    renderWithProviders(<ChatSidebarProvider>{page(vi.fn(), "feedback")}</ChatSidebarProvider>, {
      route: "/overview",
      auth: true,
    });
    const active = document.querySelectorAll('[data-slot="sidebar-menu-button"][data-active="true"]');
    expect([...active].map((item) => item.textContent)).toEqual(["Feedback"]);
    expect(active[0].querySelector("svg[data-filled]")).not.toBeNull();
  });

  it("keep the side menu closed on phones until it is asked for", async () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    try {
      const user = userEvent.setup();
      renderDashboardHeader(page());
      const toggle = screen.getByRole("button", { name: "Expand sidebar" });
      await user.click(toggle);
      const collapse = document.querySelector<HTMLElement>('.overlay-sidebar [aria-label="Collapse sidebar"]')!;
      expect(collapse).toHaveFocus();
      await user.click(collapse);
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(toggle).toHaveFocus();
    } finally {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
    }
  });
});

it("reuses dashboard controls in a full-screen overlay without page navigation", async () => {
  const user = userEvent.setup();
  const onSearch = vi.fn();
  const onClose = vi.fn();
  renderDashboardHeader(<DashboardHeader overlay={{ title: <h2>My insights</h2>, searchLabel: "Search insights", closeLabel: "Close insights", onSearch, onClose }} />);
  expect(screen.getByRole("heading", { name: "My insights" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Quick tools" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Choose theme" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Search insights" }));
  expect(onSearch).toHaveBeenCalledOnce();
  await user.keyboard("{Control>}k{/Control}");
  expect(onSearch).toHaveBeenCalledTimes(2);
  await user.click(screen.getByRole("button", { name: "Close insights" }));
  expect(onClose).toHaveBeenCalledOnce();
});

describe("DashboardHeader page title", () => {
  type Callback = (entries: Array<Partial<IntersectionObserverEntry>>) => void;
  function stubIntersection() {
    const callbacks: Callback[] = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: Callback) {
          callbacks.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    return (entry: Partial<IntersectionObserverEntry>) =>
      act(() => callbacks.at(-1)?.([entry]));
  }
  const navTitle = () =>
    document.querySelector('[data-slot="nav-page-title"]');

  it("hides the bar's title while the page heading is on screen, and shows it once it scrolls away", () => {
    const scroll = stubIntersection();
    renderDashboardHeader(
      <>
        <DashboardHeader />
        <h2 data-page-title="page">My insights</h2>
      </>,
      { route: "/insights" },
    );

    expect(navTitle()).toHaveAttribute("data-state", "hidden");
    expect(navTitle()).toHaveAttribute("aria-hidden", "true");

    scroll({ isIntersecting: false, boundingClientRect: { bottom: -20 } as DOMRectReadOnly });
    expect(navTitle()).toHaveAttribute("data-state", "shown");
    expect(navTitle()).toHaveTextContent("insights");

    scroll({ isIntersecting: true, boundingClientRect: { bottom: 200 } as DOMRectReadOnly });
    expect(navTitle()).toHaveAttribute("data-state", "hidden");
    vi.unstubAllGlobals();
  });

  it("keeps the title hidden when the heading is only below the fold", () => {
    const scroll = stubIntersection();
    renderDashboardHeader(
      <>
        <DashboardHeader />
        <h2 data-page-title="page">Good morning</h2>
      </>,
    );

    scroll({ isIntersecting: false, boundingClientRect: { bottom: 2000 } as DOMRectReadOnly });
    expect(navTitle()).toHaveAttribute("data-state", "hidden");
    vi.unstubAllGlobals();
  });

  it("shows a trail for a detail heading once it scrolls away", () => {
    const scroll = stubIntersection();
    renderDashboardHeader(
      <>
        <DashboardHeader />
        <h2 data-page-title="detail">Passions & Interests</h2>
      </>,
      { route: "/insights" },
    );

    expect(navTitle()).toHaveAttribute("data-state", "hidden");
    scroll({ isIntersecting: false, boundingClientRect: { bottom: -5 } as DOMRectReadOnly });
    expect(navTitle()).toHaveAttribute("data-state", "shown");
    expect(navTitle()).toHaveTextContent("insightsPassions & Interests");
    vi.unstubAllGlobals();
  });

  it("always names pages without their own heading, such as Stories", () => {
    stubIntersection();
    renderDashboardHeader(<DashboardHeader />, { route: "/stories" });
    expect(navTitle()).toHaveAttribute("data-state", "shown");
    expect(navTitle()).toHaveTextContent("my stories");
    vi.unstubAllGlobals();
  });
});
