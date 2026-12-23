import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, ChevronRight, ChevronsUpDown } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/utility";

/*
 * Swift's settings lists, after iOS Settings: grouped cards of rows, the setting's name on the
 * left and its value on the right. Values edit where they sit or in a small sheet; nothing waits
 * on a Save button.
 */

const rowBase = "relative flex min-h-[52px] w-full min-w-0 items-center gap-3 px-4 py-3 text-left font-rounded";
const rowLabel = "shrink-0 text-[17px] leading-[22px] text-[var(--swift-text)]";
const rowValue = "min-w-0 flex-1 truncate text-right text-[17px] leading-[22px] text-[var(--swift-text-secondary)]";
const chevron = <ChevronRight className="size-4 shrink-0 text-[var(--swift-text-muted)] opacity-60" strokeWidth={2} aria-hidden />;

/** A titled group of rows, with an optional note under it. */
export function ListGroup({ title, footer, children }: { title?: string; footer?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={title ? id : undefined} className="flex flex-col gap-2">
      {title ? (
        <h2 id={id} className="px-4 font-rounded text-[13px] font-medium leading-[18px] text-[var(--swift-text-secondary)]">
          {title}
        </h2>
      ) : null}
      <div className="swift-card swift-card-rows overflow-hidden !p-0">{children}</div>
      {footer ? <p className="px-4 font-rounded text-[13px] leading-[18px] text-[var(--swift-text-secondary)]">{footer}</p> : null}
    </section>
  );
}

/** A row that opens something: a sheet, a menu. */
export function ListButtonRow({
  label,
  value,
  icon,
  onClick,
  tone = "default",
  className,
}: {
  label: ReactNode;
  value?: ReactNode;
  icon?: ReactNode;
  onClick: () => void;
  tone?: "default" | "action";
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(rowBase, "cursor-pointer transition-colors hover:bg-[var(--swift-soft)] focus-visible:bg-[var(--swift-soft)] focus-visible:outline-none", className)}
    >
      {icon}
      <span className={cn(rowLabel, tone === "action" && "text-text-brand-strong")}>{label}</span>
      {value !== undefined ? <span className={rowValue}>{value}</span> : <span className="flex-1" />}
      {tone === "default" ? chevron : null}
    </button>
  );
}

/** A row that only shows a value. */
export function ListValueRow({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className={rowBase}>
      <span className={rowLabel}>{label}</span>
      <span className={rowValue}>{value}</span>
    </div>
  );
}

/** A tick that shows for a moment after a value saves. */
function useSavedTick() {
  const [shown, setShown] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return {
    shown,
    flash: () => {
      setShown(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setShown(false), 1400);
    },
  };
}

function SavedTick({ shown }: { shown: boolean }) {
  return (
    <Check
      aria-hidden
      className={cn(
        "size-4 shrink-0 text-[var(--text-success-strong)] transition-[opacity,margin] duration-300",
        // Hidden, it takes no room, so values line up with the rows that have no tick.
        shown ? "opacity-100" : "-ml-7 opacity-0",
      )}
      strokeWidth={2.5}
    />
  );
}

/**
 * A value you type straight into the row, right-aligned like iOS. It saves when you press Enter or
 * leave the field; Escape puts the saved value back.
 */
export function ListTextRow({
  label,
  value,
  placeholder,
  autoComplete,
  type = "text",
  onSave,
}: {
  label: string;
  value: string;
  placeholder?: string;
  autoComplete?: string;
  type?: string;
  /** Resolves true once saved. */
  onSave: (next: string) => Promise<boolean>;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const tick = useSavedTick();
  const shown = draft ?? value;

  const commit = async () => {
    if (draft === null) return;
    const next = draft.trim();
    if (next === value.trim()) {
      setDraft(null);
      return;
    }
    setSaving(true);
    const ok = await onSave(next);
    setSaving(false);
    if (ok) {
      setDraft(null);
      tick.flash();
    }
  };

  return (
    <label htmlFor={id} className={cn(rowBase, "cursor-text")}>
      <span className={rowLabel}>{label}</span>
      <input
        id={id}
        type={type}
        value={shown}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={saving}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") {
            setDraft(null);
            event.currentTarget.blur();
          }
        }}
        className="min-w-0 flex-1 truncate bg-transparent text-right font-rounded text-[17px] leading-[22px] text-[var(--swift-text-secondary)] outline-none placeholder:text-[var(--swift-text-muted)] placeholder:opacity-60 focus:text-[var(--swift-text)]"
      />
      <SavedTick shown={tick.shown} />
    </label>
  );
}

/** A value picked from a list: the system menu opens over the row and the choice saves at once. */
export function ListSelectRow({
  label,
  value,
  placeholder,
  options,
  onSave,
}: {
  label: string;
  value: string;
  placeholder: string;
  options: { value: string; label: string }[];
  onSave: (next: string) => Promise<boolean>;
}) {
  const id = useId();
  const [saving, setSaving] = useState(false);
  const tick = useSavedTick();
  const choices = value && !options.some((option) => option.value === value) ? [{ value, label: value }, ...options] : options;
  const shown = choices.find((option) => option.value === value)?.label ?? "";
  return (
    <div className={cn(rowBase, "transition-colors focus-within:bg-[var(--swift-soft)] hover:bg-[var(--swift-soft)]")}>
      <label htmlFor={id} className={rowLabel}>{label}</label>
      <span aria-hidden className={cn(rowValue, !shown && "text-[var(--swift-text-muted)] opacity-60")}>{shown || placeholder}</span>
      <SavedTick shown={tick.shown} />
      <ChevronsUpDown className="size-4 shrink-0 text-[var(--swift-text-muted)] opacity-60" aria-hidden />
      <select
        id={id}
        value={value}
        disabled={saving}
        onChange={async (event) => {
          setSaving(true);
          const ok = await onSave(event.target.value);
          setSaving(false);
          if (ok) tick.flash();
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="">{placeholder}</option>
        {choices.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}

/** A date: the row opens the system date picker and the choice saves at once. */
export function ListDateRow({
  label,
  value,
  display,
  placeholder,
  onSave,
}: {
  label: string;
  /** YYYY-MM-DD, or empty. */
  value: string;
  display: string;
  placeholder: string;
  onSave: (next: string) => Promise<boolean>;
}) {
  const id = useId();
  const [saving, setSaving] = useState(false);
  const tick = useSavedTick();
  return (
    <div className={cn(rowBase, "transition-colors focus-within:bg-[var(--swift-soft)] hover:bg-[var(--swift-soft)]")}>
      <label htmlFor={id} className={rowLabel}>{label}</label>
      <span aria-hidden className={cn(rowValue, !value && "text-[var(--swift-text-muted)] opacity-60")}>{value ? display : placeholder}</span>
      <SavedTick shown={tick.shown} />
      {chevron}
      <input
        id={id}
        type="date"
        value={value}
        disabled={saving}
        onClick={(event) => event.currentTarget.showPicker?.()}
        onChange={async (event) => {
          const next = event.target.value;
          if (!next || next === value) return;
          setSaving(true);
          const ok = await onSave(next);
          setSaving(false);
          if (ok) tick.flash();
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </div>
  );
}

/**
 * A small sheet for an edit that needs more than one row, as on iOS: Cancel on the left, the
 * title in the middle, Done on the right.
 */
export function SwiftSheet({
  title,
  description,
  open,
  busy = false,
  doneDisabled = false,
  onCancel,
  onDone,
  children,
}: {
  title: string;
  description: string;
  open: boolean;
  busy?: boolean;
  doneDisabled?: boolean;
  onCancel: () => void;
  onDone: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onCancel()}>
      <DialogContent
        showCloseButton={false}
        className="swift-sheet w-[min(440px,calc(100vw-32px))] max-w-none gap-0 border-0 bg-bg-raised p-0 font-rounded [--radius-modal:24px]"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!doneDisabled && !busy) onDone();
          }}
        >
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pb-3 pt-4">
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="justify-self-start rounded-full px-2 py-1 text-[17px] text-text-neutral-weak transition-colors hover:text-text-neutral-strong disabled:opacity-50"
            >
              Cancel
            </button>
            <DialogTitle className="text-center text-[17px] font-semibold text-text-neutral-strong">{title}</DialogTitle>
            <button
              type="submit"
              disabled={doneDisabled || busy}
              className="justify-self-end rounded-full px-2 py-1 text-[17px] font-semibold text-text-brand-strong transition-opacity disabled:opacity-40"
            >
              {busy ? "Saving…" : "Done"}
            </button>
          </div>
          <DialogDescription className="sr-only">{description}</DialogDescription>
          <div className="flex flex-col gap-3 px-4 pb-5">{children}</div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Fields inside a sheet: one inset card, hairlines between, placeholders as labels. */
export function SheetFields({ children }: { children: ReactNode }) {
  return <div className="flex flex-col overflow-hidden rounded-[14px] bg-fill-neutral-weak [&>*+*]:border-t [&>*+*]:border-stroke-neutral-weak">{children}</div>;
}

export const sheetInput =
  "h-12 w-full bg-transparent px-4 font-rounded text-[17px] text-text-neutral-strong outline-none placeholder:text-text-neutral-weak";
