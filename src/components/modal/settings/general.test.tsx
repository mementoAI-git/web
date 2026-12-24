import { describe, it, expect, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test";
import { mockUser } from "@/test/fixtures";
import General from "./general";

vi.mock("@/hooks/use-store", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/use-store")>();
  return {
    ...actual,
    useStore: () => {
      const base = actual.useStore();
      return { ...base, user: mockUser, hydrated: true };
    },
  };
});

function renderGeneral() {
  renderWithProviders(<General />, { route: "/settings/general", auth: true });
}

describe("General", () => {
  it("links back to the settings overview", () => {
    renderGeneral();
    expect(screen.getByRole("heading", { name: "Profile" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to settings" })).toHaveAttribute("href", "/settings");
  });

  it("shows About me above the grouped profile rows", () => {
    renderGeneral();
    expect(screen.getByRole("region", { name: "About me" })).toBeInTheDocument();
    const personal = within(screen.getByRole("region", { name: "Personal details" }));
    expect(personal.getByRole("button", { name: /^Name/ })).toHaveTextContent("Test User");
    expect(personal.getByRole("button", { name: /^Display name/ })).toHaveTextContent("Tester");
    const contact = within(screen.getByRole("region", { name: "Contact" }));
    expect(contact.getByText(mockUser.email)).toBeInTheDocument();
    expect(contact.getByRole("button", { name: /^Phone/ })).toHaveTextContent("+1234567890");
  });

  it("edits the name in its own sheet", async () => {
    const user = userEvent.setup();
    renderGeneral();
    await user.click(screen.getByRole("button", { name: /^Name/ }));
    expect(await screen.findByLabelText("First name")).toHaveValue("Test");
    expect(screen.getByLabelText("Last name")).toHaveValue("User");
  });

  it("shows a placeholder in an empty city instead of an Add button", () => {
    renderGeneral();
    expect(screen.queryByRole("button", { name: "Add city/location" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("City")).toHaveValue("");
    expect(screen.getByLabelText("City")).toHaveAttribute("placeholder", "Add your city");
  });
});
