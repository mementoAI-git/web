import { useEffect, type ReactElement } from "react";
import { publishPhrases } from "./phrases";

/** Reads each entry's translated text, which the compiler puts in place of the English. */
function toTable(entries: ReactElement<{ children?: unknown }>[]) {
  return new Map(entries.map((entry) => [String(entry.key), String(entry.props.children ?? entry.key)]));
}

/**
 * Labels kept in code that need translating, written as markup so the translation
 * compiler finds them. Each `key` is the English text exactly as the code has it.
 * Renders nothing.
 */
export function Phrasebook() {
  const entries = [
    // Sidebar, rail and dock.
    <span key="Overview">Overview</span>,
    <span key="Chat">Chat</span>,
    <span key="My Stories">My Stories</span>,
    <span key="Stories">Stories</span>,
    <span key="Topics">Topics</span>,
    <span key="Insights">Insights</span>,
    <span key="Settings">Settings</span>,
    <span key="Memories">Memories</span>,
    <span key="Account">Account</span>,
    <span key="Invite friends">Invite friends</span>,
    <span key="Feedback">Feedback</span>,
    <span key="Upgrade plan">Upgrade plan</span>,
    <span key="Write a story">Write a story</span>,
    <span key="Record">Record</span>,
    <span key="Talk to your Memento">Talk to your Memento</span>,
    // Settings.
    <span key="Profile">Profile</span>,
    <span key="Security">Security</span>,
    <span key="People & Groups">People &amp; Groups</span>,
    <span key="Privacy & Account">Privacy &amp; Account</span>,
    <span key="Preferences">Preferences</span>,
    <span key="Help & Community">Help &amp; Community</span>,
    // Sign in.
    <span key="Continue with Google">Continue with Google</span>,
    // Swift's top bar.
    <span key="Reflection">Reflection</span>,
  ];
  const table = toTable(entries);
  const signature = [...table.values()].join("\u0000");
  useEffect(() => {
    publishPhrases("ui", table);
    // The table is rebuilt each render; publish only when its words change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return <></>;
}
