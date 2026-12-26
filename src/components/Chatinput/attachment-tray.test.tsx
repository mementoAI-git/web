import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test";
import Chatinput from "./index";

const upload = vi.hoisted(() => ({
  files: [] as unknown[],
  handleUpload: vi.fn(),
  setFiles: vi.fn(),
  cancelUpload: vi.fn(),
  retryUpload: vi.fn(),
}));
vi.mock("@/hooks/use-file-upload", () => ({ default: () => upload }));
const modal = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("@/hooks/use-modal", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/hooks/use-modal")>()),
  useModal: () => ({ push: modal.push, open: vi.fn(), close: vi.fn(), state: [] }),
}));
const fetcher = vi.hoisted(() => ({ deleteFetcher: vi.fn(() => Promise.resolve()) }));
vi.mock("@/api/fetcher", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/fetcher")>()),
  deleteFetcher: fetcher.deleteFetcher,
}));

const photo = (name: string) => new File(["x"], name, { type: "image/png" });

beforeEach(() => {
  vi.clearAllMocks();
  upload.files = [];
});

it("removes a file that is still uploading at once and cancels its upload", async () => {
  const user = userEvent.setup();
  upload.files = [{ id: "pending", progress: 40, file: photo("beach.png"), base64: "blob:beach" }];
  renderWithProviders(<Chatinput onSend={vi.fn()} />);
  await user.click(screen.getByRole("button", { name: "Remove attachment" }));
  expect(upload.cancelUpload).toHaveBeenCalledWith("pending");
  const update = upload.setFiles.mock.calls[0][0] as (prev: unknown[]) => unknown[];
  expect(update(upload.files)).toEqual([]);
  expect(fetcher.deleteFetcher).not.toHaveBeenCalled();
});

it("deletes a finished upload in the background when removed", async () => {
  const user = userEvent.setup();
  upload.files = [{ id: "done", progress: 100, file: photo("beach.png"), uploadedFile: { _id: "f1", name: "stored.png", url: "https://x/stored.png", type: "image/png" } }];
  renderWithProviders(<Chatinput onSend={vi.fn()} />);
  await user.click(screen.getByRole("button", { name: "Remove attachment" }));
  expect(fetcher.deleteFetcher).toHaveBeenCalledWith(expect.stringContaining("stored.png"));
  expect(upload.cancelUpload).not.toHaveBeenCalled();
});

it("opens any tile to view it, with the others alongside", async () => {
  const user = userEvent.setup();
  upload.files = [
    { id: "a", progress: 100, file: photo("a.png"), uploadedFile: { _id: "f1", name: "a.png", url: "https://x/a.png", type: "image/png" } },
    { id: "b", progress: 30, file: photo("b.png"), base64: "blob:b" },
  ];
  renderWithProviders(<Chatinput onSend={vi.fn()} />);
  await user.click(screen.getByRole("button", { name: "View b.png" }));
  expect(modal.push).toHaveBeenCalledWith("file-preview", expect.objectContaining({
    startIndex: 1,
    files: [expect.objectContaining({ _id: "f1" }), expect.objectContaining({ url: "blob:b", name: "b.png" })],
  }));
});

it("keeps a failed upload with Retry", async () => {
  const user = userEvent.setup();
  const failed = { id: "bad", progress: 20, file: photo("bad.png"), base64: "blob:bad", uploadFailed: true };
  upload.files = [failed];
  renderWithProviders(<Chatinput onSend={vi.fn()} />);
  expect(screen.queryByRole("button", { name: "View bad.png" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Retry bad.png" }));
  expect(upload.retryUpload).toHaveBeenCalledWith(failed);
});

it("attaches every file dropped or pasted, not only the first image", () => {
  renderWithProviders(<Chatinput onSend={vi.fn()} />);
  const surface = screen.getByTestId("chat-composer-surface");
  fireEvent.drop(surface, { dataTransfer: { files: [photo("one.png"), photo("two.png")], types: ["Files"] } });
  expect(upload.handleUpload).toHaveBeenCalledTimes(2);
  fireEvent.paste(within(surface).getByPlaceholderText("Type text here..."), {
    clipboardData: { files: [photo("three.png"), new File(["%PDF"], "notes.pdf", { type: "application/pdf" })] },
  });
  expect(upload.handleUpload).toHaveBeenCalledTimes(4);
});
