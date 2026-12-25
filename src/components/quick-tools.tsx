import "@/components/motion/navigation-motion.css";
import { cn } from "@/lib/utils";
import { useLocation } from "react-router-dom";
import { isSkyCardPage } from "@/pages/dashboard/component/sky-card-page";
import type { ReactNode } from "react";
import { useState } from "react";
import { LayoutGrid, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { themeOptions } from "@/components/theme-options";
import { ThemeScreen } from "@/components/theme-screen";
import { layoutIcons } from "@/components/layout-icons";
import { useTheme } from "@/contexts/theme";
import type { ThemePreference } from "@/lib/theme";
import { layoutOptions, setLayoutMode, useLayoutChoice, type LayoutChoice } from "@/hooks/use-layout-mode";
import BackgroundMusic from "@/components/modal/chat-settings/background-music";
import { useIsMobile } from "@/hooks/use-mobile";
import { bottomSheetClass } from "@/components/ui/bottom-sheet-class";
import { useModal } from "@/hooks/use-modal";
import quickNoteIcon from "@/assets/icon/emojione_memo.svg";
import addPeopleIcon from "@/assets/icon/fluent-emoji-flat_person-medium.svg";

// One grouped card of rows, as in Settings, and the theme and layout as pictures to pick from.
const rowClass =
  "flex min-h-10 w-full cursor-pointer items-center gap-2.5 px-3 text-left font-inter text-[14px] font-medium text-text-neutral-strong outline-none transition-colors hover:bg-[color-mix(in_srgb,var(--text-neutral-strong)_5%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)] [&:not(:first-child)]:border-t [&:not(:first-child)]:border-stroke-neutral-weaker";
const labelClass = "px-1 pb-1.5 font-inter text-[12px] font-medium text-text-neutral-weaker";
const tileClass =
  "group/tile flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1.5 rounded-xl p-1 outline-none transition-colors hover:bg-[color-mix(in_srgb,var(--text-neutral-strong)_5%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)]";

function ToolsContent({ run }: { run: (action: () => void) => void }) {
  const { open } = useModal();
  const { theme, setTheme } = useTheme();
  const layout = useLayoutChoice();
  return (
    <div className="flex flex-col gap-4">
      <BackgroundMusic compact />
      <section aria-label="Quick actions" className="overflow-hidden rounded-xl bg-fill-neutral-weak">
        {[
          { label: "Quick note", icon: quickNoteIcon, action: () => open("quick-capture") },
          { label: "Add people", icon: addPeopleIcon, action: () => open("add-beneficiary") },
        ].map(({ label, icon, action }) => (
          <button key={label} type="button" className={rowClass} onClick={() => run(action)}>
            <img src={icon} alt="" aria-hidden="true" className="size-[18px] shrink-0" />
            {label}
          </button>
        ))}
      </section>
      <section aria-labelledby="quick-tools-appearance">
        <p id="quick-tools-appearance" className={labelClass}>Appearance</p>
        <RadioGroupPrimitive.Root
          aria-label="Theme"
          value={theme}
          onValueChange={(value) => setTheme(value as ThemePreference)}
          className="-mx-1 flex gap-0.5"
        >
          {themeOptions.map(({ value, label }) => (
            <RadioGroupPrimitive.Item key={value} value={value} aria-label={label} className={tileClass}>
              <ThemeScreen theme={value} className="h-9" />
              <span className="font-inter text-[11px] leading-4 text-text-neutral-weak group-data-[state=checked]/tile:font-semibold group-data-[state=checked]/tile:text-text-neutral-strong">
                {label}
              </span>
            </RadioGroupPrimitive.Item>
          ))}
        </RadioGroupPrimitive.Root>
        <RadioGroupPrimitive.Root
          aria-label="Layout"
          value={layout}
          onValueChange={(value) => setLayoutMode(value as LayoutChoice)}
          className="mt-2 flex gap-1 rounded-xl bg-fill-neutral-weak p-1"
        >
          {layoutOptions.map(({ value, label }) => {
            const Icon = layoutIcons[value];
            return (
              <RadioGroupPrimitive.Item
                key={value}
                value={value}
                className="flex h-7 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg font-inter text-[13px] font-medium text-text-neutral-weak outline-none transition-colors hover:text-text-neutral-strong focus-visible:ring-2 focus-visible:ring-fill-brand-strong data-[state=checked]:bg-bg-raised data-[state=checked]:text-text-neutral-strong data-[state=checked]:shadow-sm"
              >
                <Icon aria-hidden className="size-3.5" strokeWidth={1.8} />
                {label}
              </RadioGroupPrimitive.Item>
            );
          })}
        </RadioGroupPrimitive.Root>
      </section>
    </div>
  );
}

export function QuickTools({
  className,
  overview = false,
  contentClassName,
  icon,
}: {
  className?: string;
  contentClassName?: string;
  overview?: boolean;
  icon?: ReactNode;
} = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  const cardScope = isSkyCardPage(pathname) ? "" : undefined;
  // Complete the overlay dismissal before handing focus to another modal.
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const run = (action: () => void) => {
    setPendingAction(() => action);
    setIsOpen(false);
  };
  const onCloseAutoFocus = (event: Event) => {
    if (!pendingAction) return;
    event.preventDefault();
    pendingAction();
    setPendingAction(null);
  };
  const trigger = (
    <Button
      className={className}
      type="button"
      variant="ghost"
      size="icon-lg"
      aria-label="Quick tools"
      title="Quick tools"
    >
      {icon ??
        (overview ? (
          <LayoutGrid aria-hidden />
        ) : (
          <SlidersHorizontal aria-hidden />
        ))}
    </Button>
  );

  if (isMobile) {
    return (
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent
          side="bottom"
          data-sky-card-page={cardScope}
          className={cn(
            bottomSheetClass,
            contentClassName,
          )}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <SheetHeader>
            <SheetTitle>Quick tools</SheetTitle>
            <SheetDescription className="sr-only">
              Music controls and quick actions.
            </SheetDescription>
          </SheetHeader>
          <div className="px-6">
            <ToolsContent run={run} />
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="Quick tools"
        data-sky-card-page={cardScope}
        className={cn(
          "sky-card quick-tools-panel navigation-menu max-h-[var(--radix-popover-content-available-height)] w-[272px] max-w-[calc(100vw-2rem)] gap-3 overflow-y-auto p-3",
          contentClassName,
        )}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <h2 className="font-semibold">Quick tools</h2>
        <ToolsContent run={run} />
      </PopoverContent>
    </Popover>
  );
}
