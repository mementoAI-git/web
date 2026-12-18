import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { server } from "./mocks/server";

beforeAll(() => server.listen({ onUnhandledRequest: "warn" }));
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
  document.documentElement.classList.remove("dark", "deep-sky", "light-sky");
  document.documentElement.style.removeProperty("color-scheme");
});
afterAll(() => server.close());

// Chat and voice ask for AI consent once per account. Most tests start past that
// point; ai-consent tests use the real gate with `vi.unmock`.
vi.mock("@/features/chat/ai-consent", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/chat/ai-consent")>()),
  ensureAiConsent: vi.fn(async () => true),
  hasAiConsentNow: vi.fn(() => true),
}));
