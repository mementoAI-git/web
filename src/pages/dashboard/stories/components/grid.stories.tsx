import type { Meta, StoryObj } from "@storybook/react-vite";
import { useLayoutEffect, type ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { SWRConfig } from "swr";
import { ModalProvider } from "@/hooks/use-modal";
import { StoreProvider } from "@/hooks/use-store";
import { ChatProvider } from "@/hooks/use-chat";
import { SubscriptionProvider } from "@/contexts/subscription";
import { ThemeProvider } from "@/contexts/theme";
import type { IMemory, IPagination } from "@/utility/interface";
import StoriesGrid from "./grid";

type ThemeName = "light-sky" | "daylight" | "dark" | "deep-sky";

function Themed({ theme, children }: { theme: ThemeName; children: ReactNode }) {
  useLayoutEffect(() => {
    const root = document.documentElement.classList;
    root.toggle("light-sky", theme === "light-sky");
    root.toggle("daylight", theme === "daylight");
    root.toggle("dark", theme === "dark" || theme === "deep-sky");
    root.toggle("deep-sky", theme === "deep-sky");
  }, [theme]);
  return <div className="-m-6 min-h-screen bg-background p-8">{children}</div>;
}

const base = {
  user: "user-1",
  attachments: [],
  tags: [],
  type: "story",
  status: "published",
  level: 0,
  refrence: "",
  last_opened: "2026-12-01T00:00:00.000Z",
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-01T00:00:00.000Z",
} satisfies Omit<IMemory, "_id" | "title" | "body">;

const turns = (lines: Array<[string, string]>) =>
  lines.map(([who, text]) => `<p><strong>${who}</strong> ${text}</p>`).join("");

const docs: IMemory[] = [
  { ...base, _id: "a", title: "hey there.", body: "<p>This is Groot. Just testing this feature. Looks good</p>" },
  {
    ...base,
    _id: "b",
    title: "Testing the new voice mode",
    body: turns([
      ["You", "The voice is working good. Hi, can you hear"],
      ["Memento", "I can hear you well. Hey Groot, nice to be here."],
      ["You", "Yeah it's great"],
      ["You", "Lovely. I don't know"],
    ]),
  },
  { ...base, _id: "c", title: "Creative Goals", body: "<p>What is something you would like to create or accomplish?</p>" },
  {
    ...base,
    _id: "d",
    title: "Building a big white house someday",
    body: turns([
      ["You", "Is it a greeting contest"],
      ["Memento", "[chuckle] Could be, but I'm happy to just hang out and hear what's on your mind."],
      ["You", "Um, nothing much. Can you check to see what that plugin is set to do?"],
    ]),
  },
  {
    ...base,
    _id: "e",
    title: "Meeting at Manawa",
    body: "",
    attachments: [{ _id: "rec", name: "recording.m4a", type: "audio/mp4", url: "/r.m4a", size: 100, duration: 55 }],
  },
];

const data: IPagination<IMemory> = {
  docs,
  hasNextPage: false,
  hasPrevPage: false,
  limit: 20,
  nextPage: null,
  page: 1,
  pagingCounter: 1,
  prevPage: null,
  totalDocs: docs.length,
  totalPages: 1,
};

const meta: Meta<{ theme: ThemeName }> = {
  title: "Stories/Grid",
  parameters: { layout: "fullscreen" },
  argTypes: { theme: { control: "select", options: ["light-sky", "daylight", "dark", "deep-sky"] } },
};
export default meta;
type Story = StoryObj<{ theme: ThemeName }>;

/** Titles lead; story text and speaker names sit back so the page reads calmly. */
export const Grid: Story = {
  args: { theme: "dark" },
  render: ({ theme }) => (
    <ThemeProvider>
      <Themed theme={theme}>
        <SWRConfig value={{ provider: () => new Map(), fetcher: () => new Promise(() => {}) }}>
          <StoreProvider>
            <ModalProvider>
              <ChatProvider>
                <SubscriptionProvider>
                  <MemoryRouter initialEntries={["/stories"]}>
                    <StoriesGrid data={data} />
                  </MemoryRouter>
                </SubscriptionProvider>
              </ChatProvider>
            </ModalProvider>
          </StoreProvider>
        </SWRConfig>
      </Themed>
    </ThemeProvider>
  ),
};
