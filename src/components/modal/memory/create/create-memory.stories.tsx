import type { Meta, StoryObj } from "@storybook/react-vite";
import { useLayoutEffect, type ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { SWRConfig } from "swr";
import { ModalProvider } from "@/hooks/use-modal";
import { StoreProvider } from "@/hooks/use-store";
import { ChatProvider } from "@/hooks/use-chat";
import { SubscriptionProvider } from "@/contexts/subscription";
import { ThemeProvider } from "@/contexts/theme";
import { CreateMemory } from "./index";

type ThemeName = "light-sky" | "daylight" | "dark" | "deep-sky";

function Themed({ theme, children }: { theme: ThemeName; children: ReactNode }) {
  useLayoutEffect(() => {
    const root = document.documentElement.classList;
    root.toggle("light-sky", theme === "light-sky");
    root.toggle("daylight", theme === "daylight");
    root.toggle("dark", theme === "dark" || theme === "deep-sky");
    root.toggle("deep-sky", theme === "deep-sky");
  }, [theme]);
  return <div className="-m-6 h-screen bg-background">{children}</div>;
}

const meta: Meta<{ theme: ThemeName }> = {
  title: "Stories/Add story",
  parameters: { layout: "fullscreen" },
  argTypes: { theme: { control: "select", options: ["light-sky", "daylight", "dark", "deep-sky"] } },
};
export default meta;
type Story = StoryObj<{ theme: ThemeName }>;

/** The desktop composer: close and a round save at the top, one centred toolbar below. */
export const Composer: Story = {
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
                    <CreateMemory data={{}} isMobile={false} />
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
