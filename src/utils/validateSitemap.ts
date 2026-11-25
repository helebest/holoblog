import { readFileSync } from "node:fs";
import { Readable } from "node:stream";
import { defaultTreeAdapter, parse } from "parse5";
import { parseSitemap, parseSitemapIndex } from "sitemap";
import {
  isExternalSourceUrl,
  isPostSourceType,
  POST_SOURCE_META_NAME,
  type PostSourceType,
} from "./postSource.ts";

const { isElementNode } = defaultTreeAdapter;

function getAttr(
  attrs: ReadonlyArray<{ name: string; value: string }>,
  name: string
): string | undefined {
  return attrs.find(attr => attr.name.toLowerCase() === name)?.value;
}

function readHeadNodes(file: URL) {
  const document = parse(readFileSync(file, "utf8"));
  const html = document.childNodes
    .filter(isElementNode)
    .find(node => node.tagName === "html");
  const head = html?.childNodes
    .filter(isElementNode)
    .find(node => node.tagName === "head");
  return head?.childNodes.filter(isElementNode) ?? [];
}

function readCanonicalFromHead(
  headNodes: ReturnType<typeof readHeadNodes>,
  page: URL
): string {
  const links = headNodes.filter(
    node =>
      node.tagName === "link" &&
      getAttr(node.attrs, "rel")
        ?.toLowerCase()
        .split(/\s+/)
        .includes("canonical")
  );

  if (links.length !== 1) {
    throw new Error(`expected one canonical in <head>, found ${links.length}`);
  }

  const href = getAttr(links[0].attrs, "href")?.trim();
  const canonical = href ? URL.parse(href, page) : null;
  if (
    !canonical ||
    !["http:", "https:"].includes(canonical.protocol) ||
    canonical.href.includes("#")
  ) {
    throw new Error(`invalid canonical URL ${JSON.stringify(href ?? "")}`);
  }
  return canonical.href;
}

function readCanonical(file: URL, page: URL): string {
  return readCanonicalFromHead(readHeadNodes(file), page);
}

function readPostSourceTypeFromHead(
  headNodes: ReturnType<typeof readHeadNodes>
): PostSourceType {
  const metas = headNodes.filter(
    node =>
      node.tagName === "meta" &&
      getAttr(node.attrs, "name")?.trim().toLowerCase() ===
        POST_SOURCE_META_NAME
  );

  if (metas.length !== 1) {
    throw new Error(
      `expected one ${POST_SOURCE_META_NAME} meta tag in <head>, found ${metas.length}`
    );
  }

  const value = getAttr(metas[0].attrs, "content")?.trim() ?? "";
  if (!isPostSourceType(value)) {
    throw new Error(
      `invalid ${POST_SOURCE_META_NAME} ${JSON.stringify(value)}`
    );
  }
  return value;
}

function readSiteLocation(value: string, siteRoot: URL): URL {
  const url = URL.parse(value);
  if (
    !url ||
    url.origin !== siteRoot.origin ||
    !url.pathname.startsWith(siteRoot.pathname) ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      `Sitemap URL is outside ${siteRoot.href} or contains a query or fragment: ${value}`
    );
  }
  return url;
}

export async function validateSitemap(
  outDir: URL,
  siteRoot: URL,
  publishedPostFiles: URL[],
  filenameBase = "sitemap"
) {
  const index = new URL(`./${filenameBase}-index.xml`, outDir);
  const sitemaps = await parseSitemapIndex(Readable.from(readFileSync(index)));
  const listed = new Set<string>();
  const issues: string[] = [];

  for (const { url } of sitemaps) {
    const sitemap = readSiteLocation(url, siteRoot);
    const relative = sitemap.pathname.slice(siteRoot.pathname.length);
    const entries = await parseSitemap(
      Readable.from(readFileSync(new URL(`./${relative}`, outDir)))
    );
    for (const entry of entries) {
      try {
        const page = readSiteLocation(entry.url, siteRoot);
        listed.add(page.href);
        const path = page.pathname
          .slice(siteRoot.pathname.length)
          .replace(/\/$/, "");
        const output = new URL(
          path ? `./${path}/index.html` : "./index.html",
          outDir
        );
        const canonical = readCanonical(output, page);
        if (canonical !== page.href) {
          issues.push(
            `${page.href}: listed in Sitemap, canonical points to ${canonical}`
          );
        }
      } catch (error) {
        issues.push(
          `${entry.url}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }
  }

  if (listed.size === 0) issues.push("Sitemap contains no page URLs");

  for (const file of publishedPostFiles) {
    const relative = file.href
      .slice(outDir.href.length)
      .replace(/index\.html$/, "");
    const page = new URL(`./${relative}`, siteRoot);
    const isListed = listed.has(page.href);

    try {
      const headNodes = readHeadNodes(file);
      const sourceType = readPostSourceTypeFromHead(headNodes);
      const canonical = readCanonicalFromHead(headNodes, page);

      if (sourceType === "original" || sourceType === "translation") {
        if (canonical !== page.href) {
          issues.push(
            `${page.href}: ${sourceType} post must emit self-referencing canonical, got ${canonical}`
          );
        }
        if (!isListed) {
          issues.push(
            `${page.href}: ${sourceType} post is missing from Sitemap`
          );
        }
      } else {
        if (!isExternalSourceUrl(canonical, siteRoot.href)) {
          issues.push(
            `${page.href}: reprint post must emit an external canonical URL, got ${canonical}`
          );
        }
        if (isListed) {
          issues.push(
            `${page.href}: reprint post must not be listed in Sitemap`
          );
        }
      }
    } catch (error) {
      issues.push(
        `${page.href}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  if (issues.length) {
    throw new Error(
      `Sitemap and canonical validation failed:\n${issues.map(issue => `- ${issue}`).join("\n")}`
    );
  }
}
