import { screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useLocation } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { renderWithProviders, server } from "@/test";
import { ConversationChromeProvider } from "@/contexts/conversation-chrome";
import Conversation from "./index";
const send = vi.hoisted(() => vi.fn());
vi.mock("swr/mutation", () => ({ default: () => ({ trigger: send, isMutating: false }) }));
vi.mock("@/hooks/use-fetcher", () => ({ default: () => ({ trigger: send, isMutating: false }) }));
vi.mock("@/hooks/use-intersection-observer", () => ({ default: () => false }));
vi.mock("@/components/memory/sidebar-details", () => ({ default: () => null }));
vi.mock("@/features/enrichment", () => ({ useEnrichmentStats: () => ({ stats: null, deltaToday: 0 }) }));
Object.defineProperty(HTMLElement.prototype, "scrollTo", { value: vi.fn(), writable: true });
function LocationState() { const location = useLocation(); return <output data-testid="state">{JSON.stringify(location.state)}</output>; }
beforeEach(() => send.mockReset());
it("starts a discussion from the full overview draft once, and consumes the navigation state", async () => {
  const text = "An entire reflection.\n\nAnother paragraph.";
  renderWithProviders(<ConversationChromeProvider><Conversation id="new" /><LocationState /></ConversationChromeProvider>, {
    auth: true, routerProps: { initialEntries: [{ pathname: "/chat/new", state: { overviewDiscussion: text, keep: true } }] },
  });
  await waitFor(() => expect(send).toHaveBeenCalledOnce());
  expect(send).toHaveBeenCalledWith({ text });
  await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent('{"keep":true}'));
  expect(await screen.findByText("An entire reflection.", { exact: false }, { timeout: 3000 })).toBeInTheDocument();
});
it("lets Memento open an existing chat without posting anything from the host", async () => {
  server.use(http.get("http://localhost:3000/api/memories/host-chat", () => HttpResponse.json({ data: { _id: "host-chat", title: "Chat", tags: [], attachments: [] } })));
  send.mockImplementation(async (payload?: { onChunk?: (chunk: string) => void }) => { payload?.onChunk?.("Here is what I found about your roots."); });
  renderWithProviders(<ConversationChromeProvider><Conversation id="host-chat" /><LocationState /></ConversationChromeProvider>, {
    auth: true,
    routerProps: { initialEntries: [{ pathname: "/chat/host-chat", state: { chatOpener: { kind: "field", field: "heritage_roots" }, overviewDiscussion: "I’d like to reflect on heritage.", keep: true } }] },
  });
  const prompts = () => send.mock.calls.filter(([arg]) => arg?.memory);
  await waitFor(() => expect(prompts()).toHaveLength(1));
  const request = prompts()[0][0];
  expect(request).toMatchObject({ memory: "host-chat", opener: { kind: "field", field: "heritage_roots" } });
  expect(request).not.toHaveProperty("text");
  await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent('{"keep":true}'));
  expect(await screen.findByText("Here is what I found about your roots.", { exact: false }, { timeout: 3000 })).toBeInTheDocument();
  expect(screen.queryByText("I’d like to reflect on heritage.")).not.toBeInTheDocument();
});
