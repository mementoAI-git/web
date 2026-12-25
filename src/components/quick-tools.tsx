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
import BackgroundMusic from "@/components/modal/chat-settings/background-music";
import { useIsMobile } from "@/hooks/use-mobile";
import { bottomSheetClass } from "@/components/ui/bottom-sheet-class";
import { useModal } from "@/hooks/use-modal";
import quickNoteIcon from "@/assets/icon/emojione_memo.svg";
import addPeopleIcon from "@/assets/icon/fluent-emoji-flat_person-medium.svg";

// One grouped card of rows, as in Settings.
const rowClass =
  "flex min-h-10 w-full cursor-pointer items-center gap-2.5 px-3 text-left font-inter text-[14px] font-medium text-text-neutral-strong outline-none transition-colors hover:bg-[color-mix(in_srgb,var(--text-neutral-strong)_5%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)] [&:not(:first-child)]:border-t [&:not(:first-child)]:border-stroke-neutral-weaker";

function ToolsContent({ run }: { run: (action: () => void) => void }) {
  const { open } = useModal();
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
