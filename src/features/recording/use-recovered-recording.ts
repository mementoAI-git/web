import { useEffect, useState } from "react";
import { recordingJournal, type RecoveredTake } from "./recording-journal";

/** Says what was kept, in the mobile app's words. */
export function recoveredTakeMessage(take: Pick<RecoveredTake, "startedAt">) {
  const time = new Date(take.startedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `Memento closed while you were recording at ${time}. Your recording is saved and ready to add.`;
}

/**
 * A take kept under `key` from last time (the tab closed, or the page was left
 * mid-recording), until it's taken or discarded.
 */
export function useRecoveredRecording(key: string | undefined) {
  const [recovered, setRecovered] = useState<RecoveredTake | null>(null);
  useEffect(() => {
    setRecovered(null);
    if (!key) return;
    let active = true;
    void recordingJournal.recover(key).then((take) => {
      if (active && take) setRecovered(take);
    });
    return () => {
      active = false;
    };
  }, [key]);
  /** Hands the take over and forgets it. */
  const take = () => {
    const current = recovered;
    setRecovered(null);
    if (key) void recordingJournal.finish(key);
    return current;
  };
  const discard = () => {
    setRecovered(null);
    if (key) void recordingJournal.finish(key);
  };
  return { recovered, take, discard };
}
