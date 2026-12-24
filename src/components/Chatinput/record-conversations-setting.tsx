import { useId } from "react";
import { Switch } from "@/components/ui/switch";
import { useRecordConversations } from "@/features/voice/recording/preference";
import { swiftRowHelp, swiftRowTitle, swiftSwitch } from "@/components/modal/chat-settings/swift-styles";
import { cn } from "@/utility";

/**
 * "Record conversations", as in the mobile app's chat and call settings.
 * It applies from the next call; one in progress keeps recording (or not).
 */
export function RecordConversationsSetting({ swift = false }: { swift?: boolean } = {}) {
  const { enabled, setEnabled, userKey } = useRecordConversations();
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h3 id={`${id}-label`} className={swift ? swiftRowTitle : "font-geist text-sm font-medium leading-5 text-text-neutral-strong"}>
          Record conversations
        </h3>
        <p id={`${id}-help`} className={cn(swift ? swiftRowHelp : "font-geist text-sm leading-5 text-text-neutral-weaker", swift && "mt-0.5")}>
          Save each conversation to Stories with its audio.
        </p>
      </div>
      <Switch
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-help`}
        checked={enabled}
        disabled={!userKey}
        onCheckedChange={setEnabled}
        className={swift ? swiftSwitch : undefined}
      />
    </div>
  );
}
