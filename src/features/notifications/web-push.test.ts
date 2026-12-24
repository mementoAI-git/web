import { del, get, put } from "@/api/mutations";
import { browserPushState, turnOffBrowserPush, turnOnBrowserPush } from "./web-push";
import { PUSH_INSTALLATION_KEY, forgetBrowserPush } from "./web-push-installation";

vi.mock("@/api/mutations", () => ({ get: vi.fn(), put: vi.fn(), del: vi.fn() }));

const subscription = { endpoint: "https://push.example/abc", unsubscribe: vi.fn(), toJSON: () => ({ endpoint: "https://push.example/abc", keys: { p256dh: "p", auth: "a" } }) };
const pushManager = { getSubscription: vi.fn(), subscribe: vi.fn() };
const registration = { pushManager };

function setBrowser(permission: NotificationPermission, request: NotificationPermission = permission) {
  Object.defineProperty(window, "Notification", { configurable: true, value: { permission, requestPermission: vi.fn().mockResolvedValue(request) } });
  Object.defineProperty(window, "PushManager", { configurable: true, value: function PushManager() {} });
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { register: vi.fn().mockResolvedValue(registration), getRegistration: vi.fn().mockResolvedValue(registration), ready: Promise.resolve(registration) },
  });
}

describe("browser notifications", () => {
  beforeEach(() => {
    vi.mocked(get).mockResolvedValue({ data: { public_key: "BAAA" } });
    vi.mocked(put).mockResolvedValue({ data: {} });
    vi.mocked(del).mockResolvedValue({ data: {} });
    pushManager.getSubscription.mockResolvedValue(null);
    pushManager.subscribe.mockResolvedValue(subscription);
  });
  afterEach(() => {
    window.localStorage.removeItem(PUSH_INSTALLATION_KEY);
    vi.clearAllMocks();
  });

  it("says when the browser can't show them", async () => {
    Object.defineProperty(window, "PushManager", { configurable: true, value: undefined });
    // @ts-expect-error the browser has no PushManager
    delete window.PushManager;
    expect(await browserPushState()).toBe("unsupported");
  });

  it("asks permission, subscribes with the server's key and registers this browser", async () => {
    setBrowser("default", "granted");
    expect(await turnOnBrowserPush()).toBe("on");
    expect(pushManager.subscribe).toHaveBeenCalledWith(expect.objectContaining({ userVisibleOnly: true, applicationServerKey: expect.any(Uint8Array) }));
    const id = window.localStorage.getItem(PUSH_INSTALLATION_KEY);
    expect(id).toMatch(/^web-/);
    expect(put).toHaveBeenCalledWith(`/push-devices/${id}`, { platform: "web", push_token: JSON.stringify(subscription) });
  });

  it("stops when permission is refused", async () => {
    setBrowser("default", "denied");
    expect(await turnOnBrowserPush()).toBe("denied");
    expect(put).not.toHaveBeenCalled();
  });

  it("turns off: the server forgets this browser and the subscription ends", async () => {
    setBrowser("granted");
    window.localStorage.setItem(PUSH_INSTALLATION_KEY, "web-1");
    pushManager.getSubscription.mockResolvedValue(subscription);
    expect(await browserPushState()).toBe("on");
    expect(await turnOffBrowserPush()).toBe("off");
    expect(del).toHaveBeenCalledWith("/push-devices/web-1");
    expect(subscription.unsubscribe).toHaveBeenCalled();
  });

  it("forgets this browser on sign out", async () => {
    setBrowser("granted");
    window.localStorage.setItem(PUSH_INSTALLATION_KEY, "web-1");
    pushManager.getSubscription.mockResolvedValue(subscription);
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));
    await forgetBrowserPush("https://api.example", { Authorization: "Bearer t" });
    expect(fetchMock).toHaveBeenCalledWith("https://api.example/push-devices/web-1", { method: "DELETE", headers: { Authorization: "Bearer t" } });
    expect(subscription.unsubscribe).toHaveBeenCalled();
    expect(window.localStorage.getItem(PUSH_INSTALLATION_KEY)).toBeNull();
    fetchMock.mockRestore();
  });
});
