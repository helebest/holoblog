import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";
import sharp from "sharp";
import { MAX_POST_IMAGE_WIDTH } from "../src/utils/rehypeLeadImage.js";

export const EXPECTED_HEADERS_RULE = [
  "/_astro/*",
  "  Cache-Control: public, max-age=604800, immutable",
].join("\n");

const RASTER_EXTENSIONS = new Set([
  ".webp",
  ".jpg",
  ".jpeg",
  ".png",
  ".avif",
  ".gif",
]);

const OG_META_NAMES = new Set(["og:image", "twitter:image"]);
const CONCURRENCY = 32;

function getAttr(node, name) {
  if (!Array.isArray(node?.attrs)) return undefined;
  return node.attrs.find(attr => attr.name === name)?.value;
}

function walkHtmlFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtmlFiles(fullPath, out);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      out.push(fullPath);
    }
  }
  return out;
}

function walkNodes(node, visitor) {
  if (!node) return;
  visitor(node);
  if (Array.isArray(node.childNodes)) {
    for (const child of node.childNodes) {
      walkNodes(child, visitor);
    }
  }
}

function toAstroPathname(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  let pathname = rawUrl.trim();
  if (/^https?:\/\//i.test(pathname)) {
    try {
      pathname = new URL(pathname).pathname;
    } catch {
      return null;
    }
  }
  pathname = pathname.split(/[?#]/, 1)[0];
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    // Keep raw pathname if percent-encoding is malformed.
  }
  return pathname.startsWith("/_astro/") ? pathname : null;
}

function parseSrcsetEntries(srcset) {
  if (!srcset) return [];
  return srcset
    .split(",")
    .map(part => part.trim())
    .filter(Boolean)
    .map(part => {
      const [url, descriptor] = part.split(/\s+/);
      return { url, descriptor };
    });
}

async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      results[idx] = await fn(items[idx], idx);
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
}

export async function verifyImageVariants(
  distDir = path.resolve(process.cwd(), "dist"),
  maxWidth = MAX_POST_IMAGE_WIDTH
) {
  const errors = [];

  // 1. Verify dist/_headers exists and matches the exact /_astro/* 7-day immutable rule.
  const headersPath = path.join(distDir, "_headers");
  if (!fs.existsSync(headersPath)) {
    errors.push(`Missing headers file: ${headersPath}`);
  } else {
    const normalized = fs
      .readFileSync(headersPath, "utf8")
      .replace(/\r\n/g, "\n")
      .trim();
    if (normalized !== EXPECTED_HEADERS_RULE) {
      errors.push(
        `Unexpected ${headersPath} contents.\nExpected:\n${EXPECTED_HEADERS_RULE}\nActual:\n${normalized}`
      );
    }
  }

  // 2. Parse built HTML to inspect <img> srcset descriptors and separate raw og:image assets.
  const imgAstroPaths = new Set();
  const ogMetaAstroPaths = new Set();

  if (fs.existsSync(distDir)) {
    const htmlFiles = walkHtmlFiles(distDir);
    for (const htmlFile of htmlFiles) {
      const relHtml = path.relative(distDir, htmlFile);
      const doc = parse(fs.readFileSync(htmlFile, "utf8"));
      walkNodes(doc, node => {
        if (node.tagName === "meta") {
          const prop = getAttr(node, "property") || getAttr(node, "name");
          if (prop && OG_META_NAMES.has(prop)) {
            const astroPath = toAstroPathname(getAttr(node, "content"));
            if (astroPath) ogMetaAstroPaths.add(astroPath);
          }
          return;
        }
        if (node.tagName !== "img") return;

        const srcAstro = toAstroPathname(getAttr(node, "src"));
        if (srcAstro) imgAstroPaths.add(srcAstro);

        for (const { url, descriptor } of parseSrcsetEntries(
          getAttr(node, "srcset")
        )) {
          const srcsetAstro = toAstroPathname(url);
          if (srcsetAstro) imgAstroPaths.add(srcsetAstro);

          const widthMatch = descriptor?.match(/^(\d+)w$/);
          if (widthMatch) {
            const declaredWidth = Number.parseInt(widthMatch[1], 10);
            if (declaredWidth > maxWidth) {
              errors.push(
                `${relHtml}: <img> srcset declares ${declaredWidth}w (> ${maxWidth}w) for ${url}`
              );
            }
          }
        }
      });
    }
  }

  // 3. Verify all referenced <img> /_astro/* files exist and check every raster image under dist/_astro.
  const astroDir = path.join(distDir, "_astro");
  if (!fs.existsSync(astroDir)) {
    errors.push(`Missing directory: ${astroDir}`);
    return { checkedCount: 0, skippedOgCount: 0, errors };
  }

  for (const astroPath of imgAstroPaths) {
    const fullPath = path.join(distDir, astroPath.slice(1));
    if (!fs.existsSync(fullPath)) {
      errors.push(`HTML references missing image asset: ${astroPath}`);
    }
  }

  const rasterFiles = fs
    .readdirSync(astroDir, { withFileTypes: true })
    .filter(
      entry =>
        entry.isFile() &&
        RASTER_EXTENSIONS.has(path.extname(entry.name).toLowerCase())
    )
    .map(entry => entry.name);

  let checkedCount = 0;
  let skippedOgCount = 0;

  await mapWithConcurrency(rasterFiles, CONCURRENCY, async filename => {
    const ext = path.extname(filename).toLowerCase();
    const assetPath = `/_astro/${filename}`;
    // Untouched raw frontmatter ogImage assets are only referenced in <meta> og/twitter tags,
    // never in <img>, and are not WebP image variants.
    const isOgOnlyRawAsset =
      ext !== ".webp" &&
      ogMetaAstroPaths.has(assetPath) &&
      !imgAstroPaths.has(assetPath);
    if (isOgOnlyRawAsset) {
      skippedOgCount++;
      return;
    }

    checkedCount++;
    const fullPath = path.join(astroDir, filename);
    const meta = await sharp(fullPath).metadata();
    const isRotated =
      typeof meta.orientation === "number" &&
      meta.orientation >= 5 &&
      meta.orientation <= 8;
    const width = isRotated ? meta.height : meta.width;
    const height = isRotated ? meta.width : meta.height;

    if (typeof width !== "number" || width <= 0) {
      errors.push(`${assetPath}: could not read raster width metadata`);
      return;
    }
    if (width > maxWidth) {
      errors.push(
        `${assetPath}: width ${width}px exceeds max ${maxWidth}px (${width}x${height}, ${meta.format})`
      );
    }
  });

  return { checkedCount, skippedOgCount, errors };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const distDir = process.argv[2]
    ? path.resolve(process.cwd(), process.argv[2])
    : path.resolve(process.cwd(), "dist");
  const { checkedCount, skippedOgCount, errors } =
    await verifyImageVariants(distDir);

  if (errors.length > 0) {
    process.stderr.write(
      `Image variant check failed with ${errors.length} issue(s):\n`
    );
    for (const error of errors) {
      process.stderr.write(`  - ${error}\n`);
    }
    process.exit(1);
  }

  process.stdout.write(
    `Image variant check passed: ${checkedCount} raster asset(s) <= ${MAX_POST_IMAGE_WIDTH}px` +
      (skippedOgCount > 0
        ? ` (${skippedOgCount} raw og:image asset(s) excluded)`
        : "") +
      ", dist/_headers verified.\n"
  );
}
