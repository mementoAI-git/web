import { LAYOUT_STORAGE_KEY, layoutOptions, setLayoutMode } from "./use-layout-mode";

describe("layout mode", () => {
  afterEach(() => setLayoutMode("new"));

  it("offers Swift, New and Classic, in that order", () => {
    expect(layoutOptions.map(({ label }) => label)).toEqual(["Swift", "New", "Classic"]);
  });

  it("stores Swift and marks the root element so its sky applies", () => {
    setLayoutMode("swift");
    expect(window.localStorage.getItem(LAYOUT_STORAGE_KEY)).toBe("swift");
    expect(document.documentElement.dataset.layout).toBe("swift");
    setLayoutMode("classic");
    expect(document.documentElement.dataset.layout).toBe("classic");
  });
});
