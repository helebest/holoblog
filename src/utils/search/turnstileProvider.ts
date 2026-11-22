import type { AntiAbuseTokenProvider, AntiAbuseTokenResult } from "./types.ts";

export interface TurnstileRenderOptions {
  sitekey: string;
  action?: string;
  size?: "normal" | "compact" | "flexible" | "invisible";
  execution?: "render" | "execute";
  appearance?: "always" | "execute" | "interaction-only";
  callback?: (token: string) => void;
  "error-callback"?: () => void;
  "expired-callback"?: () => void;
  "timeout-callback"?: () => void;
}

export interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  execute?: (widgetId: string) => void;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export interface TurnstileProviderOptions {
  siteKey?: string;
  container: HTMLElement | null;
  action?: string;
  bodyField?: string;
  scriptTimeoutMs?: number;
  timeoutMs?: number;
}

export interface TurnstileTokenController {
  getToken: AntiAbuseTokenProvider;
  dispose: () => void;
}

const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const DEFAULT_ACTION = "blog-search";
const DEFAULT_BODY_FIELD = "cf-turnstile-response";
const DEFAULT_SCRIPT_TIMEOUT_MS = 5000;
const DEFAULT_TOKEN_TIMEOUT_MS = 15000;

let scriptLoadPromise: Promise<TurnstileApi | null> | null = null;

function loadTurnstileScript(timeoutMs: number): Promise<TurnstileApi | null> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve(null);
  }
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise(resolve => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_URL}"]`
    );

    const timer = setTimeout(() => {
      scriptLoadPromise = null;
      resolve(null);
    }, timeoutMs);

    const finish = (api: TurnstileApi | null) => {
      clearTimeout(timer);
      if (!api) scriptLoadPromise = null;
      resolve(api);
    };

    if (existing) {
      existing.addEventListener(
        "load",
        () => finish(window.turnstile ?? null),
        {
          once: true,
        }
      );
      existing.addEventListener("error", () => finish(null), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.addEventListener("load", () => finish(window.turnstile ?? null), {
      once: true,
    });
    script.addEventListener("error", () => finish(null), { once: true });
    document.head.append(script);
  });

  return scriptLoadPromise;
}

/**
 * Lazy-loaded Cloudflare Turnstile token controller aligned with the final
 * anti-abuse contract:
 * - Action is fixed to `blog-search`.
 * - Token is placed in JSON body field `cf-turnstile-response`.
 * - Every +AI search acquires a fresh one-time token and calls `reset(widgetId)`
 *   after the request completes so tokens are never reused.
 * - Fails closed (returns `null`) on timeout, script load failure, or error so
 *   search degrades silently to Pagefind.
 */
export function createTurnstileTokenController(
  options: TurnstileProviderOptions
): TurnstileTokenController | undefined {
  const siteKey = (options.siteKey ?? "").trim();
  if (!siteKey || !options.container) {
    return undefined;
  }

  const container = options.container;
  const action = options.action ?? DEFAULT_ACTION;
  const bodyField = options.bodyField ?? DEFAULT_BODY_FIELD;
  const scriptTimeoutMs = options.scriptTimeoutMs ?? DEFAULT_SCRIPT_TIMEOUT_MS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TOKEN_TIMEOUT_MS;

  let loadedApi: TurnstileApi | null = null;
  let widgetId: string | null = null;
  let pendingResolve: ((token: string | null) => void) | null = null;

  function settlePending(token: string | null) {
    const resolve = pendingResolve;
    pendingResolve = null;
    resolve?.(token);
  }

  function resetWidget() {
    if (loadedApi && widgetId !== null) {
      try {
        loadedApi.reset(widgetId);
      } catch {
        // Ignore reset errors during teardown/network failures
      }
    }
  }

  function ensureWidget(
    api: TurnstileApi
  ): { id: string; freshlyRendered: boolean } | null {
    loadedApi = api;
    if (widgetId !== null) {
      return { id: widgetId, freshlyRendered: false };
    }

    try {
      widgetId = api.render(container, {
        sitekey: siteKey,
        action,
        appearance: "interaction-only",
        execution: "execute",
        callback: (token: string) => {
          settlePending(token && token.trim() ? token.trim() : null);
        },
        "error-callback": () => settlePending(null),
        "expired-callback": () => settlePending(null),
        "timeout-callback": () => settlePending(null),
      });
      return { id: widgetId, freshlyRendered: true };
    } catch {
      widgetId = null;
      return null;
    }
  }

  const getToken: AntiAbuseTokenProvider = async ({
    signal,
  }): Promise<AntiAbuseTokenResult | null> => {
    if (signal.aborted) return null;

    const api = await loadTurnstileScript(scriptTimeoutMs);
    if (!api || signal.aborted) return null;

    const rendered = ensureWidget(api);
    if (!rendered || signal.aborted) return null;

    // Cancel any previous unresolved challenge; only reset an already-mounted
    // widget before re-executing so freshly rendered widgets execute directly.
    settlePending(null);
    if (!rendered.freshlyRendered) {
      resetWidget();
    }

    const { id } = rendered;

    const token = await new Promise<string | null>(resolve => {
      let settled = false;

      const finish = (value: string | null) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal.removeEventListener("abort", onAbort);
        if (pendingResolve === finish) {
          pendingResolve = null;
        }
        resolve(value);
      };

      const onAbort = () => {
        resetWidget();
        finish(null);
      };

      pendingResolve = finish;
      signal.addEventListener("abort", onAbort, { once: true });
      const timer = setTimeout(() => {
        resetWidget();
        finish(null);
      }, timeoutMs);

      try {
        api.execute?.(id);
      } catch {
        resetWidget();
        finish(null);
      }
    });

    if (!token || signal.aborted) {
      resetWidget();
      return null;
    }

    return {
      token,
      bodyField,
      onComplete: resetWidget,
    };
  };

  return {
    getToken,
    dispose() {
      settlePending(null);
      if (loadedApi && widgetId !== null) {
        try {
          loadedApi.remove(widgetId);
        } catch {
          // Ignore removal errors
        }
      }
      widgetId = null;
      loadedApi = null;
    },
  };
}
