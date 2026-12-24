import dayjs from "dayjs";

/**
 * The period a story falls in, as iOS Notes groups notes: Today, Yesterday, Previous 7 days,
 * Previous 30 days, then each month, with the year once it isn't this year.
 */
export function storyPeriod(createdAt: string | undefined, now = dayjs()) {
  const date = dayjs(createdAt);
  if (!date.isValid()) return "Earlier";
  const days = now.startOf("day").diff(date.startOf("day"), "day");
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return "Previous 7 days";
  if (days < 30) return "Previous 30 days";
  return date.format(date.year() === now.year() ? "MMMM" : "MMMM YYYY");
}
