export interface SearchSubResult {
  title: string;
  url: string;
  excerptHtml?: string;
}

export interface PagefindItem {
  id: string;
  url: string;
  title: string;
  excerptHtml: string;
  subResults: SearchSubResult[];
  score: number;
}

export interface PagefindRecallResult {
  items: PagefindItem[];
  totalCount: number;
  hasMore: boolean;
  loadMore?: () => Promise<PagefindRecallResult>;
}

export interface AiSearchItem {
  url: string;
  title: string;
  snippet: string;
  score?: number;
}

export interface AiSearchResponse {
  summary?: string;
  items: AiSearchItem[];
}

export type AiDegradeReason =
  | "unconfigured"
  | "challenge-failed"
  | "unauthorized"
  | "rate-limited"
  | "timeout"
  | "network"
  | "http-error"
  | "invalid-response"
  | "aborted";

export interface AntiAbuseTokenResult {
  /** One-time anti-abuse challenge token (e.g. Cloudflare Turnstile response). */
  token: string;
  /** Optional HTTP header name for carrying the token (unused by default contract). */
  headerName?: string;
  /** JSON body field name carrying the token (defaults to `cf-turnstile-response`). */
  bodyField?: string;
  /** Invoked after the AI request settles so the widget is reset and never reused. */
  onComplete?: () => void;
}

export type AntiAbuseTokenProvider = (options: {
  query: string;
  signal: AbortSignal;
}) => Promise<AntiAbuseTokenResult | null>;

export type AiRecallOutcome =
  | {
      status: "ready";
      data: AiSearchResponse;
    }
  | {
      status: "degraded";
      reason: AiDegradeReason;
      data: null;
    };

export type RecallSource = "pagefind" | "ai" | "both";

export interface MergedSearchItem {
  key: string;
  url: string;
  title: string;
  sources: RecallSource;
  pagefind?: PagefindItem;
  ai?: AiSearchItem;
}

export type ChannelStatus = "idle" | "loading" | "ready" | "degraded";

export interface DualSearchState {
  query: string;
  aiEnabled: boolean;
  pagefindStatus: ChannelStatus;
  aiStatus: ChannelStatus;
  aiDegradeReason?: AiDegradeReason;
  items: MergedSearchItem[];
  pagefindTotalCount: number;
  hasMorePagefind: boolean;
  aiSummary?: string;
  aiAdditionalCount: number;
}

export interface PagefindSearchProvider {
  search: (query: string) => Promise<PagefindRecallResult>;
}

export interface AiSearchProvider {
  isConfigured: () => boolean;
  search: (
    query: string,
    options: { signal: AbortSignal; limit?: number }
  ) => Promise<AiRecallOutcome>;
}

export interface RuntimeSearchConfig {
  aiEndpoint?: string;
  aiTimeoutMs?: number;
  turnstileSiteKey?: string;
  getAntiAbuseToken?: AntiAbuseTokenProvider;
  requireAntiAbuseToken?: boolean;
}

declare global {
  interface Window {
    __HOLOBLOG_SEARCH_CONFIG__?: RuntimeSearchConfig;
  }
}
