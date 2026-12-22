import { fireEvent, screen, within } from "@testing-library/react";
import { Link, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { renderWithProviders } from "@/test";
import { ChatSidebarProvider } from "@/contexts/chat-sidebar";

vi.mock("@/components/layouts/auth-check", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("@/components/layouts/onboarding-guard", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("@/components/modal", () => ({
  default: () => null,
}));

vi.mock("./dashboard-header", () => ({
  DashboardHeader: ({ onMenuClick, onMainSidebarToggle }: { onMenuClick: () => void; onMainSidebarToggle: () => void }) => <><button data-sidebar-toggle="" data-testid="dashboard-header" onClick={onMenuClick}>Open sidebar</button><button onClick={onMainSidebarToggle}>Toggle sidebar</button></>,
}));

vi.mock("./dashboard-sidebar", () => ({
  DashboardSideBar: ({ onCollapse, compact }: { onCollapse: () => void; compact?: boolean }) => <div data-testid="dashboard-sidebar" data-compact={compact}><button onClick={onCollapse}>Close sidebar</button><button data-slot="sidebar-menu-button">Insights</button><Link to="/stories">Go to stories</Link></div>,
}));

vi.mock("./classic-sidebar", () => ({
  ClassicSideBar: ({ onCollapse }: { onCollapse: () => void }) => <div data-testid="classic-sidebar"><button onClick={onCollapse}>Close sidebar</button></div>,
}));

vi.mock("./dashboard-chat-sidebar", () => ({
  DashboardChatSidebar: () => <div data-testid="dashboard-chat-sidebar" />,
}));

vi.mock("@/features/onboarding-groot", () => ({
  OnboardingNudgeBanner: () => <div role="banner">Nudge</div>,
}));

vi.mock("@/pages/dashboard/chat/chat-switcher", () => ({
  ChatSwitcher: () => <button>Change Memento</button>,
}));

import DashboardLayout from "./layout";
import { setLayoutMode } from "@/hooks/use-layout-mode";

describe("DashboardLayout", () => {
  afterEach(() => setLayoutMode("new"));

  it("frames the page with the top-right controls and the dock in the Swift layout", () => {
    setLayoutMode("swift");
    renderWithProviders(<ChatSidebarProvider><DashboardLayout /></ChatSidebarProvider>, { route: "/overview", auth: true });
    expect(document.documentElement.dataset.layout).toBe("swift");
    expect(screen.queryByTestId("dashboard-sidebar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("classic-sidebar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("dashboard-header")).not.toBeInTheDocument();
    const dock = screen.getByRole("navigation", { name: "Main" });
    for (const place of ["Overview", "Chat", "Stories", "Topics"]) expect(within(dock).getByRole("link", { name: place })).toBeInTheDocument();
    expect(within(dock).getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    for (const action of ["Write a story", "Record", "Talk to your Memento"]) expect(within(dock).getByRole("button", { name: action })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Streak:/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Account menu" })).toBeInTheDocument();
  });

  it("frames the page with the original sidebar in the Classic layout", () => {
    setLayoutMode("classic");
    const { container } = renderWithProviders(<ChatSidebarProvider><DashboardLayout /></ChatSidebarProvider>, { route: "/overview", auth: true });
    expect(screen.getByTestId("classic-sidebar")).toBeInTheDocument();
    expect(screen.queryByTestId("dashboard-sidebar")).not.toBeInTheDocument();
    expect(container.querySelector(".dashboard-panel")).toBeNull();
    // The banner stays at the top of the window, above the sidebar, as in the new layout.
    expect(screen.getByRole("banner").compareDocumentPosition(screen.getByTestId("classic-sidebar"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("collapses the Classic sidebar away without the slim rail", () => {
    setLayoutMode("classic");
    const matchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    try {
      renderWithProviders(<ChatSidebarProvider><DashboardLayout /></ChatSidebarProvider>, { route: "/overview", auth: true });
      fireEvent.click(screen.getByRole("button", { name: "Toggle sidebar" }));
      expect(screen.getByTestId("classic-sidebar").parentElement).toHaveAttribute("inert");
      expect(screen.queryByRole("navigation", { name: "Main" })).not.toBeInTheDocument();
    } finally {
      window.matchMedia = matchMedia;
    }
  });

  it.each(["/settings/security", "/insights"])("keeps the dashboard chrome on %s", (route) => {
    renderWithProviders(<ChatSidebarProvider><DashboardLayout /></ChatSidebarProvider>, {route, auth: true});
    expect(screen.getByTestId("dashboard-sidebar")).toBeInTheDocument();
    expect(screen.getByTestId("dashboard-header")).toBeInTheDocument();
  });
  it.each([["/chat/people", false], ["/overview", false], ["/stories", false]])("keeps the full sidebar on %s", (route, compact) => {
    renderWithProviders(<ChatSidebarProvider><DashboardLayout /></ChatSidebarProvider>, {route, auth: true});
    expect(screen.getByTestId("dashboard-sidebar")).toHaveAttribute("data-compact", String(compact));
  });
  it.each([
    ["a menu item is tapped", "Insights", "button"],
    ["the route changes", "Go to stories", "link"],
  ] as const)("closes the mobile sidebar when %s", (_, name, role) => {
    renderWithProviders(
      <ChatSidebarProvider><DashboardLayout /></ChatSidebarProvider>,
      { route: "/overview", auth: true },
    );
    const sidebar = screen.getByTestId("dashboard-sidebar").parentElement!;
    fireEvent.click(screen.getByRole("button", { name: "Open sidebar" }));
    expect(sidebar).toHaveAttribute("data-open", "true");
    fireEvent.click(screen.getByRole(role, { name }));
    expect(sidebar).toHaveAttribute("data-open", "false");
  });

  it("collapses the sidebar to the slim rail on computers, and back", () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    try {
      renderWithProviders(<ChatSidebarProvider><DashboardLayout /></ChatSidebarProvider>, { route: "/overview", auth: true });
      const sidebar = screen.getByTestId("dashboard-sidebar").parentElement!;
      expect(sidebar).not.toHaveAttribute("inert");
      expect(screen.queryByRole("navigation", { name: "Main" })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Toggle sidebar" }));
      expect(sidebar).toHaveAttribute("inert");
      expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Toggle sidebar" }));
      expect(sidebar).not.toHaveAttribute("inert");
      expect(screen.queryByRole("navigation", { name: "Main" })).not.toBeInTheDocument();
    } finally {
      window.matchMedia = matchMedia;
    }
  });

  it("keeps the page in its own panel, clear of the sidebar and top bar", () => {
    renderWithProviders(<ChatSidebarProvider><DashboardLayout /></ChatSidebarProvider>, { route: "/overview", auth: true });
    const panel = screen.getByRole("main");
    expect(panel).toHaveClass("dashboard-panel");
    expect(panel).not.toContainElement(screen.getByTestId("dashboard-header"));
    expect(panel).not.toContainElement(screen.getByTestId("dashboard-sidebar"));
    expect(panel.querySelector("#dashboard-right-column")).toBeInTheDocument();
  });

  it.each([
    ["/chat/new", true, true],
    ["/chat/new", false, false],
    ["/chat/abc/voice", true, false],
    ["/chat/reply/abc", true, false],
    ["/overview", true, false],
  ])("shows the chat avatar and name in the panel on %s (computer: %s): %s", (route, computer, shown) => {
    const matchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: computer, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    try {
      renderWithProviders(<ChatSidebarProvider><DashboardLayout /></ChatSidebarProvider>, { route, auth: true });
      const heads = screen.queryAllByRole("button", { name: "Change Memento" });
      expect(heads).toHaveLength(shown ? 1 : 0);
      if (shown) expect(screen.getByRole("main")).toContainElement(heads[0]);
    } finally {
      window.matchMedia = matchMedia;
    }
  });

  it("removes the closed mobile sidebar from keyboard navigation", () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    try {
      renderWithProviders(
        <ChatSidebarProvider><DashboardLayout /></ChatSidebarProvider>,
        { route: "/overview", auth: true },
      );
      const sidebar = screen.getByTestId("dashboard-sidebar").parentElement!;
      expect(sidebar).toHaveAttribute("inert");
      fireEvent.click(screen.getByRole("button", { name: "Open sidebar" }));
      expect(sidebar).not.toHaveAttribute("inert");
      const closeButton = screen.getByRole("button", { name: "Close sidebar" });
      closeButton.focus();
      fireEvent.click(closeButton);
      expect(sidebar).toHaveAttribute("inert");
      expect(screen.getByRole("button", { name: "Open sidebar" })).toHaveFocus();
    } finally {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
    }
  });


  it.each([
    ["/overview", true],
    ["/chat/new", true],
    ["/settings/security", true],
    ["/settings/beneficiary", false],
    ["/stories", false],
  ])("scopes sky cards on %s: %s", (route, scoped) => {
    renderWithProviders(
      <ChatSidebarProvider>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="*" element={<div data-testid="scoped-outlet" />} />
          </Route>
        </Routes>
      </ChatSidebarProvider>,
      { route, auth: true },
    );
    expect(Boolean(screen.getByTestId("scoped-outlet").closest("[data-sky-card-page]"))).toBe(scoped);
  });

  it("renders nudge banners above the scrollable outlet column", () => {
    const { container } = renderWithProviders(
      <ChatSidebarProvider>
        <Routes>
          <Route path="/" element={<DashboardLayout />}>
            <Route index element={<div data-testid="outlet-child" />} />
          </Route>
        </Routes>
      </ChatSidebarProvider>,
      { route: "/", auth: true },
    );

    expect(screen.getByRole("banner")).toBeInTheDocument();
    const outlet = screen.getByTestId("outlet-child");
    expect(outlet.parentElement?.className).toMatch(/\bh-full\b/);
    expect(outlet.parentElement?.className).toMatch(/\bmin-h-0\b/);
    expect(outlet.parentElement?.className).toMatch(/\bw-full\b/);
    expect(outlet.parentElement?.className).toMatch(/\boverflow-y-auto\b/);
    expect(container.querySelector('[data-testid="outlet-child"]')).toBeTruthy();
  });
});
