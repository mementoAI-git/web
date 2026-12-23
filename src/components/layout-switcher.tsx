import type { ReactNode } from "react";
import { layoutIcons } from "./layout-icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  setSwiftHomeVariant,
  swiftHomeOptions,
  useSwiftHomeVariant,
  type SwiftHomeVariant,
} from "@/hooks/use-swift-home-variant";
import {
  layoutOptions,
  setLayoutMode,
  useLayoutMode,
  type LayoutMode,
} from "@/hooks/use-layout-mode";

/** The layout choices, for use inside a dropdown menu. */
export function LayoutMenuItems() {
  const layout = useLayoutMode();
  const swiftHome = useSwiftHomeVariant();
  return (
    <>
      <DropdownMenuLabel>Layout</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={layout} onValueChange={(value) => setLayoutMode(value as LayoutMode)}>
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
      {/* While two Swift Homes are tried side by side, pick which one Overview shows. */}
      {layout === "swift" ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Swift Home</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={swiftHome} onValueChange={(value) => setSwiftHomeVariant(value as SwiftHomeVariant)}>
            {swiftHomeOptions.map(({ value, label }) => (
              <DropdownMenuRadioItem key={value} value={value}>
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </>
      ) : null}
    </>
  );
}

/** Picks the frame: Swift, New or Classic. The pages inside keep their logic in each. */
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
