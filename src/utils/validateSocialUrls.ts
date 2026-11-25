import { readFileSync } from "node:fs";
import { defaultTreeAdapter, parse } from "parse5";

const { isElementNode } = defaultTreeAdapter;

type SocialMetaKey = "og:url" | "twitter:url";

const SOCIAL_META_KEYS: readonly SocialMetaKey[] = ["og:url", "twitter:url"];

function getAttr(
  attrs: ReadonlyArray<{ name: string; value: string }>,
  name: string
): string | undefined {
  return attrs.find(attr => attr.name.toLowerCase() === name)?.value;
}

function readSocialMetaValues(file: URL, metaKey: SocialMetaKey): string[] {
  const document = parse(readFileSync(file, "utf8"));
  const html = document.childNodes
    .filter(isElementNode)
    .find(node => node.tagName === "html");
  const head = html?.childNodes
    .filter(isElementNode)
    .find(node => node.tagName === "head");

  const metas =
    head?.childNodes.filter(isElementNode).filter(node => {
      if (node.tagName !== "meta") return false;
      const property = getAttr(node.attrs, "property")?.trim().toLowerCase();
      if (property === metaKey) return true;
      if (metaKey === "twitter:url") {
        const name = getAttr(node.attrs, "name")?.trim().toLowerCase();
        return name === metaKey;
      }
      return false;
    }) ?? [];

  return metas.map(node => getAttr(node.attrs, "content")?.trim() ?? "");
}

function resolvePageUrl(file: URL, outDir: URL, siteRoot: URL): URL {
  if (!file.href.startsWith(outDir.href)) {
    throw new Error(`HTML file is outside ${outDir.href}`);
  }
  const relative = file.href
    .slice(outDir.href.length)
    .replace(/(?:^|\/)index\.html$/, match =>
      match.startsWith("/") ? "/" : ""
    );
  return new URL(`./${relative}`, siteRoot);
}

function validateMetaValue(
  raw: string,
  metaKey: SocialMetaKey,
  expected: URL
): string | null {
  if (!raw || !/^https?:\/\//i.test(raw)) {
    return `${metaKey} must be a full HTTP(S) URL matching ${expected.href}, got ${JSON.stringify(raw)}`;
  }

  const parsed = URL.parse(raw);
  if (
    !parsed ||
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.search ||
    parsed.hash
  ) {
    return `${metaKey} must be a clean absolute URL without query or fragment, got ${JSON.stringify(raw)}`;
  }

  if (
    parsed.href !== expected.href ||
    (expected.pathname.endsWith("/") && !raw.endsWith("/"))
  ) {
    return `${metaKey} points to ${raw}, expected ${expected.href}`;
  }

  return null;
}

/**
 * Verifies that every built HTML page emits self-referencing `og:url` and
 * `twitter:url` meta tags pointing to the site's own full URL (including the
 * trailing slash for directory pages), even when `<link rel="canonical">`
 * points to an external source.
 */
export function validateSocialUrls(
  outDir: URL,
  siteRoot: URL,
  htmlFiles: URL[]
) {
  const issues: string[] = [];
  const seen = new Set<string>();

  for (const file of htmlFiles) {
    if (seen.has(file.href)) continue;
    seen.add(file.href);

    let page: URL;
    try {
      page = resolvePageUrl(file, outDir, siteRoot);
    } catch (error) {
      issues.push(
        `${file.href}: ${error instanceof Error ? error.message : String(error)}`
      );
      continue;
    }

    for (const metaKey of SOCIAL_META_KEYS) {
      try {
        const values = readSocialMetaValues(file, metaKey);
        if (values.length !== 1) {
          issues.push(
            `${page.href}: expected one ${metaKey} meta tag in <head>, found ${values.length}`
          );
          continue;
        }
        const error = validateMetaValue(values[0], metaKey, page);
        if (error) {
          issues.push(`${page.href}: ${error}`);
        }
      } catch (error) {
        issues.push(
          `${page.href}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }
  }

  if (seen.size === 0) {
    issues.push("No built HTML pages provided for social URL validation");
  }

  if (issues.length) {
    throw new Error(
      `Social URL validation failed:\n${issues.map(issue => `- ${issue}`).join("\n")}`
    );
  }
}
