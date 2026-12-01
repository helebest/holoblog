/**
 * Rehype plugin that improves Core Web Vitals (LCP & responsive sizing) for
 * Markdown body images without modifying individual post files:
 *
 * - Sets a sensible `sizes` attribute matching the article column (`max-w-3xl`)
 *   so Astro's responsive image pipeline serves right-sized `srcset` assets.
 * - Marks the first body `<img>` as eager + `fetchpriority="high"` when the
 *   post has no frontmatter `cover` (so the lead visual is not lazy-loaded).
 */
export const rehypeLeadImage = () => (tree, file) => {
  const hasFrontmatterCover = Boolean(file.data?.astro?.frontmatter?.cover);
  let leadAssigned = hasFrontmatterCover;

  const walk = node => {
    if (!node) return;
    if (node.type === "element" && node.tagName === "img") {
      node.properties ??= {};
      const props = node.properties;

      if (typeof props.__ASTRO_IMAGE_ === "string") {
        try {
          const parsed = JSON.parse(props.__ASTRO_IMAGE_);
          parsed.sizes ??= "(max-width: 768px) 100vw, 768px";
          if (!leadAssigned) {
            parsed.priority = true;
            parsed.loading = "eager";
            parsed.fetchpriority = "high";
            parsed.decoding = "sync";
            leadAssigned = true;
          }
          props.__ASTRO_IMAGE_ = JSON.stringify(parsed);
        } catch {
          // Leave malformed attribute untouched.
        }
      } else {
        props.sizes ??= "(max-width: 768px) 100vw, 768px";
        if (!leadAssigned) {
          props.priority = true;
          props.loading = "eager";
          props.fetchpriority = "high";
          props.decoding = "sync";
          leadAssigned = true;
        }
      }
      return;
    }

    if (Array.isArray(node.children)) {
      for (const child of node.children) {
        walk(child);
      }
    }
  };

  walk(tree);
};
