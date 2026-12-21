import { createContext } from "react";

/** Whether the sidebar is collapsed on computers and tablets, shared so full-screen pages open with it as you left it. */
export const SidebarCollapseContext = createContext<{
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
} | null>(null);
