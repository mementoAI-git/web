import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test";
import { useLocation } from "react-router-dom";
import { useModal } from "@/hooks/use-modal";
import { DashboardSideBar } from "./dashboard-sidebar";

function ModalState() {
  const { state, close } = useModal();
  return <><output data-testid="modal-state">{state[0]?.name}</output><button onClick={() => close()}>Dismiss overlay</button></>;
}

function CurrentLocation() {
  const location = useLocation();
  return (
    <output data-testid="current-location">{location.pathname + location.search + location.hash}</output>
  );
}

describe("DashboardSideBar", () => {
  it.each([
    ["Write a story", "create-memory"],
    ["Invite friends", "invite-friends"],
    ["Feedback", "create-feedback"],
    ["Upgrade plan", "pricing"],
  ])("keeps the originating page when opening and closing %s", async (label, modalName) => {
    const route = "/stories?tab=bookmarked#saved";
    renderWithProviders(<><DashboardSideBar /><ModalState /><CurrentLocation /></>, { route, auth: true });
    await userEvent.click(screen.getByRole("button", { name: new RegExp(label) }));
    expect(screen.getByTestId("modal-state")).toHaveTextContent(modalName);
    expect(screen.getByTestId("current-location")).toHaveTextContent(route);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss overlay" }));
    expect(screen.getByTestId("modal-state")).toBeEmptyDOMElement();
    expect(screen.getByTestId("current-location")).toHaveTextContent(route);
  });

  it("keeps People inside the active Chat destination", () => {
    renderWithProviders(<DashboardSideBar />, { route: "/chat/people", auth: true });
    expect(screen.queryByRole("button", { name: "People" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Chat" })).toHaveAttribute("data-active", "true");
  });

  it("keeps beneficiaries under Settings rather than People", () => {
    renderWithProviders(<DashboardSideBar />, { route: "/settings/beneficiary", auth: true });
    expect(screen.getByRole("button", { name: "Settings" })).toHaveAttribute("data-active", "true");
    expect(screen.queryByRole("button", { name: "People" })).not.toBeInTheDocument();
  });

  it("opens the invite modal without navigating away", async () => {
    const user = userEvent.setup();
    renderWithProviders(<><DashboardSideBar /><ModalState /><CurrentLocation /></>, {route: "/overview", auth: true});
    await user.click(screen.getByRole("button", {name: "Invite friends"}));
    expect(screen.getByTestId("modal-state")).toHaveTextContent("invite-friends");
    expect(screen.getByTestId("current-location")).toHaveTextContent("/overview");
  });

  it("opens pricing over the current screen", async () => {
    renderWithProviders(<><DashboardSideBar /><ModalState /><CurrentLocation /></>, { route: "/overview", auth: true });
    await userEvent.click(screen.getByRole("button", { name: "Upgrade plan" }));
    expect(screen.getByTestId("modal-state")).toHaveTextContent("pricing");
    expect(screen.getByTestId("current-location")).toHaveTextContent("/overview");
  });

  it("treats Insights as a page in the main navigation", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <DashboardSideBar />
        <ModalState />
        <CurrentLocation />
      </>,
      { route: "/overview", auth: true },
    );
    await user.click(screen.getByRole("button", { name: "Insights" }));
    expect(screen.getByTestId("current-location")).toHaveTextContent("/insights");
    expect(screen.getByTestId("modal-state")).toBeEmptyDOMElement();
    expect(screen.getByRole("button", { name: "Insights" })).toHaveAttribute("data-active", "true");
    expect(screen.getByRole("button", { name: "Overview" })).not.toHaveAttribute("data-active", "true");
  });

  it("groups the pages into sections", () => {
    renderWithProviders(<DashboardSideBar />, { route: "/overview", auth: true });
    const names = (label: string) =>
      within(screen.getByRole("group", { name: label })).getAllByRole("button").map((button) => button.getAttribute("aria-label"));
    expect(names("Memories")).toEqual(["My Stories", "Topics", "Insights"]);
    expect(names("Account")).toEqual(["Settings", "Invite friends", "Feedback", "Upgrade plan"]);
  });

  it("omits the duplicate time capsule navigation entry", () => {
    renderWithProviders(<DashboardSideBar />, {
      route: "/overview",
      auth: true,
    });
    expect(screen.queryByRole("button", { name: "Time capsule" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Overview" })).toBeInTheDocument();
  });

  it("composes the approved shadcn sidebar structure", async () => {
    const { container } = renderWithProviders(<DashboardSideBar />, {
      route: "/chat",
      auth: true,
    });

    expect(
      container.querySelector('[data-slot="sidebar"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="sidebar-header"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="sidebar-content"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="sidebar-footer"]'),
    ).toBeInTheDocument();

    expect(screen.getByText("memento")).toHaveClass("font-semibold", "text-text-neutral-weak");
    expect(
      screen.getByRole("button", { name: "Collapse sidebar" }),
    ).toBeInTheDocument();

    const chatItem = screen.getByRole("button", { name: "Chat" });
    expect(chatItem).toHaveAttribute("data-active", "true");
    // The page you are on takes the solid icon; the rest keep their outlines.
    expect(chatItem.querySelector("svg")).toHaveAttribute("data-filled");

    for (const [title, icon] of [
      ["Overview", "lucide-house"],
      ["My Stories", "lucide-scroll-text"],
      ["Topics", "lucide-compass"],
      ["Insights", "lucide-lightbulb"],
      ["Settings", "lucide-settings"],
      ["Write a story", "lucide-square-pen"],
      ["Invite friends", "lucide-link-2"],
      ["Feedback", "lucide-message-square-text"],
      ["Upgrade plan", "lucide-circle-arrow-up"],
    ]) {
      expect(screen.getByRole("button", { name: title }).querySelector("svg")).toHaveClass(icon);
    }
    // Filled only on hover on computers; phones, with no hover, keep the fill.
    expect(screen.getByRole("button", { name: "Write a story" })).toHaveClass("bg-fill-neutral-weak", "md:bg-transparent", "md:hover:bg-fill-tab-active", "md:hover:text-text-tab-active");
    // Only the page you are on takes the brand colour, and without a fill.
    expect(chatItem).toHaveClass("text-[var(--nav-active)]", "data-[active=true]:bg-transparent");
    for (const title of ["Overview", "Settings", "Upgrade plan"])
      expect(screen.getByRole("button", { name: title })).not.toHaveClass("text-[var(--nav-active)]");
    expect(screen.queryByText("Unlock more with Pro")).not.toBeInTheDocument();
    expect(screen.queryByText("Host user")).not.toBeInTheDocument();
  });

  it("keeps the account menu at the bottom, outside the scrolling links", async () => {
    const { container } = renderWithProviders(<DashboardSideBar />, { route: "/overview", auth: true });
    const account = container.querySelector<HTMLElement>('[data-slot="sidebar-account"]')!;
    expect(account.closest('[data-slot="sidebar-content"]')).toBeNull();
    await userEvent.click(within(account).getByRole("button"));
    expect(await screen.findByRole("menuitem", { name: "Log out" })).toBeInTheDocument();
  });

  it("leaves the collapse button to the top bar on computers", () => {
    renderWithProviders(<DashboardSideBar framed toggleInHeader />, { route: "/overview", auth: true });
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toHaveClass("md:hidden");
  });

  it("opens Invite friends without navigating to settings", async () => {
    const user = userEvent.setup();
    renderWithProviders(<><DashboardSideBar /><ModalState /><CurrentLocation /></>, { route: "/overview", auth: true });
    await user.click(screen.getByRole("button", { name: "Invite friends" }));
    expect(screen.getByTestId("modal-state")).toHaveTextContent("invite-friends");
    expect(screen.getByTestId("current-location")).toHaveTextContent("/overview");
  });

  it("calls the supplied collapse handler", async () => {
    const user = userEvent.setup();
    const onCollapse = vi.fn();

    renderWithProviders(<DashboardSideBar onCollapse={onCollapse} />, {
      route: "/overview",
      auth: true,
    });

    await user.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(onCollapse).toHaveBeenCalledTimes(1);
  });
});
