import { LayoutDashboard, LayoutPanelLeft, PanelLeft } from "lucide-react";
import type { LayoutMode } from "@/hooks/use-layout-mode";

export const layoutIcons: Record<LayoutMode, typeof PanelLeft> = {
  swift: LayoutDashboard,
  new: LayoutPanelLeft,
  classic: PanelLeft,
};
