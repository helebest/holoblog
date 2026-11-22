import { mergeRecallResults } from "./mergeResults.ts";
import type {
  AiDegradeReason,
  AiSearchItem,
  AiSearchProvider,
  DualSearchState,
  PagefindItem,
  PagefindRecallResult,
  PagefindSearchProvider,
} from "./types.ts";

export interface DualRecallCoordinatorOptions {
  pagefind: PagefindSearchProvider;
  ai: AiSearchProvider;
  siteOrigin?: string | string[];
  pagefindDebounceMs?: number;
  onStateChange: (state: DualSearchState) => void;
}

export interface SearchExecutionOptions {
  /** Skip Pagefind debounce (e.g. explicit submit or initial query hydration). */
  immediate?: boolean;
  /**
   * Explicitly trigger AI recall alongside Pagefind (e.g. user pressed Enter
   * while +AI is active). Defaults to `false` so typing keystroke-by-keystroke
   * NEVER fires Worker requests.
   */
  triggerAi?: boolean;
}

export interface DualRecallCoordinator {
  search: (query: string, options?: SearchExecutionOptions) => void;
  setAiEnabled: (enabled: boolean) => void;
  loadMorePagefind: () => Promise<void>;
  getState: () => DualSearchState;
  dispose: () => void;
}

const DEFAULT_PAGEFIND_DEBOUNCE_MS = 120;

/**
 * Coordinates decoupled dual-channel search recall:
 * - Pagefind runs independently on every input and renders immediately without
 *   waiting for AI.
 * - AI recall NEVER triggers on keystrokes; it runs only on explicit user
 *   intent (toggling `+AI` on with a query, or pressing Enter/submitting while
 *   `+AI` is selected).
 * - AI failures, rate limits, challenge failures, timeouts, or unconfigured /
 *   offline endpoints degrade silently and never disturb Pagefind results or UX.
 */
export function createDualRecallCoordinator(
  options: DualRecallCoordinatorOptions
): DualRecallCoordinator {
  const {
    pagefind,
    ai,
    siteOrigin,
    pagefindDebounceMs = DEFAULT_PAGEFIND_DEBOUNCE_MS,
    onStateChange,
  } = options;

  let currentQuery = "";
  let aiEnabled = false;
  let requestEpoch = 0;

  let pagefindTimer: ReturnType<typeof setTimeout> | null = null;
  let aiAbortController: AbortController | null = null;

  let pagefindItems: PagefindItem[] = [];
  let pagefindTotalCount = 0;
  let pagefindLoadMore: (() => Promise<PagefindRecallResult>) | undefined;

  let aiItems: AiSearchItem[] = [];
  let aiSummary: string | undefined;
  let aiDegradeReason: AiDegradeReason | undefined;

  let state: DualSearchState = {
    query: "",
    aiEnabled: false,
    pagefindStatus: "idle",
    aiStatus: "idle",
    items: [],
    pagefindTotalCount: 0,
    hasMorePagefind: false,
    aiAdditionalCount: 0,
  };

  function clearPagefindTimer() {
    if (pagefindTimer !== null) {
      clearTimeout(pagefindTimer);
      pagefindTimer = null;
    }
  }

  function clearAiWork() {
    if (aiAbortController) {
      aiAbortController.abort();
      aiAbortController = null;
    }
  }

  function emit(patch: Partial<DualSearchState> = {}) {
    const activeAiItems = aiEnabled ? aiItems : [];
    const { items, aiAdditionalCount } = mergeRecallResults(
      pagefindItems,
      activeAiItems,
      siteOrigin
    );

    state = {
      ...state,
      ...patch,
      query: currentQuery,
      aiEnabled,
      items,
      pagefindTotalCount,
      hasMorePagefind: Boolean(pagefindLoadMore),
      aiSummary: aiEnabled ? aiSummary : undefined,
      aiDegradeReason: aiEnabled ? aiDegradeReason : undefined,
      aiAdditionalCount,
    };
    onStateChange(state);
  }

  function resetToEmpty() {
    requestEpoch += 1;
    clearPagefindTimer();
    clearAiWork();
    currentQuery = "";
    pagefindItems = [];
    pagefindTotalCount = 0;
    pagefindLoadMore = undefined;
    aiItems = [];
    aiSummary = undefined;
    aiDegradeReason = undefined;
    emit({
      pagefindStatus: "idle",
      aiStatus: "idle",
    });
  }

  function triggerPagefind(query: string, epoch: number, delayMs: number) {
    clearPagefindTimer();
    const run = async () => {
      try {
        const result = await pagefind.search(query);
        if (epoch !== requestEpoch) return;
        pagefindItems = result.items;
        pagefindTotalCount = result.totalCount;
        pagefindLoadMore = result.loadMore;
        emit({ pagefindStatus: "ready" });
      } catch {
        if (epoch !== requestEpoch) return;
        pagefindItems = [];
        pagefindTotalCount = 0;
        pagefindLoadMore = undefined;
        emit({ pagefindStatus: "degraded" });
      }
    };

    if (delayMs <= 0) {
      void run();
    } else {
      pagefindTimer = setTimeout(() => {
        pagefindTimer = null;
        void run();
      }, delayMs);
    }
  }

  function triggerAi(query: string, epoch: number) {
    clearAiWork();
    aiItems = [];
    aiSummary = undefined;
    aiDegradeReason = undefined;

    if (!aiEnabled || !query) {
      emit({ aiStatus: "idle" });
      return;
    }

    // Fast path: when AI endpoint is not configured / offline, degrade cleanly
    // without flashing loading indicators or delaying anything.
    if (!ai.isConfigured()) {
      aiDegradeReason = "unconfigured";
      emit({ aiStatus: "degraded" });
      return;
    }

    emit({ aiStatus: "loading" });

    const controller = new AbortController();
    aiAbortController = controller;

    void (async () => {
      try {
        const outcome = await ai.search(query, {
          signal: controller.signal,
        });
        if (epoch !== requestEpoch || !aiEnabled) return;

        if (outcome.status === "ready") {
          aiItems = outcome.data.items;
          aiSummary = outcome.data.summary;
          aiDegradeReason = undefined;
          emit({ aiStatus: "ready" });
        } else {
          aiItems = [];
          aiSummary = undefined;
          aiDegradeReason = outcome.reason;
          emit({ aiStatus: "degraded" });
        }
      } catch {
        // Defensive belt-and-suspenders: even a misbehaving custom adapter
        // cannot break Pagefind or leak an unhandled rejection.
        if (epoch !== requestEpoch || !aiEnabled) return;
        aiItems = [];
        aiSummary = undefined;
        aiDegradeReason = "network";
        emit({ aiStatus: "degraded" });
      } finally {
        if (aiAbortController === controller) {
          aiAbortController = null;
        }
      }
    })();
  }

  return {
    search(rawQuery: string, opts?: SearchExecutionOptions) {
      const query = rawQuery.trim();
      if (!query) {
        resetToEmpty();
        return;
      }

      const shouldTriggerAi = Boolean(opts?.triggerAi && aiEnabled);

      requestEpoch += 1;
      const epoch = requestEpoch;
      currentQuery = query;
      clearAiWork();
      pagefindItems = [];
      pagefindTotalCount = 0;
      pagefindLoadMore = undefined;
      aiItems = [];
      aiSummary = undefined;
      aiDegradeReason = undefined;

      const immediate = Boolean(opts?.immediate);
      emit({
        pagefindStatus: "loading",
        aiStatus: shouldTriggerAi
          ? ai.isConfigured()
            ? "loading"
            : "degraded"
          : "idle",
      });

      triggerPagefind(query, epoch, immediate ? 0 : pagefindDebounceMs);

      if (shouldTriggerAi) {
        triggerAi(query, epoch);
      }
    },

    setAiEnabled(enabled: boolean) {
      if (aiEnabled === enabled) return;
      aiEnabled = enabled;

      if (!currentQuery) {
        clearAiWork();
        aiItems = [];
        aiSummary = undefined;
        aiDegradeReason = undefined;
        emit({ aiStatus: "idle" });
        return;
      }

      if (!enabled) {
        // Turning AI off keeps current Pagefind results intact immediately.
        clearAiWork();
        aiItems = [];
        aiSummary = undefined;
        aiDegradeReason = undefined;
        emit({ aiStatus: "idle" });
        return;
      }

      // Clicking/selecting +AI supplements existing Pagefind results without re-running Pagefind.
      triggerAi(currentQuery, requestEpoch);
    },

    async loadMorePagefind() {
      const loader = pagefindLoadMore;
      const epoch = requestEpoch;
      if (!loader) return;

      try {
        const next = await loader();
        if (epoch !== requestEpoch) return;
        pagefindItems = next.items;
        pagefindTotalCount = next.totalCount;
        pagefindLoadMore = next.loadMore;
        emit({ pagefindStatus: "ready" });
      } catch {
        // Keep previously loaded results intact if pagination chunk fails.
        if (epoch !== requestEpoch) return;
        pagefindLoadMore = undefined;
        emit({});
      }
    },

    getState() {
      return state;
    },

    dispose() {
      requestEpoch += 1;
      clearPagefindTimer();
      clearAiWork();
    },
  };
}
