import { it, expect } from "vitest";
import { render } from "@testing-library/react";
import { DockArt } from "@/components/swift/dock-art";

it("marks every moving part of the dock art", () => {
  const parts = (place: "overview" | "chat" | "stories" | "topics") => {
    const { container, unmount } = render(<DockArt place={place} />);
    const names = [...container.querySelectorAll("[data-part]")].map((e) => e.getAttribute("data-part"));
    unmount();
    return names;
  };
  expect(parts("overview")).toEqual(["ov-top-right", "ov-left"]);
  expect(parts("chat")).toEqual(["ch-back", "ch-front", "ch-dot", "ch-dot", "ch-dot", "ch-back-top"]);
  expect(parts("stories")).toEqual(["ph-back", "ph-front", "ph-back-top"]);
  expect(parts("topics")).toEqual(["tp-needle"]);
});
