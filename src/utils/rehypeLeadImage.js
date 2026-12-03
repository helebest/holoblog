import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

export const POST_IMAGE_SIZES = "(max-width: 768px) 100vw, 768px";
export const POST_IMAGE_WIDTHS = [480, 768, 1200, 1600];
export const MAX_POST_IMAGE_WIDTH = 1600;
export const POST_IMAGE_QUALITY = 70;

const intrinsicWidthCache = new Map();

function isRemoteSrc(src) {
  return /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(src);
}

function isSvgSrc(src) {
  return /\.svg(?:[?#].*)?$/i.test(src);
}

function decodeImageSrc(src) {
  try {
    return decodeURI(src);
  } catch {
    return src;
  }
}

function resolveFilePath(file) {
  const raw = file?.path || file?.history?.[0];
  if (!raw) return null;
  if (raw instanceof URL) return fileURLToPath(raw);
  if (typeof raw === "string" && raw.startsWith("file://")) {
    return fileURLToPath(raw);
  }
  return typeof raw === "string" ? raw : null;
}

async function getIntrinsicWidth(resolvedPath) {
  if (intrinsicWidthCache.has(resolvedPath)) {
    return intrinsicWidthCache.get(resolvedPath);
  }
  try {
    const metadata = await sharp(resolvedPath).metadata();
    // Sharp rotates EXIF-oriented images before resizing; orientations 5-8 swap width & height.
    const isRotated =
      typeof metadata.orientation === "number" &&
      metadata.orientation >= 5 &&
      metadata.orientation <= 8;
    const width = isRotated ? metadata.height : metadata.width;
    const value = typeof width === "number" && width > 0 ? width : null;
    intrinsicWidthCache.set(resolvedPath, value);
    return value;
  } catch {
    intrinsicWidthCache.set(resolvedPath, null);
    return null;
  }
}

/**
 * Rehype plugin that optimizes Core Web Vitals (LCP, responsive sizing & weight)
 * for Markdown body images without modifying individual post files:
 *
 * - Sets `sizes` matching the article column (`max-w-3xl`), caps `widths` at
 *   `[480, 768, 1200, 1600]`, and sets WebP `quality: 70` (explicitly included
 *   in the transform props so Astro's filename hash reflects quality changes).
 * - Caps the fallback `width` at `1600` for local images wider than 1600px so
 *   Astro reuses the `1600w` variant for `src` instead of emitting an extra
 *   original-width image, while never upscaling narrower sources.
 * - Marks the first body `<img>` as eager + `fetchpriority="high"` when the
 *   post has no frontmatter `cover` (so the lead visual is not lazy-loaded).
 *
 * Note: In Astro's Markdown pipeline, user rehype plugins run *before* Astro's
 * built-in `rehypeImages()` packs `node.properties` into `__ASTRO_IMAGE_`.
 * We handle both pre-`rehypeImages` nodes (matched via `localImagePaths` /
 * `remoteImagePaths`) and pre-serialized `__ASTRO_IMAGE_` nodes.
 */
export const rehypeLeadImage = () => async (tree, file) => {
  const hasFrontmatterCover = Boolean(file?.data?.astro?.frontmatter?.cover);
  const localImagePaths = file?.data?.astro?.localImagePaths ?? [];
  const remoteImagePaths = file?.data?.astro?.remoteImagePaths ?? [];
  const filePath = resolveFilePath(file);
  let leadAssigned = hasFrontmatterCover;

  /** @type {Array<{ target: Record<string, any>, src: string, isLocal: boolean, serialize?: () => void }>} */
  const astroImageTargets = [];

  const applyAstroImageDefaults = (target, src, isLocal, serialize) => {
    target.sizes ??= POST_IMAGE_SIZES;
    if (!isSvgSrc(src)) {
      target.widths ??= [...POST_IMAGE_WIDTHS];
      target.quality ??= POST_IMAGE_QUALITY;
    }
    if (!leadAssigned) {
      target.priority = true;
      target.loading = "eager";
      target.fetchpriority = "high";
      target.decoding = "sync";
      leadAssigned = true;
    }
    astroImageTargets.push({ target, src, isLocal, serialize });
  };

  const walk = node => {
    if (!node) return;
    if (node.type === "element" && node.tagName === "img") {
      node.properties ??= {};
      const props = node.properties;

      if (typeof props.__ASTRO_IMAGE_ === "string") {
        try {
          const parsed = JSON.parse(props.__ASTRO_IMAGE_);
          const src =
            typeof parsed.src === "string" ? decodeImageSrc(parsed.src) : "";
          applyAstroImageDefaults(
            parsed,
            src,
            Boolean(src && !isRemoteSrc(src)),
            () => {
              props.__ASTRO_IMAGE_ = JSON.stringify(parsed);
            }
          );
        } catch {
          // Leave malformed attribute untouched.
        }
        return;
      }

      const rawSrc = typeof props.src === "string" ? props.src : "";
      const decodedSrc = decodeImageSrc(rawSrc);
      const isAstroLocal = Boolean(
        decodedSrc && localImagePaths.includes(decodedSrc)
      );
      const isAstroRemote = Boolean(
        decodedSrc && remoteImagePaths.includes(decodedSrc)
      );

      if (isAstroLocal || isAstroRemote) {
        applyAstroImageDefaults(props, decodedSrc, isAstroLocal);
      } else {
        props.sizes ??= POST_IMAGE_SIZES;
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

  await Promise.all(
    astroImageTargets.map(async ({ target, src, isLocal, serialize }) => {
      if (
        isLocal &&
        filePath &&
        src &&
        !isRemoteSrc(src) &&
        !isSvgSrc(src) &&
        target.width == null &&
        target.height == null
      ) {
        const resolvedPath = path.resolve(path.dirname(filePath), src);
        const intrinsicWidth = await getIntrinsicWidth(resolvedPath);
        if (intrinsicWidth && intrinsicWidth > MAX_POST_IMAGE_WIDTH) {
          target.width = MAX_POST_IMAGE_WIDTH;
        }
      }
      serialize?.();
    })
  );
};
