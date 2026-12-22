import overviewSvg from "./art/overview.svg?raw";
import chatArt from "./art/chat.svg";
import storiesArt from "./art/stories.svg";
import topicsArt from "./art/topics.svg";

export type DockPlace = "overview" | "chat" | "stories" | "topics";

const images = { chat: chatArt, stories: storiesArt, topics: topicsArt };

/** The dock's four illustrations, from the Swift design. The Overview tile shows today's date. */
export function DockArt({ place, className }: { place: DockPlace; className?: string }) {
  if (place === "overview") {
    const markup = overviewSvg.replace(/>\d{1,2}<\/text>/, `>${new Date().getDate()}</text>`);
    return <span aria-hidden className={className} dangerouslySetInnerHTML={{ __html: markup }} />;
  }
  return <img src={images[place]} alt="" aria-hidden draggable={false} className={className} />;
}
