import { expect, it } from "vitest";
import { swiftChatPanelWidth } from "./swift-chat-layout";

it("fits the settings panel in the room beside the centred chat, up to its full width", () => {
  expect(swiftChatPanelWidth(1440)).toBe(336);
  expect(swiftChatPanelWidth(1280)).toBe(292);
  expect(swiftChatPanelWidth(1920)).toBe(336);
});

it("has no panel when the room beside the chat is too narrow", () => {
  expect(swiftChatPanelWidth(1200)).toBeNull();
  expect(swiftChatPanelWidth(390)).toBeNull();
});
