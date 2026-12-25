import { LayoutDashboard, LayoutPanelLeft, PanelRight } from "lucide-react";
import type { LayoutChoice } from "@/hooks/use-layout-mode";

export const layoutIcons: Record<LayoutChoice, typeof LayoutPanelLeft> = {
  swift: LayoutDashboard,
  "swift-b": PanelRight,
  new: LayoutPanelLeft,
};
