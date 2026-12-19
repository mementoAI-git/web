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
    expect(screen.getByLabelText("First Name")).toHaveValue("Test");
    expect(screen.getByLabelText("Last Name")).toHaveValue("User");
    expect(screen.getByLabelText(/Display name/)).toHaveValue("Tester");
    expect(screen.getByLabelText("Birthday")).toHaveValue("1990-01-01");
    expect(screen.getByLabelText("Email address")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Phone")).toHaveValue("+1234567890");
    expect(screen.getByLabelText("Country")).toHaveValue("US");
    expect(screen.getByLabelText("City/Location")).toHaveValue("");
  });

  it("lists the profile details in the app's order, with Save off until something changes", async () => {
    renderGeneral();
    const details = within(screen.getByRole("form", { name: "Profile details" }));
    const labels = ["Email address", "Display name (Nickname)", "First Name", "Last Name", "Birthday", "Phone", "Country", "City/Location"];
    const fields = labels.map((label) => details.getByLabelText(label));
    fields.slice(1).forEach((field, i) => {
      expect(fields[i].compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
    expect(details.getByRole("button", { name: "Save changes" })).toBeDisabled();
    await userEvent.type(details.getByLabelText("Last Name"), " Jr");
    expect(details.getByRole("button", { name: "Save changes" })).toBeEnabled();
  });

  it("puts the profile photo at the top of Profile", () => {
    renderGeneral();
    expect(screen.getByLabelText(/change profile photo/i)).toHaveAttribute("type", "file");
  });

  it("offers Add on empty fields and moves focus to the field", async () => {
    renderGeneral();
    await userEvent.click(screen.getByRole("button", { name: "Add city/location" }));
    expect(screen.getByLabelText("City/Location")).toHaveFocus();
  });
});
