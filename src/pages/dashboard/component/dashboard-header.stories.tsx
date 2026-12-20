import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { SWRConfig } from "swr";
import { ModalProvider } from "@/hooks/use-modal";
import { StoreProvider } from "@/hooks/use-store";
import { ChatProvider } from "@/hooks/use-chat";
import { SubscriptionProvider } from "@/contexts/subscription";
import { ThemeProvider } from "@/contexts/theme";
import { ChatSidebarProvider } from "@/contexts/chat-sidebar";
import { ConversationChromeProvider } from "@/contexts/conversation-chrome";
import { DashboardHeader } from "./dashboard-header";
import { PageHeading } from "./page-heading";

/** The top bar over a scrolling page, as the dashboard lays them out. */
function Page({ route, children }: { route: string; children: ReactNode }) {
  return (
    <ThemeProvider>
      <SWRConfig value={{ provider: () => new Map(), fetcher: () => new Promise(() => {}) }}>
        <StoreProvider>
          <ModalProvider>
            <ChatProvider>
              <SubscriptionProvider>
                <MemoryRouter initialEntries={[route]}>
                  <ChatSidebarProvider>
                    <ConversationChromeProvider>
                      <div className="-m-6 flex h-screen flex-col overflow-hidden bg-background">
                        <DashboardHeader />
                        <div data-testid="page-scroll" className="min-h-0 flex-1 overflow-y-auto">
                          <main className="mx-auto flex w-[min(100%-32px,700px)] flex-col gap-6 py-6">
                            {children}
                          </main>
                        </div>
                      </div>
                    </ConversationChromeProvider>
                  </ChatSidebarProvider>
                </MemoryRouter>
              </SubscriptionProvider>
            </ChatProvider>
          </ModalProvider>
        </StoreProvider>
      </SWRConfig>
    </ThemeProvider>
  );
}

function Filler() {
  return Array.from({ length: 12 }, (_, i) => (
    <div key={i} className="h-28 rounded-2xl bg-fill-neutral-weak" />
  ));
}

const meta = {
  title: "Dashboard/Page title",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The page names itself; the bar's title appears only once the heading scrolls away. */
export const Insights: Story = {
  render: () => (
    <Page route="/insights">
      <PageHeading>
        My <em>insights</em>
      </PageHeading>
      <Filler />
    </Page>
  ),
};

/** A detail page comes back as a trail under its section. */
export const InsightDetail: Story = {
  render: () => (
    <Page route="/insights">
      <PageHeading kind="detail">Passions & Interests</PageHeading>
      <Filler />
    </Page>
  ),
};

/** Stories has no heading of its own, so the bar always names it. */
export const Stories: Story = {
  render: () => (
    <Page route="/stories">
      <Filler />
    </Page>
  ),
};
