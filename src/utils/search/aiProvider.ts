import type {
  AiRecallOutcome,
  AiSearchItem,
  AiSearchProvider,
  AiSearchResponse,
  AntiAbuseTokenProvider,
} from "./types.ts";

export interface HttpAiSearchProviderOptions {
  endpoint?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  /**
   * Optional anti-abuse token provider (e.g. lazy Cloudflare Turnstile or
   * custom challenge adapter). Invoked only right before an explicit AI call.
   */
  getAntiAbuseToken?: AntiAbuseTokenProvider;
  /**
   * When true, fail closed (`challenge-failed`) without calling the Worker if
   * `getAntiAbuseToken` is unavailable or returns null.
   */
  requireAntiAbuseToken?: boolean;
}

const DEFAULT_TIMEOUT_MS = 4500;
const DEFAULT_LIMIT = 8;
const DEFAULT_TOKEN_BODY_FIELD = "cf-turnstile-response";

const PLACEHOLDER_PATTERN =
  /^(?:__.*__|<.*>|REPLACE_WITH_.*|YOUR_.*|TODO.*|PLACEHOLDER.*)$/i;

/**
 * Treats empty strings and explicit placeholder values as unconfigured so AI
 * search stays disabled until both real endpoint and sitekey are provided.
 */
export function isConfiguredValue(value?: string): boolean {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_PATTERN.test(trimmed);
}

function stripHtmlTags(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripSummaryHtmlTags(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function pickString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : undefined;
}

/**
 * Parses either:
 * 1) Custom blog AI search JSON:
 *    `{ summary?: string, items?: [{ url, title, snippet, score? }], results?: [...] }`
 * 2) Vertex AI Search (Discovery Engine `search` API) JSON:
 *    `{ summary?: { summaryText?: string }, results?: [{ document?: { derivedStructData?: { link, title, snippets, extractive_answers } } }] }`
 */
export function parseAiSearchPayload(
  payload: unknown
): AiSearchResponse | null {
  const root = asRecord(payload);
  if (!root) return null;

  let summary = pickString(root.summary) ?? pickString(root.answer);
  if (!summary) {
    const summaryObj = asRecord(root.summary);
    summary = pickString(summaryObj?.summaryText);
  }

  const rawList = Array.isArray(root.items)
    ? root.items
    : Array.isArray(root.results)
      ? root.results
      : null;

  if (!rawList && !summary) {
    return null;
  }

  const items: AiSearchItem[] = [];
  if (rawList) {
    for (const entry of rawList) {
      const parsed = parseAiItem(entry);
      if (parsed) {
        items.push(parsed);
      }
    }
  }

  return {
    ...(summary ? { summary: stripSummaryHtmlTags(summary) } : {}),
    items,
  };
}

function parseAiItem(entry: unknown): AiSearchItem | null {
  const obj = asRecord(entry);
  if (!obj) return null;

  // Format 1: flat `{ url, title, snippet | excerpt | description, score? }`
  const directUrl = pickString(obj.url) ?? pickString(obj.link);
  if (directUrl) {
    const title = pickString(obj.title) ?? directUrl;
    const snippet =
      pickString(obj.snippet) ??
      pickString(obj.excerpt) ??
      pickString(obj.description) ??
      "";
    const score = typeof obj.score === "number" ? obj.score : undefined;
    return {
      url: directUrl,
      title: stripHtmlTags(title),
      snippet: stripHtmlTags(snippet),
      ...(score !== undefined ? { score } : {}),
    };
  }

  // Format 2: Vertex AI Search Discovery Engine result item
  const doc = asRecord(obj.document);
  const derived = asRecord(doc?.derivedStructData);
  const structData = asRecord(doc?.structData);
  const link =
    pickString(derived?.link) ??
    pickString(structData?.url) ??
    pickString(structData?.link);

  if (!link) return null;

  const title =
    pickString(derived?.title) ?? pickString(structData?.title) ?? link;

  let snippet = "";
  if (Array.isArray(derived?.snippets)) {
    const first = asRecord(derived.snippets[0]);
    snippet = pickString(first?.snippet) ?? "";
  }
  if (!snippet && Array.isArray(derived?.extractive_answers)) {
    const first = asRecord(derived.extractive_answers[0]);
    snippet = pickString(first?.content) ?? "";
  }
  if (!snippet) {
    snippet =
      pickString(structData?.description) ??
      pickString(structData?.snippet) ??
      "";
  }

  return {
    url: link,
    title: stripHtmlTags(title),
    snippet: stripHtmlTags(snippet),
  };
}

/**
 * Creates a fully isolated HTTP AI search provider.
 * Every failure mode (unconfigured, offline, timeout, CORS, non-2xx, invalid
 * JSON) is caught internally and converted into `{ status: "degraded" }` so
 * callers can never crash or block Pagefind.
 */
export function createHttpAiSearchProvider(
  options: HttpAiSearchProviderOptions = {}
): AiSearchProvider {
  const endpoint = isConfiguredValue(options.endpoint)
    ? (options.endpoint ?? "").trim()
    : "";
  const timeoutMs =
    typeof options.timeoutMs === "number" && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const getAntiAbuseToken = options.getAntiAbuseToken;
  const requireAntiAbuseToken = Boolean(options.requireAntiAbuseToken);

  return {
    isConfigured: () =>
      endpoint.length > 0 &&
      (!requireAntiAbuseToken || Boolean(getAntiAbuseToken)),

    async search(
      query: string,
      { signal, limit = DEFAULT_LIMIT }
    ): Promise<AiRecallOutcome> {
      if (!endpoint) {
        return { status: "degraded", reason: "unconfigured", data: null };
      }

      if (signal.aborted) {
        return { status: "degraded", reason: "aborted", data: null };
      }

      if (typeof fetchImpl !== "function") {
        return { status: "degraded", reason: "network", data: null };
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json",
      };
      const requestBody: Record<string, unknown> = { query, limit };
      let onTokenComplete: (() => void) | undefined;

      if (getAntiAbuseToken || requireAntiAbuseToken) {
        if (!getAntiAbuseToken) {
          return {
            status: "degraded",
            reason: "challenge-failed",
            data: null,
          };
        }

        let tokenResult = null;
        try {
          tokenResult = await getAntiAbuseToken({ query, signal });
        } catch {
          tokenResult = null;
        }

        if (signal.aborted) {
          tokenResult?.onComplete?.();
          return { status: "degraded", reason: "aborted", data: null };
        }

        if (!tokenResult || !tokenResult.token.trim()) {
          tokenResult?.onComplete?.();
          if (requireAntiAbuseToken) {
            return {
              status: "degraded",
              reason: "challenge-failed",
              data: null,
            };
          }
        } else {
          const cleanToken = tokenResult.token.trim();
          onTokenComplete = tokenResult.onComplete;
          const bodyField = tokenResult.bodyField ?? DEFAULT_TOKEN_BODY_FIELD;
          if (bodyField) {
            requestBody[bodyField] = cleanToken;
          }
          if (tokenResult.headerName) {
            headers[tokenResult.headerName] = cleanToken;
          }
        }
      }

      const timeoutController = new AbortController();
      let timedOut = false;

      const onOuterAbort = () => {
        timeoutController.abort();
      };
      signal.addEventListener("abort", onOuterAbort, { once: true });

      const timer = setTimeout(() => {
        timedOut = true;
        timeoutController.abort();
      }, timeoutMs);

      try {
        const response = await fetchImpl(endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify(requestBody),
          signal: timeoutController.signal,
        });

        if (!response.ok) {
          if (response.status === 429) {
            return { status: "degraded", reason: "rate-limited", data: null };
          }
          if (response.status === 401 || response.status === 403) {
            return { status: "degraded", reason: "unauthorized", data: null };
          }
          return { status: "degraded", reason: "http-error", data: null };
        }

        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          return {
            status: "degraded",
            reason: "invalid-response",
            data: null,
          };
        }

        const parsed = parseAiSearchPayload(payload);
        if (!parsed) {
          return {
            status: "degraded",
            reason: "invalid-response",
            data: null,
          };
        }

        return { status: "ready", data: parsed };
      } catch {
        if (signal.aborted && !timedOut) {
          return { status: "degraded", reason: "aborted", data: null };
        }
        if (timedOut) {
          return { status: "degraded", reason: "timeout", data: null };
        }
        return { status: "degraded", reason: "network", data: null };
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", onOuterAbort);
        onTokenComplete?.();
      }
    },
  };
}
