// Updated: 2026-02-26
import { Compass, House, Lightbulb, MessageCircle, ScrollText, Settings, type LucideIcon } from "lucide-react";

export type NavigationLink = { Icon: LucideIcon; title: string; link: string };

/** Sub-routes under /settings/:tab (full-page settings). */
export const settingNavigations = [
  { title: "my profile", link: "/settings/general" },
  { title: "security", link: "/settings/security" },
  { title: "beneficiaries", link: "/settings/beneficiary" },
  { title: "privacy", link: "/settings/privacy" },
];

/** Everyday places. */
const everydayLinks: NavigationLink[] = [
  { Icon: House, title: "Overview", link: "/overview" },
  { Icon: MessageCircle, title: "Chat", link: "/chat" },
];

/** What you have saved and what to write about. The book icon is reserved for Albums, which belongs here. */
const memoryLinks: NavigationLink[] = [
  { Icon: ScrollText, title: "My Stories", link: "/stories" },
  { Icon: Compass, title: "Topics", link: "/explore" },
];

/** The full sidebar's sections. Settings sits in its Account section, at the foot. */
export const navigationSections: { label?: string; links: NavigationLink[] }[] = [
  { links: everydayLinks },
  { label: "Memories", links: [...memoryLinks, { Icon: Lightbulb, title: "Insights", link: "/insights" }] },
];

export const settingsLink: NavigationLink = { Icon: Settings, title: "Settings", link: "/settings" };

/** The slim rail keeps only the main pages, in the same groups. */
export const railSections: NavigationLink[][] = [everydayLinks, memoryLinks];

export function isActiveLink(pathname: string, link: string) {
  // Topic conversations live under /chat but belong to Topics.
  if (pathname.startsWith("/chat/reply/")) return link === "/explore";
  if (link === "/overview" && pathname === "/") return true;
  return pathname === link || pathname.startsWith(`${link}/`);
}
