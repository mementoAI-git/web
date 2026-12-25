import { LAYOUT_STORAGE_KEY, layoutOptions, setLayoutMode } from "./use-layout-mode";
import { SIDEBAR_ICONS_STORAGE_KEY, setEmojiSidebarIcons } from "./use-sidebar-icons";

describe("layout mode", () => {
  afterEach(() => {
    setLayoutMode("new");
    setEmojiSidebarIcons(false);
  });

  it("offers Swift and Classic, in that order", () => {
    expect(layoutOptions.map(({ label }) => label)).toEqual(["Swift", "Classic"]);
  });

  it("moves people who picked the Swift B experiment to Swift, which it became", async () => {
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, "swift-b");
    vi.resetModules();
    const fresh = await import("./use-layout-mode");
    expect(document.documentElement.dataset.layout).toBe("swift");
    fresh.setLayoutMode("new");
  });

  it("stores Swift and marks the root element so its sky applies", () => {
    setLayoutMode("swift");
    expect(window.localStorage.getItem(LAYOUT_STORAGE_KEY)).toBe("swift");
    expect(document.documentElement.dataset.layout).toBe("swift");
    setLayoutMode("new");
    expect(document.documentElement.dataset.layout).toBe("new");
  });

  it("starts in Swift until someone picks Classic", async () => {
    window.localStorage.removeItem(LAYOUT_STORAGE_KEY);
    vi.resetModules();
    const fresh = await import("./use-layout-mode");
    expect(document.documentElement.dataset.layout).toBe("swift");
    fresh.setLayoutMode("new");
  });

  it("moves people from the retired Classic layout to New, keeping its emoji icons", async () => {
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, "classic");
    vi.resetModules();
    const fresh = await import("./use-layout-mode");
    expect(document.documentElement.dataset.layout).toBe("new");
    expect(window.localStorage.getItem(LAYOUT_STORAGE_KEY)).toBe("new");
    expect(window.localStorage.getItem(SIDEBAR_ICONS_STORAGE_KEY)).toBe("emoji");
    fresh.setLayoutMode("new");
  });
});
