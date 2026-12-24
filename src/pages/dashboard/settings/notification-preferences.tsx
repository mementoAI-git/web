import { useEffect, useState } from "react";
import useSWR from "swr";
import { Bell, Clock } from "lucide-react";
import { toast } from "sonner";
import endpoint from "@/api/endpoint";
import { put } from "@/api/mutations";
import type { IResponse } from "@/api/interface";
import { Switch } from "@/components/ui/switch";
import {
  browserPushState,
  needsHomeScreen,
  turnOffBrowserPush,
  turnOnBrowserPush,
  type BrowserPushState,
} from "@/features/notifications/web-push";

const rowClass = "settings-tray-row font-inter text-[15px] font-medium text-text-neutral-strong";
const helpClass = "text-[13px] font-normal text-text-neutral-weak";

type DailyReminder = { enabled: boolean; time: string; timezone: string };
type NotificationPreferences = { daily_reminder: DailyReminder };

const localTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

function PushHelp({ state }: { state: BrowserPushState | "loading" }) {
  if (state === "unsupported")
    return needsHomeScreen() ? (
      <span className={helpClass}>On iPhone and iPad, add Memento to your Home Screen first.</span>
    ) : (
      <span className={helpClass}>This browser can’t show notifications.</span>
    );
  if (state === "denied") return <span className={helpClass}>Blocked for this site. Allow them in your browser’s site settings.</span>;
  return <span className={helpClass}>On this browser, even with Memento closed.</span>;
}

/** Browser notifications and the daily reflection reminder. */
export function NotificationRows() {
  const [push, setPush] = useState<BrowserPushState | "loading">("loading");
  const [busy, setBusy] = useState(false);
  const { data, mutate } = useSWR<IResponse<NotificationPreferences>>(endpoint.notificationPreferences);
  const reminder: DailyReminder = data?.data?.daily_reminder ?? { enabled: false, time: "20:30", timezone: localTimezone() };

  useEffect(() => {
    let live = true;
    void browserPushState().then((state) => live && setPush(state));
    return () => {
      live = false;
    };
  }, []);

  const togglePush = async (on: boolean) => {
    setBusy(true);
    try {
      setPush(on ? await turnOnBrowserPush() : await turnOffBrowserPush());
    } catch {
      toast.error("Couldn’t change notifications. Try again.");
      setPush(await browserPushState());
    } finally {
      setBusy(false);
    }
  };

  // Saved with this device's time zone, so the reminder comes at the local time picked.
  const saveReminder = async (next: Partial<DailyReminder>) => {
    const daily_reminder = { ...reminder, ...next, timezone: localTimezone() };
    try {
      await mutate(
        async () => {
          const saved = await put<NotificationPreferences>(endpoint.notificationPreferences, { daily_reminder });
          return { message: saved.message ?? "", data: saved.data };
        },
        { optimisticData: { message: "", data: { daily_reminder } }, rollbackOnError: true, revalidate: false },
      );
    } catch {
      toast.error("Couldn’t save your reminder. Try again.");
    }
  };

  const pushOn = push === "on";

  return (
    <>
      <label className={`${rowClass} cursor-pointer`}>
        <Bell className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col py-3">
          <span className="truncate">Browser notifications</span>
          <PushHelp state={push} />
        </span>
        <Switch
          checked={pushOn}
          disabled={busy || push === "loading" || push === "unsupported" || push === "denied"}
          onCheckedChange={(on) => void togglePush(on)}
        />
      </label>
      <div className={rowClass}>
        <Clock className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
        <label htmlFor="daily-reminder" className="flex min-w-0 flex-1 cursor-pointer flex-col py-3">
          <span className="truncate">Daily reflection reminder</span>
          <span className={helpClass}>{pushOn ? <>A nudge to save something from your day.</> : <>Turn on browser notifications first.</>}</span>
        </label>
        {reminder.enabled && pushOn ? (
          <input
            type="time"
            aria-label="Reminder time"
            value={reminder.time}
            onChange={(event) => event.target.value && void saveReminder({ time: event.target.value })}
            className="h-9 rounded-full border border-stroke-neutral-weak bg-transparent px-3 text-sm text-text-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
          />
        ) : null}
        <Switch
          id="daily-reminder"
          checked={reminder.enabled && pushOn}
          disabled={!pushOn || !data}
          onCheckedChange={(enabled) => void saveReminder({ enabled })}
        />
      </div>
    </>
  );
}
