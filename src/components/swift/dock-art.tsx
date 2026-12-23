import overviewSvg from "./art/overview.svg?raw";
import chatSvg from "./art/chat.svg?raw";
import storiesSvg from "./art/stories.svg?raw";
import topicsSvg from "./art/topics.svg?raw";

export type DockPlace = "overview" | "chat" | "stories" | "topics";

/** Wraps the first match of `pattern` in a group the dock's hover motion can move on its own. */
function part(markup: string, pattern: RegExp, name: string) {
  const match = markup.match(pattern);
  if (!match || match.index === undefined) return markup;
  return `${markup.slice(0, match.index)}<g data-part="${name}">${match[0]}</g>${markup.slice(match.index + match[0].length)}`;
}

/**
 * The drawings, split into the pieces that move on hover:
 * Overview's top-right and bottom-left tiles trade places; Chat's orange bubble comes to the front
 * while the dots ripple; Stories' back photo is brought forward; Topics' needle spins.
 */
const art: Record<DockPlace, string> = {
  overview: [
    (m: string) => part(m, /<rect x="8" y="25"[\s\S]*?<circle cx="17\.5" cy="32" r="1\.6"[^>]*\/>/, "ov-left"),
    (m: string) => part(m, /<rect x="29" y="7"[\s\S]*?<path d="M31\.5 11\.5h6M31\.5 14\.5h4"[^>]*\/>/, "ov-top-right"),
  ].reduce((m, step) => step(m), overviewSvg),
  chat: (() => {
    const back = chatSvg.match(/<path d="M22 6h16[\s\S]*?<path d="M24 8h12[^>]*\/>/)?.[0] ?? "";
    let m = part(chatSvg, /<path d="M22 6h16[\s\S]*?<path d="M24 8h12[^>]*\/>/, "ch-back");
    m = m.replace(/<circle cx="(12|19|26)" cy="27\.5"/g, (s, x) => s.replace("<circle", `<circle data-part="ch-dot" data-dot="${x}"`));
    m = part(m, /<path d="M10 17h18[\s\S]*<path d="M8 19h22[^>]*\/>/, "ch-front");
    // A copy of the orange bubble above the white one, shown only while they trade places.
    return m.replace(/<\/g><\/svg>\s*$/, `<g data-part="ch-back-top">${back}</g></g></svg>`);
  })(),
  stories: (() => {
    const backPattern = /<g transform="matrix\(0\.981627[\s\S]*?<\/g>/;
    const back = storiesSvg.match(backPattern)?.[0] ?? "";
    let m = part(storiesSvg, backPattern, "ph-back");
    m = part(m, /<g transform="matrix\(0\.992546[\s\S]*?<\/g>/, "ph-front");
    // The back photo again, on top, for the moment it is brought forward.
    return m.replace(/<\/g><\/svg>\s*$/, `<g data-part="ph-back-top">${back}</g></g></svg>`);
  })(),
  topics: part(topicsSvg, /<path d="M24 24\.5l6\.5-10-3\.8[\s\S]*?<circle cx="24" cy="24\.5" r="2"[^>]*\/>/, "tp-needle"),
};

/** The dock's four illustrations, from the Swift design. The Overview tile shows today's date. */
export function DockArt({ place, className }: { place: DockPlace; className?: string }) {
  const markup =
    place === "overview" ? art.overview.replace(/>\d{1,2}<\/text>/, `>${new Date().getDate()}</text>`) : art[place];
  return <span aria-hidden className={className} dangerouslySetInnerHTML={{ __html: markup }} />;
}
