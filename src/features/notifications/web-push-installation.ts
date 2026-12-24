/** This browser's id with the server's push devices; kept so it can be turned off again. */
export const PUSH_INSTALLATION_KEY = "memento:web-push-installation";

export function storedInstallationId(): string | null {
  try {
    return window.localStorage.getItem(PUSH_INSTALLATION_KEY);
  } catch {
    return null;
  }
}

/**
 * On sign out, stops this browser getting the account's notifications: the server forgets
 * it and the browser drops its subscription. Best effort; signing out goes ahead either way.
 */
export async function forgetBrowserPush(baseURL: string, headers: Record<string, string>) {
  const installationId = storedInstallationId();
  if (!installationId) return;
  await Promise.allSettled([
    fetch(`${baseURL}/push-devices/${encodeURIComponent(installationId)}`, { method: "DELETE", headers }),
    navigator.serviceWorker
      ?.getRegistration("/sw.js")
      .then((registration) => registration?.pushManager.getSubscription())
      .then((subscription) => subscription?.unsubscribe()),
  ]);
  try {
    window.localStorage.removeItem(PUSH_INSTALLATION_KEY);
  } catch {
    // Nothing more to tidy.
  }
}
