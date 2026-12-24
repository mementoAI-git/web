import { cn } from "@/utility";

/** What each theme looks like, as a tiny screen: its background and a card on it. */
const THEME_PREVIEW: Record<string, { screen: string; card: string }> = {
  "light-sky": { screen: "linear-gradient(160deg, #8fa9d6 0%, #b9c9e6 55%, #e6e9ef 100%)", card: "rgba(255,255,255,0.75)" },
  dark: { screen: "linear-gradient(160deg, #1b1c22 0%, #111216 100%)", card: "rgba(255,255,255,0.12)" },
  "deep-sky": { screen: "linear-gradient(160deg, #0c1230 0%, #262c4a 60%, #3a3f5a 100%)", card: "rgba(255,255,255,0.14)" },
  // Follows the device: half light, half dark.
  system: { screen: "linear-gradient(135deg, #e9edf3 0%, #e9edf3 50%, #15161b 50%, #15161b 100%)", card: "rgba(127,127,127,0.35)" },
};

/** A theme as a tiny screen, ringed in the brand colour inside a checked parent marked `group/tile`. */
export function ThemeScreen({ theme, className }: { theme: string; className?: string }) {
  const preview = THEME_PREVIEW[theme];
  return (
    <span
      aria-hidden
      className={cn(
        "relative h-10 w-full overflow-hidden rounded-lg ring-1 ring-stroke-neutral-weak transition-shadow group-data-[state=checked]/tile:ring-2 group-data-[state=checked]/tile:ring-fill-brand-strong",
        className,
      )}
      style={{ background: preview?.screen }}
    >
      <span className="absolute inset-x-2 bottom-1.5 h-3 rounded-[4px]" style={{ background: preview?.card }} />
      <span className="absolute left-2 top-1.5 h-1 w-4 rounded-full" style={{ background: preview?.card }} />
    </span>
  );
}
