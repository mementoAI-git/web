import { LayoutDashboard, LayoutPanelLeft } from "lucide-react";
import type { LayoutMode } from "@/hooks/use-layout-mode";

export const layoutIcons: Record<LayoutMode, typeof LayoutPanelLeft> = {
  swift: LayoutDashboard,
  new: LayoutPanelLeft,
};
