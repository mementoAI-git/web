import { PhoneCall } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SearchIcon } from "@/components/icons";
import { useModal } from "@/hooks/use-modal";
import { useStore } from "@/hooks/use-store";
import { useVoiceSession } from "@/contexts/voice-session";
import lightBulbIcon from "@/assets/icon/sidebar/light-bulb.svg";

const tileClass =
  "settings-card flex min-h-[72px] flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 font-inter text-sm font-medium text-text-neutral-strong transition-colors hover:bg-fill-neutral-weak focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong motion-reduce:transition-none";

/** Voice, Insights and Search under the profile, as in the app's Settings. */
export function SettingsQuickActions() {
  const navigate = useNavigate();
  const { open } = useModal();
  const { user } = useStore();
  const voice = useVoiceSession();

  const startVoice = () => {
    if (voice) voice.start({ memoryId: user?.primary_conversation_id ?? null });
    else navigate("/overview");
  };

  return (
    <div className="flex gap-2.5" role="group" aria-label="Shortcuts">
      <button type="button" className={tileClass} onClick={startVoice} aria-label="Voice">
        <PhoneCall className="size-[22px]" strokeWidth={1.75} aria-hidden />
        Voice
      </button>
      <button type="button" className={tileClass} onClick={() => navigate("/insights")} aria-label="Insights">
        <img src={lightBulbIcon} alt="" aria-hidden className="size-6" />
        Insights
      </button>
      <button type="button" className={tileClass} onClick={() => open?.("search-memory")} aria-label="Search">
        <SearchIcon aria-hidden className="size-6" />
        Search
      </button>
    </div>
  );
}
