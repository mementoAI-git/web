import { useState } from "react";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { renderWithProviders } from "@/test";
import { mockUser } from "@/test/fixtures";
import { server } from "@/test/mocks/server";
import { initialStates, StoreValueProvider } from "@/hooks/use-store";
import { GeneralProfileForm } from "./general-profile-form";

const contact = () => within(screen.getByRole("form", { name: "Your contact details" }));
const identity = () => within(screen.getByRole("form", { name: "Your name and birthday" }));

function Harness() {
  const [user, setUser] = useState(mockUser);
  return (
    <StoreValueProvider value={{ ...initialStates, user, setUser }}>
      <GeneralProfileForm />
      <button
        onClick={() =>
          setUser((current) => ({ ...current, first_name: "Refreshed" }))
        }
      >
        Refresh profile
      </button>
      <output aria-label="Saved display name">{user.nickname}</output>
    </StoreValueProvider>
  );
}

describe("inline profile editing", () => {
  it("saves only trimmed changes and updates the visible profile without a modal", async () => {
    const submitted = vi.fn();
    server.use(
      http.put("*/users/profile", async ({ request }) => {
        submitted(await request.json());
        return HttpResponse.json({ success: true, message: "Profile updated" });
      }),
    );
    renderWithProviders(<Harness />, { auth: true });
    const user = userEvent.setup();
    // Nothing to save yet, so no Save button.
    expect(identity().queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toHaveAttribute("readonly");
    await user.clear(screen.getByLabelText(/^Display name/));
    await user.type(screen.getByLabelText(/^Display name/), "  New name  ");
    await user.click(identity().getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(submitted).toHaveBeenCalledWith({ nickname: "New name" }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("Saved display name")).toHaveTextContent(
        "New name",
      ),
    );
    expect(screen.getByLabelText(/^Display name/)).toHaveValue("New name");
    await waitFor(() =>
      expect(identity().queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps drafts after a failed save and allows retry", async () => {
    let requests = 0;
    server.use(
      http.put("*/users/profile", () => {
        requests += 1;
        return HttpResponse.json(
          requests === 1
            ? { success: false, message: "Please try again later" }
            : { success: true },
        );
      }),
    );
    renderWithProviders(<Harness />, { auth: true });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("City/Location"), "Lagos");
    await user.click(contact().getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please try again later",
    );
    expect(screen.getByLabelText("City/Location")).toHaveValue("Lagos");
    await user.click(contact().getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    );
    expect(screen.getByLabelText("City/Location")).toHaveValue("Lagos");
    expect(requests).toBe(2);
  });

  it("preserves dirty fields when the profile refreshes and ignores whitespace-only changes", async () => {
    renderWithProviders(<Harness />, { auth: true });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^Display name/), " ");
    expect(identity().queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
    await user.clear(screen.getByLabelText(/^Display name/));
    await user.type(screen.getByLabelText(/^Display name/), "Draft nickname");
    await user.click(screen.getByRole("button", { name: "Refresh profile" }));
    expect(screen.getByLabelText(/^Display name/)).toHaveValue("Draft nickname");
    expect(screen.getByLabelText("First name")).toHaveValue("Refreshed");
  });

  it("supports clearing optional fields, including birthday", async () => {
    const submitted = vi.fn();
    server.use(
      http.put("*/users/profile", async ({ request }) => {
        submitted(await request.json());
        return HttpResponse.json({ success: true });
      }),
    );
    renderWithProviders(<Harness />, { auth: true });
    const user = userEvent.setup();
    fireEvent.change(screen.getByLabelText("Birthday"), {
      target: { value: "" },
    });
    await user.click(identity().getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(submitted).toHaveBeenCalledWith({ dob: "" }));
    await user.clear(screen.getByLabelText("Phone number"));
    await user.click(contact().getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(submitted).toHaveBeenCalledWith({ phone_number: "" }),
    );
  });

  it("saves first name, last name and country as their own fields", async () => {
    const submitted = vi.fn();
    server.use(
      http.put("*/users/profile", async ({ request }) => {
        submitted(await request.json());
        return HttpResponse.json({ success: true });
      }),
    );
    renderWithProviders(<Harness />, { auth: true });
    const user = userEvent.setup();
    await user.clear(screen.getByLabelText("First name"));
    await user.type(screen.getByLabelText("First name"), "Ada");
    await user.clear(screen.getByLabelText("Last name"));
    await user.type(screen.getByLabelText("Last name"), "King Lovelace");
    await user.click(identity().getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(submitted).toHaveBeenCalledWith({ first_name: "Ada", last_name: "King Lovelace" }),
    );
    await user.selectOptions(screen.getByLabelText("Country"), "Nigeria");
    await user.click(contact().getByRole("button", { name: "Save changes" }));
    // Choosing a country also moves the phone number under that country's code.
    await waitFor(() =>
      expect(submitted).toHaveBeenCalledWith(expect.objectContaining({ country: "Nigeria" })),
    );
  });

  it("picks the phone country by flag and saves the number internationally", async () => {
    const submitted = vi.fn();
    server.use(
      http.put("*/users/profile", async ({ request }) => {
        submitted(await request.json());
        return HttpResponse.json({ success: true });
      }),
    );
    renderWithProviders(<Harness />, { auth: true });
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText(/^(Phone country|Choose phone country)/), "NG");
    await user.clear(screen.getByLabelText("Phone number"));
    await user.type(screen.getByLabelText("Phone number"), "07064463371");
    expect(screen.getByLabelText("Phone number")).toHaveValue("0706 446 3371");
    expect(screen.getByLabelText("Phone country, Nigeria")).toBeInTheDocument();
    await user.click(contact().getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(submitted).toHaveBeenCalledWith({ phone_number: "+234 706 446 3371" }),
    );
  });

  it("switches the phone's country when a Country is chosen", async () => {
    const submitted = vi.fn();
    server.use(
      http.put("*/users/profile", async ({ request }) => {
        submitted(await request.json());
        return HttpResponse.json({ success: true });
      }),
    );
    renderWithProviders(<Harness />, { auth: true });
    const user = userEvent.setup();
    await user.clear(screen.getByLabelText("Phone number"));
    await user.type(screen.getByLabelText("Phone number"), "07064463371");
    await user.selectOptions(screen.getByLabelText("Country"), "Nigeria");
    expect(screen.getByLabelText("Phone country, Nigeria")).toBeInTheDocument();
    await user.click(contact().getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(submitted).toHaveBeenCalledWith({
        phone_number: "+234 706 446 3371",
        country: "Nigeria",
      }),
    );
  });

  it("cancel drops unsaved edits", async () => {
    renderWithProviders(<Harness />, { auth: true });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("City/Location"), "Lagos");
    await user.click(contact().getByRole("button", { name: "Cancel" }));
    expect(screen.getByLabelText("City/Location")).toHaveValue(mockUser.location ?? "");
    expect(contact().queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
  });

  it("does not allow saving an empty first name", async () => {
    renderWithProviders(<Harness />, { auth: true });
    const user = userEvent.setup();
    await user.clear(screen.getByLabelText("First name"));
    expect(identity().getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("locks fields and prevents duplicate submissions while saving", async () => {
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    const submitted = vi.fn();
    server.use(
      http.put("*/users/profile", async () => {
        submitted();
        await pending;
        return HttpResponse.json({ success: true });
      }),
    );
    renderWithProviders(<Harness />, { auth: true });
    fireEvent.change(screen.getByLabelText("City/Location"), {
      target: { value: "Lagos" },
    });
    const form = screen.getByRole("form", { name: "Your contact details" });
    fireEvent.submit(form);
    fireEvent.submit(form);
    await waitFor(() => expect(submitted).toHaveBeenCalledTimes(1));
    expect(screen.getByLabelText("City/Location")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
    release();
    await waitFor(() =>
      expect(screen.getByLabelText("City/Location")).toBeEnabled(),
    );
    expect(submitted).toHaveBeenCalledTimes(1);
  });
});
