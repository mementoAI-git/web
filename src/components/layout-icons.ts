import { LayoutPanelLeft, PanelRight } from "lucide-react";
import type { LayoutChoice } from "@/hooks/use-layout-mode";

/** Swift's widgets open on the right; Classic's sidebar sits on the left. */
export const layoutIcons: Record<LayoutChoice, typeof LayoutPanelLeft> = {
  swift: PanelRight,
  new: LayoutPanelLeft,
};
