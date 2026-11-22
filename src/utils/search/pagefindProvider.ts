import type {
  PagefindItem,
  PagefindRecallResult,
  PagefindSearchProvider,
  SearchSubResult,
} from "./types.ts";

interface RawPagefindSubResult {
  title?: string;
  url?: string;
  excerpt?: string;
}

interface RawPagefindFragment {
  url: string;
  excerpt: string;
  meta?: {
    title?: string;
  };
  sub_results?: RawPagefindSubResult[];
}

interface RawPagefindSearchHit {
  id: string;
  score: number;
  data: () => Promise<RawPagefindFragment>;
}

interface RawPagefindModule {
  init?: () => Promise<void>;
  options?: (opts: Record<string, unknown>) => Promise<void>;
  search: (term: string) => Promise<{ results: RawPagefindSearchHit[] } | null>;
}

const DEFAULT_PAGE_SIZE = 8;
const MAX_SUB_RESULTS = 3;

function mapFragmentToItem(
  hit: RawPagefindSearchHit,
  fragment: RawPagefindFragment
): PagefindItem {
  const title = fragment.meta?.title?.trim() || fragment.url;
  const rawSubs = Array.isArray(fragment.sub_results)
    ? fragment.sub_results
    : [];

  // Exclude the top-level duplicate sub-result matching the page itself.
  const subResults: SearchSubResult[] = rawSubs
    .filter(sub => sub.url && sub.url !== fragment.url && sub.title)
    .slice(0, MAX_SUB_RESULTS)
    .map(sub => ({
      title: sub.title!.trim(),
      url: sub.url!,
      excerptHtml: sub.excerpt,
    }));

  return {
    id: hit.id,
    url: fragment.url,
    title,
    excerptHtml: fragment.excerpt ?? "",
    subResults,
    score: hit.score,
  };
}

/**
 * Creates a standalone Pagefind search provider powered directly by
 * `<bundlePath>pagefind.js` so full-text search stays completely decoupled from
 * UI chrome and from any external AI provider.
 */
export function createPagefindProvider(
  bundlePath: string,
  pageSize = DEFAULT_PAGE_SIZE
): PagefindSearchProvider {
  const normalizedBundle = bundlePath.endsWith("/")
    ? bundlePath
    : `${bundlePath}/`;
  let modulePromise: Promise<RawPagefindModule> | null = null;

  async function loadModule(): Promise<RawPagefindModule> {
    if (!modulePromise) {
      modulePromise = (async () => {
        const scriptUrl = `${normalizedBundle}pagefind.js`;
        const mod = (await import(
          /* @vite-ignore */ scriptUrl
        )) as RawPagefindModule;
        if (typeof mod.options === "function") {
          await mod.options({ basePath: normalizedBundle });
        }
        if (typeof mod.init === "function") {
          await mod.init();
        }
        return mod;
      })().catch(error => {
        modulePromise = null;
        throw error;
      });
    }
    return modulePromise;
  }

  async function resolveSlice(
    hits: RawPagefindSearchHit[],
    loadedItems: PagefindItem[],
    offset: number
  ): Promise<PagefindRecallResult> {
    const slice = hits.slice(offset, offset + pageSize);
    const resolved = await Promise.all(
      slice.map(async hit => {
        const fragment = await hit.data();
        return mapFragmentToItem(hit, fragment);
      })
    );
    const items = [...loadedItems, ...resolved];
    const nextOffset = offset + slice.length;
    const hasMore = nextOffset < hits.length;

    return {
      items,
      totalCount: hits.length,
      hasMore,
      ...(hasMore
        ? {
            loadMore: () => resolveSlice(hits, items, nextOffset),
          }
        : {}),
    };
  }

  return {
    async search(query: string): Promise<PagefindRecallResult> {
      const trimmed = query.trim();
      if (!trimmed) {
        return { items: [], totalCount: 0, hasMore: false };
      }

      const mod = await loadModule();
      const response = await mod.search(trimmed);
      const hits = response?.results ?? [];
      return resolveSlice(hits, [], 0);
    },
  };
}
