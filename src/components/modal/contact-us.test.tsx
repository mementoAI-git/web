import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { renderWithProviders } from "@/test";
import { mockUser } from "@/test/fixtures";
import { useModal } from "@/hooks/use-modal";
import Modal from "./index";

vi.mock("pdfjs-dist", () => ({ getDocument: vi.fn(), GlobalWorkerOptions: {}, version: "test" }));

vi.mock("@/hooks/use-store", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/use-store")>();
  return { ...actual, useStore: () => ({ ...actual.useStore(), user: mockUser, hydrated: true }) };
});

function Host() {
  const { open } = useModal();
  return (
    <>
      <button onClick={() => open("contact-us")}>Open contact</button>
      <Modal />
    </>
  );
}

describe("ContactUs", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  async function openDialog() {
    const user = userEvent.setup();
    renderWithProviders(<Host />, { auth: true });
    await user.click(screen.getByRole("button", { name: "Open contact" }));
    await screen.findByRole("dialog", { name: "Contact us" });
    return user;
  }

  it("asks only for the message, with the support email beside it", async () => {
    await openDialog();
    expect(screen.getByRole("textbox", { name: "How can we help?" })).toHaveFocus();
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.queryByText(/We’ll reply to/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "info@mymemento.io" })).toHaveAttribute("href", "mailto:info@mymemento.io");
  });

  it("needs a message before sending", async () => {
    const user = await openDialog();
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please write a message.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the message with the account's name and email to the website's form, then closes", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const success = vi.spyOn(toast, "success");
    const user = await openDialog();
    await user.type(screen.getByRole("textbox", { name: "How can we help?" }), "  Hello team  ");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://www.mymemento.io/api/contact");
    expect(JSON.parse(init.body)).toEqual({ name: "Test User", email: mockUser.email, message: "Hello team" });
    expect(success).toHaveBeenCalledWith("Message sent. We’ll reply by email.");
  });

  it("keeps the draft open when the message isn't confirmed", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: false }), { status: 503 }));
    const failure = vi.spyOn(toast, "error");
    const user = await openDialog();
    const field = screen.getByRole("textbox", { name: "How can we help?" });
    await user.type(field, "Keep me");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(failure).toHaveBeenCalled());
    expect(screen.getByRole("dialog", { name: "Contact us" })).toBeInTheDocument();
    expect(field).toHaveValue("Keep me");
  });
});
