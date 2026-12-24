import type { Meta, StoryObj } from "@storybook/react-vite";
import { useLayoutEffect, type ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import NotFoundPage from "@/pages/404";
import ErrorPage from "@/pages/error";

type ThemeName = "light-sky" | "daylight" | "dark" | "deep-sky";

/** Puts the app's theme classes on <html>, as src/lib/theme.ts does. */
function Themed({ theme, children }: { theme: ThemeName; children: ReactNode }) {
  useLayoutEffect(() => {
    const root = document.documentElement.classList;
    root.toggle("light-sky", theme === "light-sky");
    root.toggle("daylight", theme === "daylight");
    root.toggle("dark", theme === "dark" || theme === "deep-sky");
    root.toggle("deep-sky", theme === "deep-sky");
  }, [theme]);
  return <MemoryRouter>{children}</MemoryRouter>;
}

const meta = { title: "Pages/Errors", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const notFound = (theme: ThemeName): Story => ({ render: () => <Themed theme={theme}><NotFoundPage /></Themed> });
const crash = (theme: ThemeName): Story => ({ render: () => <Themed theme={theme}><ErrorPage /></Themed> });

export const NotFoundLightSky = notFound("light-sky");
export const NotFoundDaylight = notFound("daylight");
export const NotFoundDark = notFound("dark");
export const NotFoundDeepSky = notFound("deep-sky");
export const CrashLightSky = crash("light-sky");
export const CrashDaylight = crash("daylight");
export const CrashDark = crash("dark");
export const CrashDeepSky = crash("deep-sky");
