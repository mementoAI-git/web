import type { IMemory } from "@/utility/interface";

/** Words that make a line worth keeping; the first set counts most. */
const DEEP =
  /\b(grateful|thankful|love[ds]?|proud|lesson|taught|forgive|faith|heart|family|mum|mom|mother|dad|father|grand\w*|child(hood)?|life|dream|someday|wish|never|always|remember|miss(ed)?|home)\b/gi;
const REFLECTIVE =
  /\b(hope|learn(ed|t)?|realis\w*|realiz\w*|happy|afraid|peace|rest|experience|travel\w*|friends?|young|pray\w*|tough|best|matter[s]?|felt|feel)\b/gi;
/** Talk about work, the app or the call itself, and filler, none of which reads as a keepsake. */
const NOISE =
  /\b(um+|uh+|hmm+|mm-?hmm|yeah|okay|ok|you know|i mean|test(ing)?|bug|app|apps|build(ing)?|built|feature[s]?|record(ing)?|transcri\w*|memento|agent[s]?|voice|project[s]?|client[s]?|website|design\w*|code|data|portfolio|sector|domain|trying this|this out|deploy\w*|push(ed)?|flow[s]?|screen|button|page|users?|https?)\b|\d{2,}|[@#:;[\]-]/i;

/** Your own sentences from a story: a call transcript keeps only your lines. */
export function ownSentences(body: string) {
  const doc = new DOMParser().parseFromString(body, "text/html");
  const paragraphs = [...doc.body.querySelectorAll("p")];
  const lines = paragraphs.length ? paragraphs : [doc.body];
  return lines
    .filter((p) => !/^memento\b/i.test(p.querySelector("strong")?.textContent?.trim() ?? ""))
    .map((p) => (p.textContent ?? "").replace(/^\s*you\s+/i, "").replace(/\s+/g, " ").trim())
    .flatMap((text) => text.match(/[^.!?]+[.!?]+/g) ?? [text])
    .map((sentence) => sentence.trim().replace(/[’]/g, "'"));
}

/** 0 means leave it out; higher is a line more worth reading again. */
export function quoteScore(sentence: string) {
  const words = sentence.split(" ").length;
  // A whole sentence of your own, about you, not a question to your Memento or a fragment.
  if (!/^[A-Z]/.test(sentence) || !/[.!]$/.test(sentence)) return 0;
  if (sentence.length < 40 || sentence.length > 140 || words < 8) return 0;
  if (NOISE.test(sentence) || /\byou\b/i.test(sentence) || /^(So|And|But|Oh|Well|Like)\b/.test(sentence)) return 0;
  if (!/\b(I|I'm|I've|I'd|I'll|my|me|we|our|us)\b/.test(sentence)) return 0;
  const weight = (sentence.match(DEEP)?.length ?? 0) * 3 + (sentence.match(REFLECTIVE)?.length ?? 0);
  if (!weight) return 0;
  return weight + (words >= 10 && words <= 24 ? 1 : 0);
}

/** Something you once said, worth reading again: the best lines from your stories, a new one each day. */
export function pickQuote(stories: IMemory[], day: number) {
  const lines = stories.flatMap((story) => (story.body ? ownSentences(story.body).map((text) => ({ story, text })) : []));
  // A line said more than once is a chorus or a repeated note, not a thought.
  const seen = new Map<string, number>();
  for (const line of lines) seen.set(line.text.toLowerCase(), (seen.get(line.text.toLowerCase()) ?? 0) + 1);
  const best = lines
    .filter((line) => seen.get(line.text.toLowerCase()) === 1)
    .map((line) => ({ ...line, score: quoteScore(line.text) }))
    .filter((line) => line.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);
  return best.length ? best[day % best.length] : undefined;
}
