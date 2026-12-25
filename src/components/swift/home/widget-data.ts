import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useSWR, { mutate } from "swr";
import dayjs from "dayjs";
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from "lucide-react";
import endpoint from "@/api/endpoint";
import { fetcher } from "@/api/fetcher";
import { reportFetcherError } from "@/api/report-fetcher-error";
import type { IResponse } from "@/api/interface";
import useFetcher from "@/hooks/use-fetcher";
import { useStore } from "@/hooks/use-store";
import { useBackgroundMusic } from "@/hooks/use-background-music";
import { inferMimeType, uploadMimeBaseType } from "@/utility/constant";
import type { IFile, IMemory } from "@/utility/interface";

/* Data for Swift's Home widgets, used by Home's widget panel. */

type Page<T> = IResponse<{ docs?: T[] }>;

const YEARS_BACK = 10;

/** Photos a browser can draw; HEIC and HEIF only open in Safari, so they're left out. */
function isPhoto(file: IFile) {
  const type = uploadMimeBaseType(file.type || inferMimeType(file.name) || inferMimeType(file.url));
  return type.startsWith("image/") && !/hei[cf]/.test(type);
}

/** Your stories' photos, the first of each story before any seconds, so one album doesn't fill the strip. */
function photosOf(stories: IMemory[]) {
  const perStory = stories.map((memory) =>
    (memory.attachments ?? []).filter((file): file is IFile => typeof file === "object" && !!file && isPhoto(file)),
  );
  const rounds = Math.max(0, ...perStory.map((files) => files.length));
  return Array.from({ length: rounds }, (_, round) =>
    perStory.flatMap((files, i) => (files[round] ? [{ memory: stories[i], file: files[round] }] : [])),
  ).flat();
}

/** Your latest stories; the photo strip, the quote and the calendar share this one request. */
const latestStories = `${endpoint.stories}?page=1&limit=100`;

export const storiesBetween = (from: dayjs.Dayjs, to: dayjs.Dayjs, limit = 50) =>
  `${endpoint.stories}?page=1&limit=${limit}&from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`;


/** Photos from this date in past years; until there are any, the latest photos from your stories. */
export function useOnThisDayPhotos() {
  const today = dayjs().startOf("day");
  const { data: pastYears, isLoading } = useSWR(`swift:on-this-day:${today.format("YYYY-MM-DD")}`, async () => {
    const pages = await Promise.all(
      Array.from({ length: YEARS_BACK }, (_, index) => {
        const day = today.subtract(index + 1, "year");
        return fetcher<{ docs?: IMemory[] }>(storiesBetween(day, day.add(1, "day"))).catch(() => null);
      }),
    );
    return pages.flatMap((page) => page?.data?.docs ?? []);
  });
  const onThisDay = useMemo(() => photosOf(pastYears ?? []), [pastYears]);
  const useRecent = !isLoading && onThisDay.length === 0;
  const { data: recent, isLoading: recentLoading } = useSWR<Page<IMemory>>(useRecent ? latestStories : null);
  // A few featured photos, not the whole album.
  const photos = (useRecent ? photosOf(recent?.data?.docs ?? []) : onThisDay).slice(0, 4);
  return { photos, useRecent, loading: isLoading || (useRecent && recentLoading) };
}


export function useNow(intervalMs = 10_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}


/** "Africa/Lagos" → "Lagos time". */
/** "Africa/Lagos" → "Lagos". */
export function placeName() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return zone?.split("/").pop()?.replace(/_/g, " ") || "Local time";
  } catch {
    return "Local time";
  }
}

/** The background music, as the ambience cards show it: the sound, its place in the list, and the controls. */
export function useAmbience() {
  const { user, setUser } = useStore();
  const { trigger, isMutating } = useFetcher(endpoint.profile, "put");
  const { isPlaying, isBuffering, currentTrack, playTrack, pauseTrack, resumeTrack, audioFiles } = useBackgroundMusic();
  const saving = useRef(false);
  const playing = isPlaying || isBuffering;
  const savedIndex = audioFiles.findIndex((track) => track.key === (currentTrack ?? user?.bg_music));
  const index = Math.max(savedIndex, 0);
  const track = audioFiles[index];

  const choose = useCallback(
    async (key: string) => {
      if (saving.current) return;
      if (key === currentTrack) {
        if (playing) pauseTrack();
        else resumeTrack();
        return;
      }
      saving.current = true;
      try {
        const result = await trigger({ bg_music: key });
        if (!result?.success) throw new Error(result?.message || "Couldn’t change the music.");
        if (user) setUser({ ...user, bg_music: key });
        playTrack(key);
        void Promise.resolve(mutate(endpoint.profile)).catch(() => undefined);
      } catch (error) {
        reportFetcherError(error, "Couldn’t change the music.");
      } finally {
        saving.current = false;
      }
    },
    [currentTrack, pauseTrack, playTrack, playing, resumeTrack, setUser, trigger, user],
  );
  const skip = (by: number) => {
    if (!audioFiles.length) return;
    void choose(audioFiles[(index + by + audioFiles.length) % audioFiles.length].key);
  };
  const toggle = () => track && void choose(track.key);
  return { track, index, count: audioFiles.length, playing, busy: isMutating, skip, toggle };
}


/** One hour ahead: its start ("15:00") and the chance of rain, 0 to 100. */
export type RainHour = { time: string; chance: number };
type Weather = { place: string; temp: number; high: number; low: number; humidity: number; code: number; day: boolean; unit: "C" | "F"; hours: RainHour[] };

/** Where to forecast for: the city on your profile, else your device's time zone city. */
function weatherPlace(location?: string) {
  const fromProfile = location?.split(",")[0]?.trim();
  if (fromProfile) return fromProfile;
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone?.split("/").pop()?.replace(/_/g, " ") ?? "";
  } catch {
    return "";
  }
}

/** WMO weather codes, as Open-Meteo reports them. */
export function describeWeather(code: number, day: boolean) {
  if (code === 0) return { text: day ? "Sunny" : "Clear", Icon: day ? Sun : Moon };
  if (code <= 2) return { text: "Cloudy", Icon: day ? CloudSun : CloudMoon };
  if (code === 3) return { text: "Grey", Icon: Cloud };
  if (code <= 48) return { text: "Fog", Icon: CloudFog };
  if (code <= 57) return { text: "Drizzle", Icon: CloudDrizzle };
  if (code <= 67 || (code >= 80 && code <= 82)) return { text: "Rain", Icon: CloudRain };
  if (code <= 77 || code === 85 || code === 86) return { text: "Snow", Icon: CloudSnow };
  return { text: "Storms", Icon: CloudLightning };
}

/** Fahrenheit only for US English on a US clock; everyone else, including Nigeria, gets Celsius. */
function usesFahrenheit() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    return /-US$/i.test(navigator.language) && /^(America\/|Pacific\/Honolulu|US\/)/.test(zone);
  } catch {
    return false;
  }
}

async function loadWeather(place: string): Promise<Weather | null> {
  const fahrenheit = usesFahrenheit();
  const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(place)}`).then((r) => r.json());
  const spot = geo?.results?.[0];
  if (!spot) return null;
  const params = new URLSearchParams({
    latitude: String(spot.latitude),
    longitude: String(spot.longitude),
    current: "temperature_2m,relative_humidity_2m,weather_code,is_day",
    daily: "temperature_2m_max,temperature_2m_min",
    hourly: "precipitation_probability",
    timezone: "auto",
    forecast_days: "2",
    ...(fahrenheit ? { temperature_unit: "fahrenheit" } : {}),
  });
  const data = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`).then((r) => r.json());
  if (!data?.current) return null;
  return {
    place: spot.name ?? place,
    temp: Math.round(data.current.temperature_2m),
    high: Math.round(data.daily.temperature_2m_max[0]),
    low: Math.round(data.daily.temperature_2m_min[0]),
    humidity: Math.round(data.current.relative_humidity_2m),
    code: data.current.weather_code,
    day: data.current.is_day === 1,
    unit: fahrenheit ? "F" : "C",
    hours: nextHours(data.current.time, data.hourly),
  };
}

/** The eight hours from the current one, read in the place's own time as Open-Meteo gives it. */
function nextHours(now: string | undefined, hourly?: { time?: string[]; precipitation_probability?: (number | null)[] }): RainHour[] {
  const times = hourly?.time ?? [];
  const chances = hourly?.precipitation_probability ?? [];
  const start = Math.max(0, times.findIndex((time) => now && time.slice(0, 13) === now.slice(0, 13)));
  return times.slice(start, start + 8).map((time, i) => ({ time: time.slice(11, 16), chance: chances[start + i] ?? 0 }));
}

/** Today's weather where you are, from Open-Meteo. */
export function useWeather() {
  const { user } = useStore();
  const place = weatherPlace(user?.location);
  const { data: weather, isLoading } = useSWR(place ? ["swift:weather", place] : null, () => loadWeather(place), {
    refreshInterval: 30 * 60_000,
    shouldRetryOnError: false,
  });
  return { place, weather, isLoading };
}

