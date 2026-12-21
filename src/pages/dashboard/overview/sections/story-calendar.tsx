import { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import dayjs from "dayjs";
import endpoint from "@/api/endpoint";
import type { IResponse } from "@/api/interface";
import { FormDialog } from "@/components/modal/form-dialog";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { TypographyH2 } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { StoryListThumbnail } from "@/pages/dashboard/stories/components/list-thumbnail";
import type { IMemory } from "@/utility/interface";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Date(2000, month, 1).toLocaleString("en-US", { month: "long" }),
);

type StoryPage = { docs?: IMemory[] };

/** Stories created in [from, to), local time; the API returns at most 100 per page. */
function storiesKey(from: Date, to: Date) {
  return `${endpoint.stories}?page=1&limit=100&from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isFutureDay(date: Date, now = new Date()) {
  return startOfDay(date).getTime() > startOfDay(now).getTime();
}

/**
 * The mobile app's Overview calendar: every day you added a story is ticked;
 * open a day to see its stories. Arrows move between months, and the month
 * name opens Choose a date to jump further.
 */
export function StoryCalendar() {
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [openDay, setOpenDay] = useState<Date | null>(null);
  const [choosing, setChoosing] = useState(false);
  const nextMonth = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  const { data } = useSWR<IResponse<StoryPage>>(storiesKey(month, nextMonth));
  const storyDays = useMemo(
    () => new Set((data?.data?.docs ?? []).map((story) => new Date(story.created_at).getDate())),
    [data],
  );

  const monthLabel = `${MONTHS[month.getMonth()]} ${month.getFullYear()}`;
  const firstWeekday = month.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const isCurrentMonth = month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth();
  const years = Array.from({ length: 30 }, (_, index) => today.getFullYear() - index);

  const go = (offset: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + offset, 1));

  return (
    <section aria-labelledby="story-calendar-title" className="flex w-full min-w-0 flex-col gap-6">
      <TypographyH2
        id="story-calendar-title"
        className="font-garamond text-[28px] font-normal leading-tight text-text-neutral-strong sm:text-[32px] md:text-[26px]"
      >
        Your <i className="text-text-neutral-weaker">calendar</i>
      </TypographyH2>
      <div className="rounded-2xl border border-stroke-neutral-weak bg-fill-neutral-weak p-4 sm:p-6 md:border-transparent md:bg-fill-neutral-weaker">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Popover open={choosing} onOpenChange={setChoosing}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                className="-ml-2 gap-1 px-2 font-inter text-base font-semibold text-text-neutral-strong"
                aria-label={`${monthLabel}. Choose a date`}
              >
                {monthLabel}
                <ChevronRight className="size-4 text-text-neutral-weak" aria-hidden />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64">
              <form
                aria-label="Choose a date"
                className="flex flex-col gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  setMonth(new Date(Number(form.get("year")), Number(form.get("month")), 1));
                  setChoosing(false);
                }}
              >
                <p className="font-inter text-sm font-semibold text-text-neutral-strong">Choose a date</p>
                <div className="flex gap-2">
                  <label className="sr-only" htmlFor="story-calendar-month">Month</label>
                  <select
                    id="story-calendar-month"
                    name="month"
                    defaultValue={month.getMonth()}
                    className="h-9 min-w-0 flex-1 rounded-lg border border-stroke-neutral-weak bg-bg-neutral px-2 font-inter text-sm text-text-neutral-strong"
                  >
                    {MONTHS.map((name, index) => <option key={name} value={index}>{name}</option>)}
                  </select>
                  <label className="sr-only" htmlFor="story-calendar-year">Year</label>
                  <select
                    id="story-calendar-year"
                    name="year"
                    defaultValue={month.getFullYear()}
                    className="h-9 w-24 rounded-lg border border-stroke-neutral-weak bg-bg-neutral px-2 font-inter text-sm text-text-neutral-strong"
                  >
                    {years.map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                </div>
                <div className="flex justify-between gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                      setChoosing(false);
                    }}
                  >
                    This month
                  </Button>
                  <Button type="submit" size="sm">Go</Button>
                </div>
              </form>
            </PopoverContent>
          </Popover>
          <div className="flex items-center gap-1">
            <Button type="button" variant="ghost" size="icon" aria-label="Previous month" onClick={() => go(-1)}>
              <ChevronLeft className="size-5" aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Next month"
              disabled={isCurrentMonth}
              onClick={() => go(1)}
            >
              <ChevronRight className="size-5" aria-hidden />
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-y-1 text-center">
          <div aria-hidden className="contents">
            {WEEKDAYS.map((weekday) => (
              <div key={weekday} className="pb-2 font-inter text-xs font-medium text-text-neutral-weak">
                {weekday}
              </div>
            ))}
          </div>
          {cells.map((day, index) => {
            if (!day) return <div key={`blank-${index}`} aria-hidden />;
            const date = new Date(month.getFullYear(), month.getMonth(), day);
            const future = isFutureDay(date, today);
            const isToday = isCurrentMonth && day === today.getDate();
            const added = storyDays.has(day);
            return (
              <div key={day} className="flex justify-center">
                <button
                  type="button"
                  disabled={future}
                  onClick={() => setOpenDay(date)}
                  aria-label={`${MONTHS[month.getMonth()]} ${day}, ${month.getFullYear()}${added ? ", stories added" : ""}`}
                  className={cn(
                    "relative flex size-10 flex-col items-center justify-center rounded-full font-inter text-sm text-text-neutral-strong transition-colors",
                    "hover:bg-fill-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong",
                    "disabled:cursor-default disabled:text-text-neutral-weaker disabled:hover:bg-transparent",
                    isToday && "bg-fill-brand-strong font-semibold text-white hover:bg-fill-brand-strong",
                  )}
                >
                  {day}
                  {added ? (
                    <Check
                      aria-hidden
                      strokeWidth={3}
                      className={cn(
                        "absolute -bottom-0.5 size-3 text-text-success-strong",
                        isToday && "text-white",
                      )}
                    />
                  ) : null}
                </button>
              </div>
            );
          })}
        </div>
      </div>
      {openDay ? <DayStories date={openDay} onClose={() => setOpenDay(null)} /> : null}
    </section>
  );
}

function DayStories({ date, onClose }: { date: Date; onClose: () => void }) {
  const navigate = useNavigate();
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  const { data, error, isLoading, mutate } = useSWR<IResponse<StoryPage>>(storiesKey(date, next));
  const stories = data?.data?.docs ?? [];
  const title = date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <FormDialog title={title} description={`Stories you added on ${title}.`} onClose={onClose}>
      {isLoading ? (
        <div className="flex justify-center py-8"><Spinner /></div>
      ) : error ? (
        <div role="alert" className="flex flex-col items-center gap-3 py-6 text-center">
          <p className="font-inter text-sm font-semibold text-text-neutral-strong">Your stories couldn’t load</p>
          <p className="font-inter text-sm text-text-neutral-weak">Please try again.</p>
          <Button type="button" variant="outline" onClick={() => void mutate()}>Try again</Button>
        </div>
      ) : stories.length ? (
        <ul className="flex flex-col">
          {stories.map((story) => {
            const name = story.title?.trim() || "Untitled story";
            return (
              <li key={story._id} className="flex items-center gap-3 border-b border-stroke-neutral-weak py-2.5 last:border-b-0">
                <span className="size-10 shrink-0 overflow-hidden rounded-[10px] bg-fill-neutral-weak">
                  <StoryListThumbnail memory={story} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate font-inter text-sm font-semibold text-text-neutral-strong">{name}</span>
                  <span className="truncate font-inter text-xs text-text-neutral-weak">
                    {dayjs(story.created_at).format("M/D/YYYY, h:mm A")}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`View ${name}`}
                  onClick={() => {
                    onClose();
                    navigate(`/stories/${story._id}`);
                  }}
                >
                  View
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-1 py-6 text-center">
          <p className="font-inter text-sm font-semibold text-text-neutral-strong">A quiet day</p>
          <p className="font-inter text-sm text-text-neutral-weak">No stories were added on this date.</p>
        </div>
      )}
    </FormDialog>
  );
}
