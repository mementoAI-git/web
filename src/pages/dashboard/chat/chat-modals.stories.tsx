import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { SWRConfig, unstable_serialize } from "swr";
import { PEOPLE_ENDPOINT, type PeopleResponse } from "@/api/people";
import { SETTINGS_BENEFICIARIES_SWR_KEY } from "@/components/modal/settings/beneficiary&group/beneficiaries-list-swr-key";
import { SubscriptionProvider } from "@/contexts/subscription";
import { ThemeProvider } from "@/contexts/theme";
import { DigitalMindDialog } from "@/features/chat/digital-mind-dialog";
import { ModalProvider } from "@/hooks/use-modal";
import { initialStates, StoreValueProvider } from "@/hooks/use-store";
import { mockUser } from "@/test/fixtures";
import { ChatSwitcher } from "./chat-switcher";
import { ConnectionDetailsDialog } from "./connection-details-dialog";

const people: PeopleResponse = {
  connections: [
    { user_id: "dad", name: "Dad", relationship: "Dad", avatar_url: null, memento_state: "active" },
    { user_id: "sarah", name: "Sarah Mitchell", relationship: "Friend", avatar_url: null, memento_state: "active" },
  ],
  pending: [{ invite_id: "herr", name: "Herr", email: "herr@example.com", relationship: "Friend" }],
};
const fallback = {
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
export const CustomizeMemento: StoryObj = { render: () => <Frame><DigitalMindDialog onClose={() => {}} /></Frame> };

const noop = () => {};
export const ConnectionDetails: StoryObj = {
  render: () => (
    <Frame>
      <ConnectionDetailsDialog person={people.connections[0]} onClose={noop} onStartVoice={noop} onEdit={noop} onRemove={noop} />
    </Frame>
  ),
};
