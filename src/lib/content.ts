/** Drops drafts in production builds; keeps every entry in dev so drafts can be previewed. */
export function publishedOnly<T extends { data: { draft: boolean } }>(entries: T[], isProd: boolean): T[] {
  return isProd ? entries.filter((e) => !e.data.draft) : [...entries];
}

/** Returns a new array sorted newest first. */
export function sortByDate<T extends { data: { date: Date } }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}
