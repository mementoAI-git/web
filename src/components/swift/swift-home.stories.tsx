import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, type ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { SWRConfig, unstable_serialize } from "swr";
import dayjs from "dayjs";
import endpoint from "@/api/endpoint";
import { ModalProvider } from "@/hooks/use-modal";
import { initialStates, StoreValueProvider } from "@/hooks/use-store";
import { SubscriptionProvider } from "@/contexts/subscription";
import { ThemeProvider, useTheme } from "@/contexts/theme";
import { BackgroundMusicProvider } from "@/hooks/use-background-music";
import { setLayoutMode, type LayoutMode } from "@/hooks/use-layout-mode";
import type { ThemePreference } from "@/lib/theme";
import { createMockUser } from "@/test/fixtures";
import photo1 from "@/assets/image/image-1.jpeg";
import photo2 from "@/assets/image/image-2.jpeg";
import photo3 from "@/assets/image/image-3.jpeg";
import { SwiftShell } from "./swift-shell";
import { SwiftHome } from "./home/swift-home";
import { SwiftHomeB } from "./home-b/swift-home-b";
import { SwiftCardRowsSkeleton, SwiftChatSkeleton } from "./swift-skeleton";
import { SwiftChatSettings } from "./chat/swift-chat-settings";
import General from "@/components/modal/settings/general";
import StoriesPage from "@/pages/dashboard/stories";
import FilePreview from "@/components/modal/file-preview";
import { parseFileTranscription } from "@/features/audio/transcript-player";

const day = (offset: number) => dayjs().subtract(offset, "day").toISOString();
const story = (id: string, title: string, created_at: string, url?: string) => ({
  _id: id,
  title,
  created_at,
  attachments: url ? [{ _id: `${id}-file`, name: `${id}.jpg`, type: "image/jpeg", url }] : [],
});
const stories = [
  story("s1", "Sunday at the lake", day(1), photo1),
  story("s2", "Grandma’s kitchen", day(3), photo2),
  story("s3", "The first apartment", day(6), photo3),
  story("s4", "Why I keep a journal", day(9)),
];

/** Answers the dashboard's requests with sample data, by path. */
function sample(url: string) {
  const ok = (data: unknown) => Promise.resolve({ success: true, data });
  if (url.includes("/prompts/shuffle")) return ok({ used: 0, remaining: 3, resets_at: dayjs().endOf("day").toISOString() });
  if (url.includes("/prompts/suggestions/overview"))
    return ok([
      { _id: "t1", title: "What did your childhood home smell like?", category_title: "Childhood" },
      { _id: "t2", title: "Who taught you how to cook?", category_title: "Family" },
      { _id: "t3", title: "A trip that changed how you see things", category_title: "Travel" },
      { _id: "t4", title: "The best advice you ignored", category_title: "Lessons" },
    ]);
  if (url.includes("/prompts"))
    return ok([
      { slot_kind: "ai", ai_prompt_text: "What is a small thing you did this week that you’re quietly proud of?", answered: false, reflection_day_key: dayjs().format("YYYY-MM-DD"), display_label: "For you", reply_user_count: 42 },
      { slot_kind: "static", prompt: { _id: "p2", title: "Who taught you to cook, and what did they always say in the kitchen?", category: "people-i-love" }, answered: false, reflection_day_key: dayjs().format("YYYY-MM-DD"), reply_user_count: 128 },
      { slot_kind: "static", prompt: { _id: "p3", title: "What did your first home feel like when you closed the door?", category: "growing-up" }, answered: true, reflection_day_key: dayjs().format("YYYY-MM-DD"), reply_user_count: 64 },
    ]);
  if (url.includes("/users/insights"))
    return ok({ insights: [{ id: "i1", title: "Lightest on Sunday afternoons", body: "Lakes, rivers and the sea show up in most of the stories you call happy, often with family close by.", categories: ["interests"], source_count: 5, status: "established" }], generating: false });
  if (url.includes("/prompts/categories"))
    return ok([
      { slug: "childhood", title: "Growing up", description: "", order: 1, starterTotal: 10 },
      { slug: "family", title: "People I love", description: "", order: 2, starterTotal: 10 },
      { slug: "career", title: "Work and purpose", description: "", order: 3, starterTotal: 10 },
    ]);
  if (url.includes("/users/stats"))
    return ok({ streak_count: 6, spotlight: { memory_id: "s2", title: "Grandma’s kitchen", excerpt: "She never measured anything. She said you just know when the dough is ready, and somehow she was always right.", source: "explicit", updated_at: day(3) } });
  if (url.includes("/memories")) return ok({ docs: stories });
  if (url.includes("/persona"))
    return ok({
      self_description: "I build things for people I love, and I keep notes on the small moments so I don’t lose them.",
      social_accounts: { x: { url: "https://x.com/groot", source: "user" }, linkedin: { url: "https://www.linkedin.com/in/groot", source: "user" } },
      profile_links: [{ label: "Website", url: "https://groot.dev/" }],
    });
  return ok(null);
}

function Frame({ theme, route = "/overview", layout = "swift", freePlan = false, children }: {
  theme: ThemePreference;
  route?: string;
  layout?: LayoutMode;
  /** Signed in on the free plan, for widgets that show only then (the Pro upgrade). */
  freePlan?: boolean;
  children: ReactNode;
}) {
  setLayoutMode(layout);
  return (
    <ThemeProvider>
      <ApplyTheme theme={theme} />
      <SWRConfig
        value={{
          provider: () => new Map(),
          fetcher: sample,
          shouldRetryOnError: false,
          fallback: freePlan ? { [endpoint.billingSubscription]: { tier: "free", status: "active", features: [] } } : {},
        }}
      >
        <StoreValueProvider
          value={{
            ...initialStates,
            user: { ...createMockUser(), first_name: "Groot", streak: 12 },
            ...(freePlan ? { auth: { access_token: "story" } as never, hydrated: true } : {}),
          }}
        >
          <ModalProvider>
            <SubscriptionProvider>
              <BackgroundMusicProvider>
                <MemoryRouter initialEntries={[route]}>
                  <div className="-m-6 flex h-screen flex-col overflow-hidden">{children}</div>
                </MemoryRouter>
              </BackgroundMusicProvider>
            </SubscriptionProvider>
          </ModalProvider>
        </StoreValueProvider>
      </SWRConfig>
    </ThemeProvider>
  );
}

function ApplyTheme({ theme }: { theme: ThemePreference }) {
  const { setTheme } = useTheme();
  useEffect(() => setTheme(theme), [setTheme, theme]);
  return null;
}

const meta = {
  title: "Swift/Home",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

const home = (theme: ThemePreference): Story => ({
  render: () => (
    <Frame theme={theme}>
      <SwiftShell hideTopBar>
        <SwiftHome />
      </SwiftShell>
    </Frame>
  ),
});

export const LightSky = home("light-sky");
export const DeepSky = home("deep-sky");
export const Dark = home("dark");
export const Light = home("light");

/** Home B: the widget panel beside a feed, tried alongside the board above. */
const homeB = (theme: ThemePreference): Story => ({
  render: () => (
    <Frame theme={theme} freePlan>
      <SwiftShell hideTopBar fillsFrame>
        <SwiftHomeB />
      </SwiftShell>
    </Frame>
  ),
});

export const LightSkyB = homeB("light-sky");
export const DeepSkyB = homeB("deep-sky");
export const DarkB = homeB("dark");
export const LightB = homeB("light");

/** What Swift shows while a chat or a list is still loading. */
const loading = (theme: ThemePreference, what: "chat" | "list"): Story => ({
  render: () => (
    <Frame theme={theme} route={what === "chat" ? "/chat" : "/insights"}>
      {what === "chat" ? (
        <SwiftShell hideTopBar pageScrollsItself chatDock dockRests>
          <SwiftChatSkeleton topBar />
        </SwiftShell>
      ) : (
        <SwiftShell topBarTitle={{ text: "Insights", heading: true }}>
          <div className="mx-auto w-full max-w-[800px] px-6 pt-6">
            <SwiftCardRowsSkeleton label="Loading your insights" />
          </div>
        </SwiftShell>
      )}
    </Frame>
  ),
});

export const LoadingChatLightSky = loading("light-sky", "chat");
export const LoadingChatDark = loading("dark", "chat");
export const LoadingListLightSky = loading("light-sky", "list");
export const LoadingListDark = loading("dark", "list");
export const LoadingChatLight = loading("light", "chat");

/** Chat settings open beside the chat. */
const chatSettings = (theme: ThemePreference): Story => ({
  render: () => (
    <Frame theme={theme} route="/chat">
      <SwiftShell hideTopBar pageScrollsItself chatDock dockRests>
        <SwiftChatSkeleton topBar />
        <SwiftChatSettings isOpen onClose={() => undefined} place={{ width: 380, top: 84, right: 24 }} enrichmentScore={62} conversationFileCount={14} />
      </SwiftShell>
    </Frame>
  ),
});

export const ChatSettingsLightSky = chatSettings("light-sky");
export const ChatSettingsDark = chatSettings("dark");
export const ChatSettingsLight = chatSettings("light");
export const ChatSettingsDeepSky = chatSettings("deep-sky");

/** Profile in Swift: grouped rows that edit one value at a time. */
const profile = (theme: ThemePreference): Story => ({
  render: () => (
    <Frame theme={theme} route="/settings/general">
      <SwiftShell pageScrollsItself topBarTitle={{ text: "Settings", heading: false }}>
        <div className="hide-scrollbar h-full overflow-y-auto px-4 sm:px-6">
          <div className="mx-auto w-full max-w-[600px] py-6 pb-40">
            <General />
          </div>
        </div>
      </SwiftShell>
    </Frame>
  ),
});

export const ProfileLightSky = profile("light-sky");
export const ProfileDark = profile("dark");
export const ProfileLight = profile("light");
export const ProfileDeepSky = profile("deep-sky");

/** The whole Stories page. Its stories come over the network, so screenshots feed them in. */
const storiesPage = (theme: ThemePreference): Story => ({
  render: () => (
    <Frame theme={theme} route="/stories">
      <SwiftShell topBarTitle={{ text: "Stories", heading: false }}>
        {/* The same wrapper the app's layout puts around every page. */}
        <div className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col"><StoriesPage /></div>
      </SwiftShell>
    </Frame>
  ),
});

export const StoriesPageLightSky = storiesPage("light-sky");
export const StoriesPageDeepSky = storiesPage("deep-sky");

/** The same page in the New and Classic layouts, which share it, without their sidebars. */
const plainStoriesPage = (layout: LayoutMode, theme: ThemePreference): Story => ({
  render: () => (
    <Frame theme={theme} route="/stories" layout={layout}>
      <div className="min-h-0 flex-1 bg-background">
        <StoriesPage />
      </div>
    </Frame>
  ),
});

export const StoriesPageNewLight = plainStoriesPage("new", "light");
export const StoriesPageNewDark = plainStoriesPage("new", "dark");
export const StoriesPageClassicLightSky = plainStoriesPage("classic", "light-sky");
export const StoriesPageClassicDeepSky = plainStoriesPage("classic", "deep-sky");

/** A recorded conversation opened from Stories: a page in the frame, with the top bar and dock. */
const RECORDING_TRANSCRIPT = parseFileTranscription({
  full_text: "",
  segments: [
    { start: 0, end: 6, text: "So she had three plates out before I even sat down.", speaker: "user" },
    { start: 6, end: 11, text: "Three plates for two people. Does she always do that?", speaker: "ai" },
    { start: 11, end: 24, text: "Every time. If I say I am full, she packs it for the road. The third plate is for whatever I take home.", speaker: "user" },
    { start: 24, end: 31, text: "That sounds like the way she says she is glad you came.", speaker: "ai" },
    { start: 31, end: 40, text: "Yeah. She never says it. She just cooks too much and watches me eat.", speaker: "user" },
  ],
})!;

const recordingPage = (theme: ThemePreference): Story => ({
  render: () => (
    <Frame theme={theme} route="/stories">
      <SWRConfig value={{ fallback: { [unstable_serialize(["file-transcription", "call-1"])]: RECORDING_TRANSCRIPT } }}>
        <SwiftShell topBarTitle={{ text: "Stories", heading: false }}>
          <div className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col"><StoriesPage /></div>
        </SwiftShell>
        <FilePreview
          swift
          data={{
            title: "Sunday at Mum’s",
            storyId: "story-call-1",
            files: [{ _id: "call-1", name: `voice_call_${dayjs().subtract(3, "day").hour(16).minute(12).valueOf()}.m4a`, type: "audio/mp4", url: "call.m4a", duration: 84 } as never],
          }}
        />
      </SWRConfig>
    </Frame>
  ),
});

export const RecordingLightSky = recordingPage("light-sky");
export const RecordingLight = recordingPage("light");
export const RecordingDark = recordingPage("dark");
export const RecordingDeepSky = recordingPage("deep-sky");
