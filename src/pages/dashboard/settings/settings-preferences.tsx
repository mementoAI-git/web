import { Smile } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { setEmojiSidebarIcons, useEmojiSidebarIcons } from "@/hooks/use-sidebar-icons";
import { useIsSwiftLayout } from "@/hooks/use-layout-mode";

/** How the app looks and behaves for you, kept on this device. */
export function SettingsPreferences() {
  const emojiIcons = useEmojiSidebarIcons();
  // Swift has no sidebar, so the icon choice doesn't apply there.
  if (useIsSwiftLayout()) return null;
  return (
    <div className="page-rise settings-tray">
      <label className="settings-tray-row cursor-pointer font-inter text-[15px] font-medium text-text-neutral-strong">
        <Smile className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col py-3">
          <span className="truncate">Emoji sidebar icons</span>
          <span className="text-[13px] font-normal text-text-neutral-weak">Swap the sidebar's line icons for emoji.</span>
        </span>
        <Switch checked={emojiIcons} onCheckedChange={setEmojiSidebarIcons} />
      </label>
    </div>
  );
}
