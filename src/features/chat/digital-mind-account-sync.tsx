import { useEffect } from "react";
import { useStore } from "@/hooks/use-store";
import { syncAiConsentFromAccount } from "./ai-consent";
import { setDigitalMindAccount, syncDigitalMindFromAccount } from "./digital-mind";

/** Tells AI requests which account's Memento name to send. Mounted once in the dashboard layout. */
export function DigitalMindAccountSync() {
  const { user } = useStore();
  // Idempotent and needed before the first chat request, so it runs during render.
  setDigitalMindAccount(user?._id);
  // What the account holds (set on the phone or another browser) wins over this browser's copy.
  useEffect(() => {
    syncDigitalMindFromAccount(user?._id, user?.digital_mind);
    syncAiConsentFromAccount(user?._id, user?.ai_consent);
  }, [user?._id, user?.digital_mind, user?.ai_consent]);
  return null;
}
