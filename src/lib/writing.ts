import { getCollection } from "astro:content";
import { publishedOnly, sortByDate } from "./content";

/** Writing entries visible in this build: drafts dropped in prod, newest first. */
export async function getWriting() {
  return sortByDate(publishedOnly(await getCollection("writing"), import.meta.env.PROD));
}

export const formatDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
