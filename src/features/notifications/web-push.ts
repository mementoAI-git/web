import endpoint from "@/api/endpoint";
import { del, get, put } from "@/api/mutations";
import { PUSH_INSTALLATION_KEY, storedInstallationId } from "./web-push-installation";

/**
 * Where this browser stands with Memento's notifications.
 * "unsupported": it can't receive them (on iPhone, only once added to the Home Screen).
 * "denied": the person blocked them in the browser; only site settings can undo that.
 */
export type BrowserPushState = "unsupported" | "denied" | "off" | "on";

export function browserPushSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

/** iPhones and iPads only allow web notifications for sites added to the Home Screen. */
export function needsHomeScreen() {
  if (typeof navigator === "undefined") return false;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches;
  return ios && !standalone;
}

function installationId() {
  const stored = storedInstallationId();
  if (stored) return stored;
  const id = `web-${crypto.randomUUID()}`;
  window.localStorage.setItem(PUSH_INSTALLATION_KEY, id);
  return id;
}

/** The server's public key, as the bytes PushManager wants. */
function keyBytes(base64Url: string) {
  const base64 = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

async function existingSubscription() {
  const registration = await navigator.serviceWorker.getRegistration("/sw.js");
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function browserPushState(): Promise<BrowserPushState> {
  if (!browserPushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission !== "granted" || !storedInstallationId()) return "off";
  return (await existingSubscription()) ? "on" : "off";
}

/** Asks the browser's permission, subscribes and tells the server. Returns where things ended up. */
export async function turnOnBrowserPush(): Promise<BrowserPushState> {
  if (!browserPushSupported()) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission === "denied") return "denied";
  if (permission !== "granted") return "off";

  const { data } = await get<{ public_key: string | null }>(endpoint.pushWebKey);
  if (!data?.public_key) throw new Error("Notifications aren’t available right now.");

  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(data.public_key) }));

  await put(endpoint.pushDevice.replace(":installationId", encodeURIComponent(installationId())), {
    platform: "web",
    push_token: JSON.stringify(subscription),
  });
  return "on";
}

export async function turnOffBrowserPush(): Promise<BrowserPushState> {
  const id = storedInstallationId();
  if (id) await del(endpoint.pushDevice.replace(":installationId", encodeURIComponent(id)));
  await (await existingSubscription())?.unsubscribe();
  return "off";
}
