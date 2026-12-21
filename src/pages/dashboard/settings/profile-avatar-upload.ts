import { mutate } from "swr";
import { toast } from "sonner";
import endpoint from "@/api/endpoint";
import { fileUploadFetcher } from "@/api/fetcher";
import { toBase64 } from "@/utility";
import { AUTH_CLEARED_EVENT } from "@/utility/auth-service";

/**
 * The profile photo upload, kept outside React so leaving Settings neither hides
 * it nor loses its result: any page can report it, and Settings picks it up again.
 */
export type AvatarUpload = {
  userId?: string;
  /** Shown instead of the saved photo while uploading, and after it until the profile refreshes. */
  preview?: string;
  /** The saved photo this upload replaces. */
  replacing?: string;
  busy: boolean;
};

const MAX_BYTES = 15 * 1024 * 1024;
/** Long enough for a large photo on a slow connection; a stalled upload still ends in a message. */
const UPLOAD_TIMEOUT_MS = 5 * 60 * 1000;
const TOAST_ID = "profile-photo-upload";

let current: AvatarUpload | null = null;
let controller: AbortController | null = null;
const listeners = new Set<() => void>();

function set(next: AvatarUpload | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

export const readAvatarUpload = () => current;

export function subscribeAvatarUpload(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Closing or reloading the tab is the one thing that still stops an upload, so the browser asks first. */
function warnBeforeUnload(event: BeforeUnloadEvent) {
  event.preventDefault();
}

/** Signing out drops the upload, so it can't reach the next account. */
export function cancelAvatarUpload() {
  controller?.abort();
  controller = null;
  window.removeEventListener("beforeunload", warnBeforeUnload);
  toast.dismiss(TOAST_ID);
  set(null);
}

export async function uploadAvatar(file: File, { userId, replacing }: Pick<AvatarUpload, "userId" | "replacing">): Promise<void> {
  if (current?.busy) return;
  if (!file.type.startsWith("image/") || file.size > MAX_BYTES) {
    toast.error("Choose an image smaller than 15 MB.");
    return;
  }
  const own = new AbortController();
  controller = own;
  toast.dismiss(TOAST_ID);
  set({ userId, replacing, busy: true });
  window.addEventListener("beforeunload", warnBeforeUnload);
  window.addEventListener(AUTH_CLEARED_EVENT, cancelAvatarUpload, { once: true });

  let failure: string | null = null;
  let gated = false;
  try {
    const preview = await toBase64(file);
    if (own.signal.aborted) return;
    set({ userId, replacing, preview, busy: true });
    const result = await fileUploadFetcher(endpoint.uploadPicture, {
      arg: { file, signal: own.signal, quiet: true, timeout: UPLOAD_TIMEOUT_MS },
    });
    if (!result.success) failure = result.message || "Something went wrong.";
    gated = "subscriptionGate" in result;
  } catch {
    failure = "The photo couldn’t be read.";
  }
  if (own.signal.aborted) return;

  controller = null;
  window.removeEventListener("beforeunload", warnBeforeUnload);
  window.removeEventListener(AUTH_CLEARED_EVENT, cancelAvatarUpload);
  if (failure !== null) {
    set(null);
    // The upgrade screen is already open and explains it.
    if (gated) return;
    toast.error("Your profile photo wasn’t uploaded", {
      id: TOAST_ID,
      description: failure,
      // Stays until it's dealt with: they may be busy on another page.
      duration: Infinity,
      action: { label: "Try again", onClick: () => void uploadAvatar(file, { userId, replacing }) },
    });
    return;
  }
  set({ ...current, busy: false });
  // Its own toast: reusing the failure's id would keep that message and its Try again button.
  toast.success("Profile photo updated");
  void mutate(endpoint.profile).catch(() => undefined);
}
