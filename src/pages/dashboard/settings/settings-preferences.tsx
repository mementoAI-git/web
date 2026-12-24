import { Languages, Palette, Smile } from "lucide-react";
import { themeOptions } from "@/components/theme-options";
import { useTheme } from "@/contexts/theme";
import type { ThemePreference } from "@/lib/theme";
import { useLingoContext } from "@lingo.dev/compiler/react";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setEmojiSidebarIcons, useEmojiSidebarIcons } from "@/hooks/use-sidebar-icons";
import { useIsSwiftLayout } from "@/hooks/use-layout-mode";
import { NotificationRows } from "./notification-preferences";

const rowClass = "settings-tray-row font-inter text-[15px] font-medium text-text-neutral-strong";

/** Each language named in itself, so it reads the same whichever is chosen. */
const languages = [
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
];

function LanguageRow() {
  const { locale, setLocale } = useLingoContext();
  return (
    <div className={rowClass}>
      <Languages className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
      <span id="preferences-language" className="min-w-0 flex-1 truncate">Language</span>
      <Select value={locale} onValueChange={(code) => void setLocale(code as typeof locale)}>
        <SelectTrigger aria-labelledby="preferences-language" className="min-w-32 rounded-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end" className="z-[120]">
          {languages.map(({ code, name }) => (
            <SelectItem key={code} value={code}>{name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** The colour theme, the same choice as in the account menu. */
function ThemeRow() {
  const { theme, setTheme } = useTheme();
  return (
    <div className={rowClass}>
      <Palette className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
      <span id="preferences-theme" className="min-w-0 flex-1 truncate">Theme</span>
      <Select value={theme} onValueChange={(value) => setTheme(value as ThemePreference)}>
        <SelectTrigger aria-labelledby="preferences-theme" className="min-w-32 rounded-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end" className="z-[120]">
          {themeOptions.map(({ value, label }) => (
            <SelectItem key={value} value={value}>{label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** How the app looks and behaves for you, kept on this device. */
export function SettingsPreferences() {
  const emojiIcons = useEmojiSidebarIcons();
  const swift = useIsSwiftLayout();
  return (
    <>
    <div className="page-rise settings-tray">
      <ThemeRow />
      <LanguageRow />
      {/* Swift has no sidebar, so the icon choice doesn't apply there. */}
      {swift ? null : (
        <label className={`${rowClass} cursor-pointer`}>
          <Smile className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
          <span className="flex min-w-0 flex-1 flex-col py-3">
            <span className="truncate">Emoji sidebar icons</span>
            <span className="text-[13px] font-normal text-text-neutral-weak">Swap the sidebar's line icons for emoji.</span>
          </span>
          <Switch checked={emojiIcons} onCheckedChange={setEmojiSidebarIcons} />
        </label>
      )}
    </div>
    <section aria-labelledby="preferences-notifications" className="page-rise flex flex-col gap-2">
      <h2 id="preferences-notifications" className="px-5 font-inter text-xs font-medium text-text-neutral-weaker">Notifications</h2>
      <div className="settings-tray">
        <NotificationRows />
      </div>
    </section>
    </>
  );
}
