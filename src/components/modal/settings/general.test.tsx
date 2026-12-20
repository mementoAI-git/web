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

  it("shows About me above the editable profile fields", () => {
    renderGeneral();
    expect(screen.getByRole("heading", { name: "About me" })).toBeInTheDocument();
    expect(screen.getByLabelText("First name")).toHaveValue("Test");
    expect(screen.getByLabelText("Last name")).toHaveValue("User");
    expect(screen.getByLabelText(/Display name/)).toHaveValue("Tester");
    expect(screen.getByLabelText("Birthday")).toHaveValue("1990-01-01");
    expect(screen.getByLabelText("Email address")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Phone number")).toHaveValue("+1234567890");
    expect(screen.getByLabelText("Country")).toHaveValue("US");
    expect(screen.getByLabelText("City/Location")).toHaveValue("");
  });

  it("saves each profile card on its own", async () => {
    renderGeneral();
    const identity = within(screen.getByRole("form", { name: "Your name and birthday" }));
    const contact = within(screen.getByRole("form", { name: "Your contact details" }));
    expect(identity.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
    await userEvent.type(identity.getByLabelText("Last name"), " Jr");
    expect(identity.getByRole("button", { name: "Save changes" })).toBeEnabled();
    expect(contact.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
  });

  it("shows a placeholder in empty fields instead of an Add button", () => {
    renderGeneral();
    expect(screen.queryByRole("button", { name: "Add city/location" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("City/Location")).toHaveAttribute("placeholder", "e.g. New York, USA");
  });
});
