import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { MemoryRouter } from "react-router-dom";
import { SWRConfig } from "swr";
import dayjs from "dayjs";
import { ModalProvider } from "@/hooks/use-modal";
import { initialStates, StoreValueProvider } from "@/hooks/use-store";
import { ThemeProvider, useTheme } from "@/contexts/theme";
import { setLayoutMode, type LayoutMode } from "@/hooks/use-layout-mode";
import type { ThemePreference } from "@/lib/theme";
import { storageKeys } from "@/utility/constant";
import { createMockUser } from "@/test/fixtures";
import photo1 from "@/assets/image/image-1.jpeg";
import { SearchMemoriesV2 } from "./search-modal-v2";

const user = createMockUser();
const day = (offset: number) => dayjs().subtract(offset, "day").toISOString();
const recent = [
  { _id: "m1", title: "Looking back on my year and the projects I’m building", body: "I’m thinking about winding down for the day, for the year, basically.", created_at: day(1) },
  { _id: "m2", title: "Video from 3 December", body: "", created_at: day(20) },
  { _id: "m3", title: "Sunday at the lake", body: "We took the long road and stopped for bread on the way.", created_at: day(3), attachments: [{ _id: "f1", name: "lake.jpg", type: "image/jpeg", url: photo1 }] },
  { _id: "m4", title: "Memento mobile build finished", body: "Hey, how’s it going? Are you still focusing on the mobile app?", created_at: day(2) },
  { _id: "m5", title: "I’m good. How are you?", body: "I’m good. How are you?", created_at: day(2) },
];

function ApplyTheme({ theme }: { theme: ThemePreference }) {
  const { setTheme } = useTheme();
  useEffect(() => setTheme(theme), [setTheme, theme]);
  return null;
}

function Frame({ theme, layout }: { theme: ThemePreference; layout: LayoutMode }) {
  setLayoutMode(layout);
  localStorage.setItem(`${storageKeys.recentMemories}:${user.email}`, JSON.stringify(recent));
  return (
    <ThemeProvider>
      <ApplyTheme theme={theme} />
      <SWRConfig value={{ provider: () => new Map(), fetcher: () => Promise.resolve({ success: true, data: { docs: recent.slice(0, 2), search: { mode: "semantic" } } }) }}>
        <StoreValueProvider value={{ ...initialStates, user }}>
          <ModalProvider>
            <MemoryRouter>
              <div className="h-screen bg-[var(--bg-neutral)]" />
              <SearchMemoriesV2 open />
            </MemoryRouter>
          </ModalProvider>
        </StoreValueProvider>
      </SWRConfig>
    </ThemeProvider>
  );
}

const meta = { title: "Memory/Search", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const make = (theme: ThemePreference, layout: LayoutMode): Story => ({ render: () => <Frame theme={theme} layout={layout} /> });

export const SwiftLightSky = make("light-sky", "swift");
export const SwiftDark = make("dark", "swift");
export const NewLight = make("light", "new");
export const NewDark = make("dark", "new");
export const ClassicLight = make("light", "classic");
export const DeepSky = make("deep-sky", "new");
