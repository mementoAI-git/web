import { useSyncExternalStore } from "react";

/**
 * Text the app keeps in code (menu labels, pop-up messages) rather than in markup,
 * which the translation compiler can't see. The phrasebooks list it as markup so it
 * gets translated, and publish the results here, keyed by the English text.
 */
const books = new Map<string, Map<string, string>>();
let table = new Map<string, string>();
let version = 0;
const listeners = new Set<() => void>();

export function publishPhrases(book: string, entries: Map<string, string>) {
  books.set(book, entries);
  table = new Map([...books.values()].flatMap((entries) => [...entries]));
  version += 1;
  listeners.forEach((listener) => listener());
}

/** The English text in the chosen language, or as is when there's no translation for it. */
export function translatePhrase(text: string): string {
  return table.get(text) ?? text;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** `translatePhrase`, re-rendering when the language or its translations change. */
export function usePhrase(): (text: string) => string {
  useSyncExternalStore(subscribe, () => version, () => 0);
  return translatePhrase;
}
