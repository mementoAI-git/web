import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { SWRConfig, unstable_serialize } from "swr";
import { unstable_serialize as serializePages } from "swr/infinite";
import { PEOPLE_ENDPOINT, type PeopleResponse } from "@/api/people";
import { SETTINGS_BENEFICIARIES_SWR_KEY } from "@/components/modal/settings/beneficiary&group/beneficiaries-list-swr-key";
import { SubscriptionProvider } from "@/contexts/subscription";
import { ThemeProvider } from "@/contexts/theme";
import { ModalProvider } from "@/hooks/use-modal";
import { initialStates, StoreValueProvider } from "@/hooks/use-store";
import { mockUser } from "@/test/fixtures";
import { ChatSwitcher } from "./chat-switcher";
import { ConnectionChat } from "./connection-chat";
import { ConnectionDetailsDialog } from "./connection-details-dialog";

const people: PeopleResponse = {
  connections: [
    { user_id: "dad", name: "Dad", relationship: "Dad", avatar_url: null, memento_state: "active" },
    { user_id: "sarah", name: "Sarah Mitchell", relationship: "Friend", avatar_url: null, memento_state: "active" },
  ],
  pending: [{ invite_id: "herr", name: "Herr", email: "herr@example.com", relationship: "Friend" }],
};
const sarah = { user_id: "sarah", name: "Sarah Mitchell", avatar_url: null };
const me = { user_id: mockUser._id, name: "Me", avatar_url: null };
const shared = { shared_via: "direct", attachments: [], can_remove: true };
const space = {
  shared_space_id: "s",
  page: 1,
  total: 5,
  has_next_page: false,
  items: [
    { ...shared, source_id: "i1", source_type: "note", contributor: me, original_date: "2026-12-19T10:02:00Z", title: "What was school like for you?", body: "What was school like for you?" },
    { ...shared, source_id: "i2", reactions: { member: "💛" }, source_type: "story", contributor: sarah, original_date: "2026-12-20T09:00:00Z", title: "The summer we drove to Abeokuta", body: "" },
    { ...shared, source_id: "i3", source_type: "note", contributor: sarah, original_date: "2026-12-20T09:01:00Z", title: "Found this while tidying up. Do you remember the car?", body: "Found this while tidying up. Do you remember the car?" },
    { ...shared, source_id: "i4", reactions: { person: "👍" }, source_type: "note", contributor: me, original_date: "2026-12-20T09:20:00Z", title: "Of course! Who was driving?", body: "Of course! Who was driving?" },
    { ...shared, source_id: "i5", source_type: "story", contributor: me, original_date: "2026-12-20T09:30:00Z", title: "Grandma’s kitchen", body: "" },
  ],
};
const reply = { role: "ai", is_voice: false, available: true };
const talk = {
  available: true,
  turns: [
    { ...reply, id: "t1", created_at: "2026-12-19T10:02:10Z", text: "Sarah remembers it as noisy and warm. She walked there with her brother every morning.", citations: [] },
    { ...reply, id: "t2", created_at: "2026-12-20T09:20:10Z", text: "In the story she shared, her uncle drove the whole way.", citations: [{ source_id: "i2", title: "The summer we drove to Abeokuta" }] },
  ],
};
const fallback = {
  [serializePages(() => ["people-space", mockUser._id, "sarah", 1, "All"])]: [space],
  [unstable_serialize(["people-talk", mockUser._id, "sarah"])]: talk,
  [serializePages(() => ["people-space", mockUser._id, "dad", 1, "All"])]: [{ ...space, items: [], total: 0 }],
  [unstable_serialize(["people-talk", mockUser._id, "dad"])]: { available: true, turns: [] },
  [unstable_serialize([PEOPLE_ENDPOINT, mockUser._id])]: people,
  [unstable_serialize(["people-settings", mockUser._id, "dad"])]: { shared_item_count: 8 },
  [unstable_serialize(["people-settings", mockUser._id, "sarah"])]: { shared_item_count: 14 },
  [SETTINGS_BENEFICIARIES_SWR_KEY]: { data: { totalDocs: 1 } },
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <SWRConfig value={{ provider: () => new Map(), fallback, isPaused: () => true }}>
        <StoreValueProvider value={{ ...initialStates, user: mockUser }}>
          <ModalProvider>
            <SubscriptionProvider>
              <MemoryRouter initialEntries={["/chat/thread?people=1"]}>{children}</MemoryRouter>
            </SubscriptionProvider>
          </ModalProvider>
        </StoreValueProvider>
      </SWRConfig>
    </ThemeProvider>
  );
}

const meta: Meta = { title: "Chat/Modals", parameters: { layout: "fullscreen" } };
export default meta;

export const ChatSpaces: StoryObj = { render: () => <Frame><ChatSwitcher /></Frame> };

const noop = () => {};
export const ConnectionDetails: StoryObj = {
  render: () => (
    <Frame>
      <ConnectionDetailsDialog person={people.connections[0]} onClose={noop} onStartVoice={noop} onEdit={noop} onRemove={noop} />
    </Frame>
  ),
};
export const ConnectionConversation: StoryObj = { render: () => <Frame><div className="flex h-dvh"><ConnectionChat personId="sarah" /></div></Frame> };
export const ConnectionStart: StoryObj = { render: () => <Frame><div className="flex h-dvh"><ConnectionChat personId="dad" /></div></Frame> };
