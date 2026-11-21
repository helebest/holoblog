import { readFileSync } from "node:fs";
import { Readable } from "node:stream";
import { defaultTreeAdapter, parse } from "parse5";
import { parseSitemap, parseSitemapIndex } from "sitemap";

const { isElementNode } = defaultTreeAdapter;

function readCanonical(file: URL, page: URL): string {
  const document = parse(readFileSync(file, "utf8"));
  const html = document.childNodes
    .filter(isElementNode)
    .find(node => node.tagName === "html");
  const head = html?.childNodes
    .filter(isElementNode)
    .find(node => node.tagName === "head");
  const links =
    head?.childNodes.filter(isElementNode).filter(
      node =>
        node.tagName === "link" &&
        node.attrs
          .find(attr => attr.name === "rel")
          ?.value.toLowerCase()
          .split(/\s+/)
          .includes("canonical")
    ) ?? [];

  if (links.length !== 1) {
    throw new Error(`expected one canonical in <head>, found ${links.length}`);
  }

  const href = links[0].attrs.find(attr => attr.name === "href")?.value.trim();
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
    if (listed.has(page.href)) continue;

    try {
      if (readCanonical(file, page) === page.href) {
        issues.push(
          `${page.href}: published post points to itself and is missing from Sitemap`
        );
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
