import { act, renderHook } from "@testing-library/react";
import type { ChangeEvent } from "react";
import { AUTH_CLEARED_EVENT } from "@/utility/auth-service";
import { cancelAvatarUpload } from "./profile-avatar-upload";
import { useProfileAvatarUpload } from "./use-profile-avatar-upload";

const mocks = vi.hoisted(() => ({
  upload: vi.fn(), mutate: vi.fn(), toBase64: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), dismiss: vi.fn() },
  avatarUrl: "/old-avatar.png",
}));
vi.mock("@/api/fetcher", () => ({ fileUploadFetcher: mocks.upload }));
vi.mock("swr", () => ({ mutate: mocks.mutate }));
vi.mock("sonner", () => ({ toast: mocks.toast }));
vi.mock("@/hooks/use-store", () => ({ useStore: () => ({ user: { _id: "u1" } }) }));
vi.mock("@/utility/profile-avatar", () => ({ getProfileAvatarUrl: () => mocks.avatarUrl }));
vi.mock("@/utility", () => ({ toBase64: mocks.toBase64 }));

const PREVIEW = "data:image/png;base64,new";
function selection(type = "image/png") {
  return { target: { files: [new File(["image"], "photo.png", { type })], value: "photo.png" } } as unknown as ChangeEvent<HTMLInputElement>;
}
/** An upload that waits to be finished by the test. */
function pendingUpload() {
  let finish!: (result: { success: boolean; message?: string }) => void;
  mocks.upload.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  return (result: { success: boolean; message?: string }) => act(async () => finish(result));
}

beforeEach(() => {
  cancelAvatarUpload();
  vi.clearAllMocks();
  mocks.avatarUrl = "/old-avatar.png";
  mocks.toBase64.mockResolvedValue(PREVIEW);
  mocks.mutate.mockResolvedValue(undefined);
});

it("keeps uploading after leaving the page, shows it on return and reports success", async () => {
  const finish = pendingUpload();
  const first = renderHook(useProfileAvatarUpload);
  await act(async () => { void first.result.current.handleUpload(selection()); });
  first.unmount();

  const second = renderHook(useProfileAvatarUpload);
  expect(second.result.current).toMatchObject({ previewImage: PREVIEW, isMutating: true });
  second.unmount();

  await finish({ success: true });
  expect(mocks.toast.success).toHaveBeenCalledWith("Profile photo updated");
  expect(mocks.mutate).toHaveBeenCalledTimes(1);
});

it("reports a failure after leaving the page, and Try again sends the same photo", async () => {
  const finish = pendingUpload();
  const { result, unmount } = renderHook(useProfileAvatarUpload);
  await act(async () => { void result.current.handleUpload(selection()); });
  unmount();
  await finish({ success: false, message: "You’re offline." });

  expect(mocks.toast.error).toHaveBeenCalledTimes(1);
  const [, options] = mocks.toast.error.mock.calls[0];
  expect(options).toMatchObject({ description: "You’re offline.", action: { label: "Try again" } });

  mocks.upload.mockResolvedValueOnce({ success: true });
  await act(async () => options.action.onClick());
  expect(mocks.upload).toHaveBeenCalledTimes(2);
  expect(mocks.upload.mock.calls[1][1].arg.file).toBe(mocks.upload.mock.calls[0][1].arg.file);
  expect(mocks.toast.success).toHaveBeenCalledWith("Profile photo updated");
});

it("restores the saved photo after a failure and allows choosing the same file again", async () => {
  mocks.upload.mockResolvedValue({ success: false });
  const { result } = renderHook(useProfileAvatarUpload);
  const event = selection();
  await act(() => result.current.handleUpload(event));
  expect(result.current).toMatchObject({ previewImage: "/old-avatar.png", isMutating: false });
  expect(event.target.value).toBe("");
  expect(mocks.mutate).not.toHaveBeenCalled();
});

it("allows one upload at a time and catches an unreadable photo", async () => {
  let reject!: (error: Error) => void;
  mocks.toBase64.mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }));
  const { result } = renderHook(useProfileAvatarUpload);
  let pending!: Promise<void>;
  act(() => { pending = result.current.handleUpload(selection()); });
  expect(result.current.isMutating).toBe(true);
  await act(() => result.current.handleUpload(selection()));
  expect(mocks.toBase64).toHaveBeenCalledTimes(1);
  await act(async () => { reject(new Error("decode failed")); await pending; });
  expect(result.current).toMatchObject({ previewImage: "/old-avatar.png", isMutating: false });
  expect(mocks.toast.error).toHaveBeenCalledTimes(1);
});

it("rejects non-images, and keeps the new photo until the profile brings its own", async () => {
  const { result, rerender } = renderHook(useProfileAvatarUpload);
  await act(() => result.current.handleUpload(selection("text/plain")));
  expect(mocks.upload).not.toHaveBeenCalled();
  mocks.upload.mockResolvedValue({ success: true });
  mocks.mutate.mockRejectedValue(new Error("offline"));
  await act(() => result.current.handleUpload(selection()));
  expect(result.current).toMatchObject({ previewImage: PREVIEW, isMutating: false });
  mocks.avatarUrl = "/new-avatar.png";
  rerender();
  expect(result.current.previewImage).toBe("/new-avatar.png");
});

it("leaves a plan limit to the upgrade screen", async () => {
  mocks.upload.mockResolvedValue({ success: false, message: "Upgrade", subscriptionGate: true });
  const { result } = renderHook(useProfileAvatarUpload);
  await act(() => result.current.handleUpload(selection()));
  expect(result.current.isMutating).toBe(false);
  expect(mocks.toast.error).not.toHaveBeenCalled();
});

it("warns before the tab closes mid-upload, and signing out cancels quietly", async () => {
  const finish = pendingUpload();
  const { result } = renderHook(useProfileAvatarUpload);
  await act(async () => { void result.current.handleUpload(selection()); });
  const leave = () => window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
  expect(leave()).toBe(false);

  act(() => { window.dispatchEvent(new Event(AUTH_CLEARED_EVENT)); });
  expect(mocks.upload.mock.calls[0][1].arg.signal.aborted).toBe(true);
  expect(leave()).toBe(true);
  await finish({ success: false });
  expect(mocks.toast.error).not.toHaveBeenCalled();
  expect(result.current).toMatchObject({ previewImage: "/old-avatar.png", isMutating: false });
});
