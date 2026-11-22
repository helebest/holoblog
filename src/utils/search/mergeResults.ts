import type { AiSearchItem, MergedSearchItem, PagefindItem } from "./types.ts";

const DUMMY_ORIGIN = "https://holoblog.local";

/**
 * Escapes arbitrary plain text for safe HTML insertion.
 */
export function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Pagefind excerpts contain `<mark>...</mark>` highlight tags alongside escaped
 * text. Strip every tag other than `<mark>` and `</mark>` so untrusted markup
 * can never slip into the DOM.
 */
export function sanitizePagefindExcerpt(rawHtml: string): string {
  const openPlaceholder = "\u0000MARK_OPEN\u0000";
  const closePlaceholder = "\u0000MARK_CLOSE\u0000";

  const preserved = rawHtml
    .replaceAll(/<mark>/gi, openPlaceholder)
    .replaceAll(/<\/mark>/gi, closePlaceholder);

  // Unescape common entities Pagefind already escaped before re-escaping once,
  // avoiding double-escaped `&amp;lt;` while staying strictly safe.
  const decoded = preserved
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");

  return escapeHtml(decoded)
    .replaceAll(openPlaceholder, "<mark>")
    .replaceAll(closePlaceholder, "</mark>");
}

function resolveKnownOrigins(siteOrigin?: string | string[]): Set<string> {
  const origins = new Set<string>([DUMMY_ORIGIN]);
  const list = Array.isArray(siteOrigin)
    ? siteOrigin
    : siteOrigin
      ? [siteOrigin]
      : [];

  for (const candidate of list) {
    try {
      origins.add(new URL(candidate).origin.toLowerCase());
    } catch {
      // Ignore malformed origin strings
    }
  }
  return origins;
}

/**
 * Normalizes a candidate URL into a safe clickable href and a canonical dedup
 * key. Rejects non-HTTP(S) schemes such as `javascript:` or `data:`.
 */
export function normalizeSearchUrl(
  rawUrl: string,
  siteOrigin?: string | string[]
): { href: string; key: string } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Reject protocol-relative or explicitly unsafe schemes early.
  if (trimmed.startsWith("//")) return null;
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    if (!/^https?:\/\//i.test(trimmed)) return null;
  }

  const knownOrigins = resolveKnownOrigins(siteOrigin);
  const firstOrigin = Array.isArray(siteOrigin) ? siteOrigin[0] : siteOrigin;
  const baseOrigin = firstOrigin || DUMMY_ORIGIN;

  let parsed: URL;
  try {
    parsed = new URL(trimmed, baseOrigin);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  const normalizedPath = normalizePathname(parsed.pathname);
  const isSameOrigin =
    knownOrigins.has(parsed.origin.toLowerCase()) ||
    (!/^https?:\/\//i.test(trimmed) && parsed.origin === DUMMY_ORIGIN);

  if (isSameOrigin) {
    const hash = parsed.hash || "";
    const href = `${normalizedPath}${parsed.search}${hash}`;
    return { href, key: normalizedPath };
  }

  return {
    href: parsed.href,
    key: `${parsed.origin.toLowerCase()}${normalizedPath}`,
  };
}

function normalizePathname(pathname: string): string {
  let path = pathname.replace(/\/+/g, "/");
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  // Treat `/posts/foo/index.html` as `/posts/foo/`
  if (path.endsWith("/index.html")) {
    path = path.slice(0, -"index.html".length);
  }
  if (path !== "/" && !path.endsWith("/")) {
    path = `${path}/`;
  }
  try {
    return decodeURIComponent(path).toLowerCase();
  } catch {
    return path.toLowerCase();
  }
}

/**
 * Merges Pagefind results (authoritative primary order) with optional AI recall
 * results.
 *
 * Guarantees:
 * 1. Existing Pagefind result ordering is never reshuffled when AI arrives,
 *    preventing visual layout jumps while the reader is scanning/clicking.
 * 2. Overlapping URLs upgrade in-place to `sources: "both"`.
 * 3. AI-only hits are appended with `sources: "ai"` so the reader gets the
 *    union of both recall channels.
 */
export function mergeRecallResults(
  pagefindItems: PagefindItem[],
  aiItems: AiSearchItem[],
  siteOrigin?: string | string[]
): { items: MergedSearchItem[]; aiAdditionalCount: number } {
  const merged: MergedSearchItem[] = [];
  const indexByKey = new Map<string, number>();

  for (const pf of pagefindItems) {
    const normalized = normalizeSearchUrl(pf.url, siteOrigin);
    if (!normalized) continue;
    if (indexByKey.has(normalized.key)) continue;

    indexByKey.set(normalized.key, merged.length);
    merged.push({
      key: normalized.key,
      url: normalized.href,
      title: pf.title || normalized.href,
      sources: "pagefind",
      pagefind: pf,
    });
  }

  let aiAdditionalCount = 0;

  for (const ai of aiItems) {
    const normalized = normalizeSearchUrl(ai.url, siteOrigin);
    if (!normalized) continue;

    const existingIdx = indexByKey.get(normalized.key);
    if (existingIdx !== undefined) {
      const existing = merged[existingIdx];
      if (!existing.ai) {
        merged[existingIdx] = {
          ...existing,
          sources: "both",
          ai,
        };
      }
      continue;
    }

    indexByKey.set(normalized.key, merged.length);
    aiAdditionalCount += 1;
    merged.push({
      key: normalized.key,
      url: normalized.href,
      title: ai.title.trim() || normalized.href,
      sources: "ai",
      ai,
    });
  }

  return { items: merged, aiAdditionalCount };
}
