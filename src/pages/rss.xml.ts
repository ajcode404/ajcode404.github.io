import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { profile } from "../data/profile";
import { getWriting } from "../lib/writing";
import { href, absoluteUrl } from "../lib/url";

export async function GET(context: APIContext) {
  const posts = await getWriting();
  return rss({
    title: `${profile.name} · Writing`,
    description: profile.tagline,
    site: absoluteUrl("/", context.site!),
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: href(`/writing/${post.id}/`),
      categories: post.data.tags,
    })),
  });
}
