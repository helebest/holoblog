import type { CollectionEntry } from "astro:content";
import { postFilter } from "./postFilter";
import { slugifyStr } from "./slugify";

export type TagInfo = {
  tag: string;
  tagName: string;
  count: number;
};

/**
 * Builds a de-duplicated, sorted tag list with post counts from posts.
 *
 * - Drafts and scheduled posts are excluded via `postFilter()`
 * - `tag` is the slug used in URLs; `tagName` is the original label for display
 * - Uniqueness is based on the slug (so differently-cased labels collapse)
 */
export function getUniqueTags(posts: CollectionEntry<"posts">[]): TagInfo[] {
  const map = new Map<string, TagInfo>();

  for (const post of posts.filter(postFilter)) {
    const seenInPost = new Set<string>();
    for (const rawTag of post.data.tags) {
      const slug = slugifyStr(rawTag);
      if (seenInPost.has(slug)) continue;
      seenInPost.add(slug);

      const existing = map.get(slug);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(slug, { tag: slug, tagName: rawTag, count: 1 });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => a.tag.localeCompare(b.tag));
}
