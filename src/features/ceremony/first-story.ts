import endpoint from "@/api/endpoint";
import { fetcher } from "@/api/fetcher";

const celebratedKey = (userId: string) => `memento.first-story-celebrated.${userId}`;

/**
 * True once per account, right after the member saves their very first story,
 * as in the mobile app. The story list must hold only the story just saved.
 */
export async function shouldCelebrateFirstStory(userId: string | undefined): Promise<boolean> {
  if (!userId) return false;
  try {
    if (localStorage.getItem(celebratedKey(userId))) return false;
  } catch {
    // Storage unavailable: the story count below still guards repeats.
  }
  try {
    const response = await fetcher<{ totalDocs?: number; docs?: unknown[] }>(`${endpoint.stories}?page=1&limit=2`);
    const total = response?.data?.totalDocs ?? response?.data?.docs?.length;
    if (total !== 1) return false;
  } catch {
    return false;
  }
  try {
    localStorage.setItem(celebratedKey(userId), new Date().toISOString());
  } catch {
    // Celebrate anyway.
  }
  return true;
}
