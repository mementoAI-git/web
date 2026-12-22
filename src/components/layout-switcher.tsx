import type { ReactNode } from "react";
import { LayoutPanelLeft, PanelLeft } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  layoutOptions,
  setLayoutMode,
  useLayoutMode,
  type LayoutMode,
} from "@/hooks/use-layout-mode";

const layoutIcons: Record<LayoutMode, typeof PanelLeft> = {
  new: LayoutPanelLeft,
  classic: PanelLeft,
};

/** Picks between the new frame and the Classic one; the pages inside are the same in both. */
export function LayoutSwitcher({
  contentClassName,
  renderTrigger,
}: {
  contentClassName?: string;
  renderTrigger: (currentLabel: string) => ReactNode;
}) {
  const layout = useLayoutMode();
  const currentLabel = layoutOptions.find(({ value }) => value === layout)?.label ?? "New";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{renderTrigger(currentLabel)}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={contentClassName}>
        <DropdownMenuLabel>Layout</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={layout}
          onValueChange={(value) => setLayoutMode(value as LayoutMode)}
        >
          {layoutOptions.map(({ value, label }) => {
            const Icon = layoutIcons[value];
            return (
              <DropdownMenuRadioItem key={value} value={value}>
                <Icon aria-hidden="true" />
                {label}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
