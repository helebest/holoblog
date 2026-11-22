import assert from "node:assert/strict";
import test from "node:test";
import {
  createHttpAiSearchProvider,
  isConfiguredValue,
  parseAiSearchPayload,
} from "../src/utils/search/aiProvider.ts";
import { createDualRecallCoordinator } from "../src/utils/search/dualRecallCoordinator.ts";
import {
  mergeRecallResults,
  normalizeSearchUrl,
  sanitizePagefindExcerpt,
} from "../src/utils/search/mergeResults.ts";
import {
  parseSafeInlineMarkdown,
  parseSafeSummaryMarkdown,
} from "../src/utils/search/safeMarkdown.ts";

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

test("normalizeSearchUrl canonicalizes internal URLs and rejects unsafe schemes", () => {
  const origin = "https://blog.i-am-holo.top";

  assert.deepEqual(normalizeSearchUrl("/posts/hello-world/", origin), {
    href: "/posts/hello-world/",
    key: "/posts/hello-world/",
  });
  assert.deepEqual(
    normalizeSearchUrl("https://blog.i-am-holo.top/posts/hello-world", origin),
    {
      href: "/posts/hello-world/",
      key: "/posts/hello-world/",
    }
  );
  assert.deepEqual(
    normalizeSearchUrl(
      "https://blog.i-am-holo.top/posts/hello-world/index.html#intro",
      origin
    ),
    {
      href: "/posts/hello-world/#intro",
      key: "/posts/hello-world/",
    }
  );
  // Production URLs returned by AI search still deduplicate on preview hosts
  assert.deepEqual(
    normalizeSearchUrl("https://blog.i-am-holo.top/posts/hello-world/", [
      "http://127.0.0.1:4327",
      origin,
    ]),
    {
      href: "/posts/hello-world/",
      key: "/posts/hello-world/",
    }
  );

  for (const unsafe of [
    "",
    "   ",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "//evil.example/phish",
  ]) {
    assert.equal(normalizeSearchUrl(unsafe, origin), null, unsafe);
  }
});

test("sanitizePagefindExcerpt keeps only <mark> tags and escapes arbitrary HTML", () => {
  assert.equal(
    sanitizePagefindExcerpt(
      "介绍 <mark>LLM</mark> 与 <img src=x onerror=alert(1)> &lt;script&gt;"
    ),
    "介绍 <mark>LLM</mark> 与 &lt;img src=x onerror=alert(1)&gt; &lt;script&gt;"
  );
});

test("parseSafeSummaryMarkdown renders bold, code, and lists safely without interpreting raw HTML or links", () => {
  const blocks = parseSafeSummaryMarkdown(
    [
      "核心原因如下：",
      "",
      "1. **避免从零检索**：每次提问都重算。",
      "2. 支持 `LLM Wiki` 与 <img src=x onerror=alert(1)> 及 [link](javascript:alert(1))。",
      "",
      "- 额外要点",
    ].join("\n")
  );

  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].type, "paragraph");
  assert.equal(blocks[1].type, "ordered-list");
  assert.equal(blocks[1].items.length, 2);
  assert.deepEqual(blocks[1].items[0], [
    { type: "strong", value: "避免从零检索" },
    { type: "text", value: "：每次提问都重算。" },
  ]);
  // Raw HTML & javascript: links remain harmless plain text tokens
  assert.deepEqual(
    blocks[1].items[1],
    parseSafeInlineMarkdown(
      "支持 `LLM Wiki` 与 <img src=x onerror=alert(1)> 及 [link](javascript:alert(1))。"
    )
  );
  assert.equal(blocks[2].type, "unordered-list");
});

test("mergeRecallResults preserves Pagefind order, deduplicates overlaps, and appends AI-only hits", () => {
  const origin = "https://blog.i-am-holo.top";
  const pagefindItems = [
    {
      id: "1",
      url: "/posts/llm-knowledge-base/",
      title: "让 AI 替我维护知识库",
      excerptHtml: "关于 <mark>知识库</mark> 的实践",
      subResults: [],
      score: 1.0,
    },
    {
      id: "2",
      url: "/posts/hello-world/",
      title: "你好世界",
      excerptHtml: "测试文章",
      subResults: [],
      score: 0.5,
    },
  ];

  const aiItems = [
    {
      url: "https://blog.i-am-holo.top/posts/llm-knowledge-base",
      title: "让 AI 替我维护知识库",
      snippet: "AI 语义摘要：介绍了 Karpathy 的 LLM Wiki 思路。",
    },
    {
      url: "https://blog.i-am-holo.top/posts/manus-zhangtao-pku-talk/",
      title: "AI 时代如何做产品：Manus 张涛北大分享逐字稿",
      snippet: "讨论了 Agent 时代上下文管理与产品形态演进。",
    },
  ];

  const { items, aiAdditionalCount } = mergeRecallResults(
    pagefindItems,
    aiItems,
    origin
  );

  assert.equal(aiAdditionalCount, 1);
  assert.deepEqual(
    items.map(i => ({ url: i.url, sources: i.sources })),
    [
      { url: "/posts/llm-knowledge-base/", sources: "both" },
      { url: "/posts/hello-world/", sources: "pagefind" },
      { url: "/posts/manus-zhangtao-pku-talk/", sources: "ai" },
    ]
  );
  assert.equal(items[0].pagefind?.id, "1");
  assert.match(items[0].ai?.snippet ?? "", /LLM Wiki/);
});

test("parseAiSearchPayload supports both custom JSON and Vertex AI Search (Discovery Engine) format", () => {
  const custom = parseAiSearchPayload({
    summary: "这是 <b>摘要</b>\n\n1. **第一点**\n2. 第二点",
    items: [
      {
        url: "/posts/llm-knowledge-base/",
        title: "LLM Wiki",
        snippet: "编译式个人知识库",
      },
    ],
  });
  assert.deepEqual(custom, {
    summary: "这是 摘要\n\n1. **第一点**\n2. 第二点",
    items: [
      {
        url: "/posts/llm-knowledge-base/",
        title: "LLM Wiki",
        snippet: "编译式个人知识库",
      },
    ],
  });

  const vertex = parseAiSearchPayload({
    summary: {
      summaryText: "Vertex AI Search 总结了博客关于智能体的观点。",
    },
    results: [
      {
        document: {
          derivedStructData: {
            link: "https://blog.i-am-holo.top/posts/manus-zhangtao-pku-talk/",
            title: "Manus 张涛北大分享",
            snippets: [{ snippet: "围绕 <b>Agent</b> 上下文工程展开。" }],
          },
        },
      },
    ],
  });
  assert.deepEqual(vertex, {
    summary: "Vertex AI Search 总结了博客关于智能体的观点。",
    items: [
      {
        url: "https://blog.i-am-holo.top/posts/manus-zhangtao-pku-talk/",
        title: "Manus 张涛北大分享",
        snippet: "围绕 Agent 上下文工程展开。",
      },
    ],
  });
});

test("HTTP AI provider sends cf-turnstile-response in JSON body, triggers onComplete reset, rejects placeholders, and degrades silently", async () => {
  assert.equal(isConfiguredValue(""), false);
  assert.equal(isConfiguredValue("  "), false);
  assert.equal(isConfiguredValue("__PLACEHOLDER__"), false);
  assert.equal(isConfiguredValue("REPLACE_WITH_SITEKEY"), false);
  assert.equal(isConfiguredValue("0x4AAAAAAA_demo_key"), true);

  // Without token provider under requireAntiAbuseToken=true, AI stays disabled
  const missingChallenge = createHttpAiSearchProvider({
    endpoint: "https://ai.invalid/search",
    requireAntiAbuseToken: true,
  });
  assert.equal(missingChallenge.isConfigured(), false);

  let capturedHeaders = null;
  let capturedBody = null;
  let fetchCalls = 0;
  let resetCalls = 0;

  const withToken = createHttpAiSearchProvider({
    endpoint: "https://ai.invalid/search",
    getAntiAbuseToken: async () => ({
      token: `turnstile-token-${fetchCalls + 1}`,
      onComplete: () => {
        resetCalls += 1;
      },
    }),
    requireAntiAbuseToken: true,
    fetchImpl: async (_url, init) => {
      fetchCalls += 1;
      capturedHeaders = init?.headers;
      capturedBody = JSON.parse(String(init?.body ?? "{}"));
      return new Response(
        JSON.stringify({
          summary: "带防刷校验的摘要",
          items: [
            {
              url: "/posts/llm-knowledge-base/",
              title: "LLM Wiki",
              snippet: "ok",
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    },
  });

  assert.equal(withToken.isConfigured(), true);
  const ok = await withToken.search("知识库", {
    signal: new AbortController().signal,
  });
  assert.equal(ok.status, "ready");
  assert.equal(fetchCalls, 1);
  assert.equal(resetCalls, 1);
  assert.equal(capturedHeaders["X-Turnstile-Token"], undefined);
  assert.equal(capturedBody["cf-turnstile-response"], "turnstile-token-1");

  // Second request acquires a fresh token and resets again
  await withToken.search("知识库", {
    signal: new AbortController().signal,
  });
  assert.equal(fetchCalls, 2);
  assert.equal(resetCalls, 2);
  assert.equal(capturedBody["cf-turnstile-response"], "turnstile-token-2");

  // When token acquisition fails under requireAntiAbuseToken=true, fail closed with 0 Worker calls
  let blockedCalls = 0;
  const challengeFailed = createHttpAiSearchProvider({
    endpoint: "https://ai.invalid/search",
    getAntiAbuseToken: async () => null,
    requireAntiAbuseToken: true,
    fetchImpl: async () => {
      blockedCalls += 1;
      return new Response("{}", { status: 200 });
    },
  });
  const resChallenge = await challengeFailed.search("知识库", {
    signal: new AbortController().signal,
  });
  assert.equal(blockedCalls, 0);
  assert.deepEqual(resChallenge, {
    status: "degraded",
    reason: "challenge-failed",
    data: null,
  });

  // 429 rate-limit & 403 unauthorized degrade cleanly
  const rateLimited = createHttpAiSearchProvider({
    endpoint: "https://ai.invalid/search",
    fetchImpl: async () => new Response("Too Many Requests", { status: 429 }),
  });
  assert.deepEqual(
    await rateLimited.search("知识库", {
      signal: new AbortController().signal,
    }),
    { status: "degraded", reason: "rate-limited", data: null }
  );

  const forbidden = createHttpAiSearchProvider({
    endpoint: "https://ai.invalid/search",
    fetchImpl: async () => new Response("Forbidden", { status: 403 }),
  });
  assert.deepEqual(
    await forbidden.search("知识库", {
      signal: new AbortController().signal,
    }),
    { status: "degraded", reason: "unauthorized", data: null }
  );

  const unconfigured = createHttpAiSearchProvider({ endpoint: "" });
  assert.equal(unconfigured.isConfigured(), false);
  assert.deepEqual(
    await unconfigured.search("知识库", {
      signal: new AbortController().signal,
    }),
    { status: "degraded", reason: "unconfigured", data: null }
  );

  const slowProvider = createHttpAiSearchProvider({
    endpoint: "https://ai.invalid/search",
    timeoutMs: 30,
    fetchImpl: (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
      }),
  });
  assert.deepEqual(
    await slowProvider.search("知识库", {
      signal: new AbortController().signal,
    }),
    { status: "degraded", reason: "timeout", data: null }
  );
});

test("dual recall never fires AI on keystrokes; only explicit +AI selection or submit triggers AI", async () => {
  let aiCallCount = 0;

  const coordinator = createDualRecallCoordinator({
    siteOrigin: "https://blog.i-am-holo.top",
    pagefindDebounceMs: 0,
    pagefind: {
      async search(query) {
        return {
          items: [
            {
              id: `pf-${query}`,
              url: "/posts/llm-knowledge-base/",
              title: `PF:${query}`,
              excerptHtml: "<mark>知识库</mark>",
              subResults: [],
              score: 1,
            },
          ],
          totalCount: 1,
          hasMore: false,
        };
      },
    },
    ai: {
      isConfigured: () => true,
      async search() {
        aiCallCount += 1;
        await sleep(25);
        return {
          status: "ready",
          data: {
            summary: "AI 综合了全站两篇文章的观点。",
            items: [
              {
                url: "https://blog.i-am-holo.top/posts/llm-knowledge-base/",
                title: "LLM Wiki",
                snippet: "AI 补充说明",
              },
              {
                url: "https://blog.i-am-holo.top/posts/manus-zhangtao-pku-talk/",
                title: "Manus 分享",
                snippet: "AI 额外语义召回",
              },
            ],
          },
        };
      },
    },
    onStateChange: () => {},
  });

  // 1. Typing with +AI off: Pagefind runs, AI does NOT run
  coordinator.search("知识库");
  await sleep(15);
  assert.equal(aiCallCount, 0);
  assert.equal(coordinator.getState().items.length, 1);

  // 2. Clicking +AI on: triggers exactly 1 AI call supplementing Pagefind
  coordinator.setAiEnabled(true);
  await sleep(45);
  assert.equal(aiCallCount, 1);
  assert.deepEqual(
    coordinator.getState().items.map(i => i.sources),
    ["both", "ai"]
  );

  // 3. Keystroke edits while +AI stays selected: NEVER fire AI per keystroke!
  coordinator.search("知", { triggerAi: false });
  coordinator.search("知识", { triggerAi: false });
  coordinator.search("知识管理", { triggerAi: false });
  await sleep(30);
  assert.equal(aiCallCount, 1);
  assert.equal(coordinator.getState().aiSummary, undefined);
  assert.deepEqual(
    coordinator.getState().items.map(i => i.sources),
    ["pagefind"]
  );

  // 4. Explicit submit (Enter) while +AI selected: fires AI once for new query
  coordinator.search("知识管理", { immediate: true, triggerAi: true });
  await sleep(45);
  assert.equal(aiCallCount, 2);
  assert.equal(
    coordinator.getState().aiSummary,
    "AI 综合了全站两篇文章的观点。"
  );

  // 5. Clicking +AI off: instantly restores pure Pagefind results
  coordinator.setAiEnabled(false);
  assert.equal(coordinator.getState().aiSummary, undefined);
  assert.deepEqual(
    coordinator.getState().items.map(i => i.sources),
    ["pagefind"]
  );

  coordinator.dispose();
});

test("AI failure or thrown error never breaks or alters Pagefind results", async () => {
  const coordinator = createDualRecallCoordinator({
    pagefindDebounceMs: 0,
    pagefind: {
      async search() {
        return {
          items: [
            {
              id: "pf-1",
              url: "/posts/hello-world/",
              title: "你好世界",
              excerptHtml: "<mark>你好</mark>",
              subResults: [],
              score: 1,
            },
          ],
          totalCount: 1,
          hasMore: false,
        };
      },
    },
    ai: {
      isConfigured: () => true,
      async search() {
        throw new Error("Simulated unexpected AI crash");
      },
    },
    onStateChange: () => {},
  });

  coordinator.setAiEnabled(true);
  coordinator.search("你好", { immediate: true, triggerAi: true });
  await sleep(25);

  const state = coordinator.getState();
  assert.equal(state.pagefindStatus, "ready");
  assert.equal(state.aiStatus, "degraded");
  assert.equal(state.items.length, 1);
  assert.equal(state.items[0].url, "/posts/hello-world/");
  assert.equal(state.items[0].sources, "pagefind");
  assert.equal(state.aiSummary, undefined);

  coordinator.dispose();
});

test("rapid explicit AI submits abort stale requests and ignore out-of-order responses", async () => {
  const abortedQueries = [];
  const coordinator = createDualRecallCoordinator({
    pagefindDebounceMs: 0,
    pagefind: {
      async search(query) {
        return {
          items: [
            {
              id: query,
              url: `/posts/${query}/`,
              title: query,
              excerptHtml: query,
              subResults: [],
              score: 1,
            },
          ],
          totalCount: 1,
          hasMore: false,
        };
      },
    },
    ai: {
      isConfigured: () => true,
      async search(query, { signal }) {
        signal.addEventListener("abort", () => abortedQueries.push(query));
        await sleep(query === "first" ? 80 : 10);
        return {
          status: "ready",
          data: {
            summary: `summary-${query}`,
            items: [
              {
                url: `/posts/ai-${query}/`,
                title: `AI ${query}`,
                snippet: query,
              },
            ],
          },
        };
      },
    },
    onStateChange: () => {},
  });

  coordinator.setAiEnabled(true);
  coordinator.search("first", { immediate: true, triggerAi: true });
  await sleep(5);
  coordinator.search("second", { immediate: true, triggerAi: true });
  await sleep(110);

  const state = coordinator.getState();
  assert.deepEqual(abortedQueries, ["first"]);
  assert.equal(state.query, "second");
  assert.equal(state.aiSummary, "summary-second");
  assert.deepEqual(
    state.items.map(i => i.url),
    ["/posts/second/", "/posts/ai-second/"]
  );

  coordinator.dispose();
});
