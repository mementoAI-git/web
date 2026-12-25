import { describe, it, expect, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Outlet, Routes, Route, useLocation } from "react-router-dom";
import { renderWithProviders } from "@/test";
import SettingsPage from "./index";

const lingo = vi.hoisted(() => ({ locale: "en", setLocale: vi.fn() }));
vi.mock("@lingo.dev/compiler/react", () => ({ useLingoContext: () => lingo }));
import { SIDEBAR_ICONS_STORAGE_KEY, setEmojiSidebarIcons } from "@/hooks/use-sidebar-icons";
import { setLayoutMode } from "@/hooks/use-layout-mode";

const flags = vi.hoisted(() => ({ billing: true }));
vi.mock("@/contexts/feature-flags", () => ({
  useFeatureFlags: () => ({ canUse: (key: string) => key !== "settings.billing_tab" || flags.billing }),
}));

function Location() {
  return <output data-testid="location">{useLocation().pathname}</output>;
}

function renderSettings(route: string) {
  return renderWithProviders(
    <>
      <Routes>
        <Route element={<Outlet />}>
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/:tab" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={null} />
      </Routes>
      <Location />
    </>,
    { route, auth: true },
  );
}

describe("SettingsPage", () => {
  it("shows the overview with a link to every section", async () => {
    renderSettings("/settings");
    const heading = screen.getByRole("heading", { level: 1, name: "Settings" });
    // The page names itself, so the top bar's title waits until this scrolls away.
    expect(heading).toHaveAttribute("data-page-title", "page");
    expect(heading).not.toHaveClass("sr-only");
    for (const [name, href] of [
      ["Profile", "/settings/general"],
      ["Security", "/settings/security"],
      ["People & Groups", "/settings/beneficiary"],
      ["Privacy & Account", "/settings/privacy"],
      ["Community", "/settings/community"],
      ["Usage and plan", "/settings/billing"],
    ])
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
  });

  it("lists our social accounts and Contact us on the Community page", () => {
    renderSettings("/settings/community");
    for (const [name, href] of [
      ["Discord", "https://discord.gg/RzR7xJSwYg"],
      ["X", "https://x.com/MementoAI"],
      ["LinkedIn", "https://www.linkedin.com/company/memento-ai/"],
      ["Facebook", "https://facebook.com/people/Memento-AI/61567679645641/"],
    ]) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveAttribute("target", "_blank");
    }
    expect(screen.getByRole("button", { name: "Contact us" })).toBeInTheDocument();
  });

  it("offers English and Spanish on the Preferences page, each named in itself", async () => {
    // jsdom lacks what the dropdown uses to follow the pointer and scroll to the chosen item.
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.releasePointerCapture ??= () => {};
    Element.prototype.scrollIntoView ??= () => {};
    const user = userEvent.setup();
    renderSettings("/settings/preferences");
    const picker = await screen.findByRole("combobox", { name: "Language" });
    expect(picker).toHaveTextContent("English");
    await user.click(picker);
    await user.click(await screen.findByRole("option", { name: "Español" }));
    expect(lingo.setLocale).toHaveBeenCalledWith("es");
  });

  it("switches the sidebar to emoji icons and back on the Preferences page", async () => {
    const user = userEvent.setup();
    renderSettings("/settings/preferences");
    const toggle = await screen.findByRole("switch", { name: /Emoji sidebar icons/ });
    expect(toggle).not.toBeChecked();
    await user.click(toggle);
    expect(toggle).toBeChecked();
    expect(window.localStorage.getItem(SIDEBAR_ICONS_STORAGE_KEY)).toBe("emoji");
    await user.click(screen.getByText("Emoji sidebar icons"));
    expect(toggle).not.toBeChecked();
    expect(window.localStorage.getItem(SIDEBAR_ICONS_STORAGE_KEY)).toBeNull();
    setEmojiSidebarIcons(false);
  });

  it("links to Preferences in every layout, leaving the sidebar icon switch out of Swift", async () => {
    setLayoutMode("swift");
    try {
      renderSettings("/settings");
      expect(await screen.findByRole("link", { name: /Preferences/ })).toHaveAttribute("href", "/settings/preferences");
    } finally {
      setLayoutMode("new");
    }
    setLayoutMode("swift");
    try {
      renderSettings("/settings/preferences");
      expect(await screen.findByRole("heading", { name: "Preferences" })).toBeInTheDocument();
      expect(screen.queryByRole("switch", { name: /Emoji sidebar icons/ })).not.toBeInTheDocument();
    } finally {
      setLayoutMode("new");
    }
  });

  it("hides billing when the feature is unavailable", () => {
    flags.billing = false;
    renderSettings("/settings");
    expect(screen.queryByRole("link", { name: /Usage and plan/ })).not.toBeInTheDocument();
    flags.billing = true;
  });

  it("opens a section and returns to the overview", async () => {
    const user = userEvent.setup();
    renderSettings("/settings");
    await user.click(screen.getByRole("link", { name: "Security" }));
    expect(await screen.findByRole("heading", { name: "Security" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Back to settings" }));
    expect(screen.getByTestId("location")).toHaveTextContent("/settings");
    expect(screen.getByRole("link", { name: "Security" })).toBeInTheDocument();
  });

  it("supports deep links to a section", async () => {
    renderSettings("/settings/general");
    expect(await screen.findByRole("region", { name: "About me" })).toBeInTheDocument();
  });

  it("redirects an unknown section to the overview", async () => {
    renderSettings("/settings/not-a-tab");
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/settings"));
    expect(screen.getByRole("link", { name: "Security" })).toBeInTheDocument();
  });

});
