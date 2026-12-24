import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import dayjs from "dayjs";
import { cn } from "@/utility";

/*
 * iOS's date wheel, for the web: day, month and year columns you scroll, swipe or step with the
 * arrow keys. The row under the band in the middle is the value.
 */

const ROW = 40;
const VISIBLE = 5;
const MONTHS = Array.from({ length: 12 }, (_, month) => dayjs().month(month).format("MMMM"));

type Option = { value: number; label: string };

function Wheel({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: Option[];
  value: number;
  onChange: (next: number) => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const settle = useRef<number | undefined>(undefined);
  const index = Math.max(0, options.findIndex((option) => option.value === value));

  // Start on the value without an animation.
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = index * ROW;
    // Only on mount; later changes scroll smoothly below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow a value set from outside, such as the day clamping when the month gets shorter.
  useEffect(() => {
    const el = ref.current;
    if (el && Math.round(el.scrollTop / ROW) !== index) el.scrollTo?.({ top: index * ROW, behavior: "smooth" });
  }, [index]);

  useEffect(() => () => window.clearTimeout(settle.current), []);

  const pick = (next: number) => {
    const clamped = Math.min(options.length - 1, Math.max(0, next));
    if (options[clamped] && options[clamped].value !== value) onChange(options[clamped].value);
    ref.current?.scrollTo?.({ top: clamped * ROW, behavior: "smooth" });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[event.key];
    if (step !== undefined) {
      event.preventDefault();
      pick(index + step);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      pick(event.key === "Home" ? 0 : options.length - 1);
    }
  };

  return (
    <div
      ref={ref}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${label}-${options[index]?.value}`}
      onKeyDown={onKeyDown}
      onScroll={(event) => {
        const el = event.currentTarget;
        window.clearTimeout(settle.current);
        settle.current = window.setTimeout(() => {
          const next = Math.min(options.length - 1, Math.max(0, Math.round(el.scrollTop / ROW)));
          if (options[next] && options[next].value !== value) onChange(options[next].value);
        }, 90);
      }}
      className={cn(
        "swift-wheel relative z-[1] snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong",
        className,
      )}
      style={{ height: ROW * VISIBLE, paddingBlock: ROW * Math.floor(VISIBLE / 2) }}
    >
      {options.map((option, at) => {
        const distance = Math.abs(at - index);
        return (
          <div
            key={option.value}
            id={`${label}-${option.value}`}
            role="option"
            aria-selected={at === index}
            onClick={() => pick(at)}
            className={cn(
              "flex cursor-pointer snap-center items-center justify-center truncate px-2 text-[20px] tabular-nums transition-[opacity,color] duration-150",
              at === index ? "text-text-neutral-strong" : "text-text-neutral-weak",
            )}
            style={{ height: ROW, opacity: distance === 0 ? 1 : distance === 1 ? 0.7 : 0.4 }}
          >
            {option.label}
          </div>
        );
      })}
    </div>
  );
}

/** A day, month and year picked on wheels. `value` and `onChange` use YYYY-MM-DD. */
export function DateWheel({
  value,
  onChange,
  minYear = 1900,
  maxYear = dayjs().year(),
}: {
  value: string;
  onChange: (next: string) => void;
  minYear?: number;
  maxYear?: number;
}) {
  const date = dayjs(value);
  const year = date.year();
  const month = date.month();
  const day = date.date();
  const daysInMonth = dayjs(new Date(year, month, 1)).daysInMonth();

  const set = (nextYear: number, nextMonth: number, nextDay: number) => {
    // Keep the day inside the month: 31 March becomes 30 April, 29 February 28 in other years.
    const last = dayjs(new Date(nextYear, nextMonth, 1)).daysInMonth();
    onChange(dayjs(new Date(nextYear, nextMonth, Math.min(nextDay, last))).format("YYYY-MM-DD"));
  };

  const days = Array.from({ length: daysInMonth }, (_, at) => ({ value: at + 1, label: String(at + 1) }));
  const months = MONTHS.map((label, at) => ({ value: at, label }));
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, at) => ({ value: maxYear - at, label: String(maxYear - at) }));

  return (
    <div className="relative grid grid-cols-[1fr_2fr_1.3fr] gap-1 rounded-[14px] bg-[var(--sheet-cell)] px-2 font-rounded">
      {/* The band behind the chosen row. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-2 rounded-[10px] bg-[var(--sheet-band)]"
        style={{ top: ROW * Math.floor(VISIBLE / 2), height: ROW }}
      />
      <Wheel label="Day" options={days} value={day} onChange={(next) => set(year, month, next)} />
      <Wheel label="Month" options={months} value={month} onChange={(next) => set(year, next, day)} />
      <Wheel label="Year" options={years} value={year} onChange={(next) => set(next, month, day)} />
    </div>
  );
}
