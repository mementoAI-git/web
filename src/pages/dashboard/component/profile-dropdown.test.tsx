import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test";
import { ProfileDropdown } from "./profile-dropdown";
import { setLayoutMode } from "@/hooks/use-layout-mode";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe("ProfileDropdown", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  it("renders trigger avatar with full rounding", () => {
    renderWithProviders(<ProfileDropdown />, { auth: true });
    const avatar = document.querySelector(".user-avatar");
    expect(avatar).toBeTruthy();
    expect(avatar).toHaveClass("!rounded-full");
  });

  it("shows plan label under the name when subscription is loaded", async () => {
    renderWithProviders(<ProfileDropdown />, { auth: true });
    const trigger = await screen.findByRole("button", { name: /user/i });
    expect(within(trigger).getByText("Free")).toBeInTheDocument();
  });

  it("lets the sidebar trigger and account name fill the available width", async () => {
    renderWithProviders(<ProfileDropdown />, { auth: true });

    const trigger = await screen.findByRole("button", { name: /user/i });
    expect(trigger).toHaveClass("w-full");

    const accountRow = trigger.querySelector(
      ".flex.min-w-0.flex-1.items-center.gap-2",
    );
    expect(accountRow).toHaveClass("w-full");

    expect(within(trigger).getByText("User")).toHaveClass("w-full");
  });

  it("opens menu and exposes Contact us, social links, and settings actions", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProfileDropdown />, { auth: true });

    const trigger = screen.getByRole("button", { name: /user/i });
    await user.click(trigger);

    const menu = await screen.findByRole("menu");
    expect(menu).toBeInTheDocument();

    const contact = menu.querySelector('a[href="https://www.mymemento.io/contact/"]');
    expect(contact).toBeTruthy();
    expect(contact).toHaveAttribute("target", "_blank");

    expect(
      menu.querySelector('a[href="https://x.com/MementoAI"]'),
    ).toBeTruthy();
    expect(
      menu.querySelector('a[href="https://discord.gg/RzR7xJSwYg"]'),
    ).toBeTruthy();

    await user.click(screen.getByRole("menuitem", { name: /^settings$/i }));
    expect(mockNavigate).toHaveBeenCalledWith("/settings");
  });

  it("keeps theme selection in the navbar instead of an account submenu", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProfileDropdown />, { auth: true });
    await user.click(screen.getByRole("button", { name: /user/i }));
    expect(screen.queryByRole("menuitem", { name: "Theme" })).not.toBeInTheDocument();
  });

  it("opens the account menu as a bottom sheet on phones and keeps it open on theme change", async () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    try {
      const user = userEvent.setup();
      renderWithProviders(<ProfileDropdown />, { auth: true });
      await user.click(screen.getByRole("button", { name: /user/i }));
      const sheet = await screen.findByRole("dialog", { name: "Account" });
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      await user.click(within(sheet).getByRole("radio", { name: "Deep sky" }));
      expect(within(sheet).getByRole("radio", { name: "Deep sky" })).toHaveAttribute("aria-checked", "true");
      expect(sheet.querySelector('a[href="https://www.mymemento.io/contact/"]')).toBeTruthy();

      await user.click(within(sheet).getByRole("button", { name: "Settings" }));
      expect(mockNavigate).toHaveBeenCalledWith("/settings");
      expect(screen.queryByRole("dialog", { name: "Account" })).not.toBeInTheDocument();
    } finally {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
    }
  });

  it("uses compact account menu spacing and label typography", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProfileDropdown />, { auth: true });

    await user.click(screen.getByRole("button", { name: /user/i }));
    const menu = await screen.findByRole("menu");
    expect(menu).toHaveAttribute("aria-label", "Account menu");

    expect(menu).toHaveClass("gap-0");

    const settingsItem = screen.getByRole("menuitem", { name: /^settings$/i });
    expect(settingsItem).toHaveClass("min-h-8", "py-0.5");
    const label = settingsItem.querySelector("span.flex-1.text-left");
    expect(label).toBeTruthy();
    expect(label).toHaveClass("text-[13px]");
    expect(label).toHaveTextContent("Settings");
  });

  it("in Swift, shows who you are, pictures for appearance and layout, and Log out last", async () => {
    setLayoutMode("swift");
    try {
      const user = userEvent.setup();
      renderWithProviders(<ProfileDropdown variant="avatar" />, { auth: true });
      await user.click(screen.getByRole("button", { name: "Account menu" }));
      const menu = await screen.findByRole("menu");

      expect(within(menu).getAllByRole("menuitemradio").map((item) => item.textContent)).toEqual([
        "Light sky", "Dark", "Deep sky", "System", "Swift", "New",
      ]);
      expect(within(menu).getByRole("menuitemradio", { name: "Swift" })).toHaveAttribute("aria-checked", "true");
      // Picking a theme keeps the menu open.
      await user.click(within(menu).getByRole("menuitemradio", { name: "Dark" }));
      expect(screen.getByRole("menu")).toBeInTheDocument();

      const items = within(menu).getAllByRole("menuitem");
      expect(items.at(-1)).toHaveTextContent("Log out");
      expect(within(menu).getByRole("menuitem", { name: "Invite friends" })).toBeInTheDocument();
      // The profile card opens Settings, so there is no Settings row.
      expect(within(menu).queryByRole("menuitem", { name: "Settings" })).not.toBeInTheDocument();
      expect(menu.querySelector('a[href="https://www.mymemento.io/contact/"]')).toHaveTextContent("Contact us");

      // Discord and X sit in a side panel under Join the community.
      expect(menu.querySelector('a[href="https://x.com/MementoAI"]')).toBeNull();
      await user.click(within(menu).getByRole("menuitem", { name: "Join the community" }));
      const community = await screen.findByRole("menu", { name: "Join the community" });
      expect(community.querySelector('a[href="https://discord.gg/RzR7xJSwYg"]')).toHaveTextContent("Join us on Discord");
      expect(community.querySelector('a[href="https://x.com/MementoAI"]')).toHaveTextContent("Follow us on X");
    } finally {
      setLayoutMode("new");
    }
  });
});
