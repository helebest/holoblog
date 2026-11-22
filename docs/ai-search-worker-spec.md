# Holo's Blog AI 双路搜索 — Cloudflare Worker 代理对接规范（Free Tier）

本文档提供给负责部署 Cloudflare Worker 代理的 Agent 或开发者，用于将前端的 `+AI` 双路召回请求安全转发至已配置好的 Google Cloud **Vertex AI Search（Discovery Engine）**。

---

## 1. 已配置好的 GCP 资源信息

| 项目                     | 值                                                                      |
| ------------------------ | ----------------------------------------------------------------------- |
| GCP Project ID           | `vertex-ai-490916`                                                      |
| GCP Project Number       | `592921845939`                                                          |
| Location                 | `global`                                                                |
| Collection               | `default_collection`                                                    |
| Data Store ID            | `holoblog-posts`（`CONTENT_REQUIRED`，已同步本站已发布文章）            |
| Search Engine ID         | `holoblog-search-app`（`SEARCH_TIER_ENTERPRISE` + `SEARCH_ADD_ON_LLM`） |
| Serving Config           | `default_search`                                                        |
| 最小权限 Service Account | `holoblog-search-reader@vertex-ai-490916.iam.gserviceaccount.com`       |
| IAM 角色                 | `roles/discoveryengine.viewer`（仅只读检索权限）                        |

### Vertex AI Search REST API 地址

```text
POST https://discoveryengine.googleapis.com/v1/projects/592921845939/locations/global/collections/default_collection/engines/holoblog-search-app/servingConfigs/default_search:search
```

所需请求头：

```http
Authorization: Bearer <GOOGLE_OAUTH_ACCESS_TOKEN>
Content-Type: application/json
```

OAuth2 Scope（用 Service Account JWT 换取 Token 时使用）：

```text
https://www.googleapis.com/auth/cloud-platform
```

Token 换取地址：

```text
POST https://oauth2.googleapis.com/token
Content-Type: application/x-www-form-urlencoded

grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=<SIGNED_RS256_JWT>
```

---

## 2. Cloudflare Worker Free Tier 强制约束

为保证 **100% 停留在 Cloudflare Workers Free Tier（$0/月，100,000 req/day）**，实现时必须遵守：

1. **零付费绑定**：**不要**使用 KV、Durable Objects、R2、Queues、Hyperdrive、D1 或 Workers AI。
2. **纯标准 Web API（0 外部重依赖）**：
   - 使用 Worker 内置 `crypto.subtle`（Web Crypto API）对 Service Account 的 PKCS#8 PEM 私钥进行 `RSASSA-PKCS1-v1_5` + `SHA-256` 签名生成 JWT；
   - 使用内置 `fetch()` 换取 Google OAuth Access Token 并请求 Discovery Engine。
3. **内存级 Token 复用（控制 CPU < 10ms）**：
   - Free Tier 单次请求 CPU 上限为 10ms（`fetch` I/O 等待不计入 CPU 时间）。
   - 在模块作用域缓存 `{ accessToken, expiresAt }`，每次拿到 3600 秒有效期的 Access Token 后复用 50 分钟（提前 10 分钟刷新），单次 RS256 签名约 ~1ms，绝大多数请求 CPU 耗时 < 1ms。
4. **wrangler 配置要求**：
   - `compatibility_date` 使用最新稳定日期；
   - **不配置** `usage_model = "unbound"` 或任何付费 `limits`。

---

## 3. Worker 环境变量与密钥（Secrets）

### 环境变量（`wrangler.toml` `[vars]`）

| 变量名               | 值                                                                         |
| -------------------- | -------------------------------------------------------------------------- |
| `GCP_PROJECT_NUMBER` | `"592921845939"`                                                           |
| `VERTEX_LOCATION`    | `"global"`                                                                 |
| `VERTEX_ENGINE_ID`   | `"holoblog-search-app"`                                                    |
| `ALLOWED_ORIGINS`    | `"https://blog.i-am-holo.top,http://localhost:4321,http://127.0.0.1:4321"` |

### 机密凭据（通过 `wrangler secret put` 写入，绝不提交进 Git）

| Secret 名称        | 说明                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------- |
| `GCP_CLIENT_EMAIL` | `holoblog-search-reader@vertex-ai-490916.iam.gserviceaccount.com`                       |
| `GCP_PRIVATE_KEY`  | 该 Service Account JSON 密钥中的 `private_key` 字段（`-----BEGIN PRIVATE KEY-----...`） |

> **如何生成 Service Account 密钥**（在已登录 `gcloud` 的机器执行，写入 Cloudflare Secret 后立即删除本地临时文件）：
>
> ```bash
> gcloud iam service-accounts keys create /tmp/holoblog-search-reader.json \
>   --iam-account=holoblog-search-reader@vertex-ai-490916.iam.gserviceaccount.com
> # 将 client_email 和 private_key 写入 wrangler secret 后务必删除：
> rm -f /tmp/holoblog-search-reader.json
> ```

---

## 4. 前后端 HTTP 接口契约

前端代码位于 `src/utils/search/aiProvider.ts`，已与本契约对齐。

### 4.1 CORS 与预检

- 支持 `OPTIONS` 预检请求（返回 `204`）。
- 仅当请求头 `Origin` 命中 `ALLOWED_ORIGINS` 白名单时回写：
  - `Access-Control-Allow-Origin: <origin>`
  - `Access-Control-Allow-Methods: POST, OPTIONS`
  - `Access-Control-Allow-Headers: Content-Type`
  - `Vary: Origin`
- 非白名单 `Origin` 的浏览器请求直接返回 `403`。

### 4.2 前端入参（已对齐最终防刷契约）

- 方法：`POST`（路由 `/api/search`）
- Content-Type：`application/json`
- Body（必须包含一次性 Turnstile token，放在 JSON body 中，不使用自定义请求头）：

```json
{
  "query": "为什么不要每次都用 RAG 检索？",
  "limit": 8,
  "cf-turnstile-response": "<ONE_TIME_TURNSTILE_TOKEN>"
}
```

防刷与校验规则：

- **仅保护 `+AI`**，纯 Pagefind 搜索不受影响；前端不在逐键输入时请求 Worker，仅在用户显式点击 `+AI` 或选中态按 Enter 提交时触发；
- **Turnstile 约束**：`action` 固定为 `blog-search`，生产 `hostname` 精确为 `blog.i-am-holo.top`；前端每次请求使用全新一次性 token，请求结束后调用 `turnstile.reset(widgetId)`，绝不复用；
- **Worker 侧校验与限流**：先调用 Cloudflare `siteverify` 校验 `cf-turnstile-response`（缺失或失败返回 `403`），再按 IP / colo 执行 `10 次 / 60 秒` 限流（超限返回 `429`），全部通过后再请求 Vertex AI Search；
- **输入校验**：`query` 必填，trim 后长度 `1..200`；`limit` 可选整数，clamp 到 `1..10`（默认 `8`）；
- **未就绪保护**：前端仅当 `PUBLIC_AI_SEARCH_ENDPOINT` 与公开 `PUBLIC_TURNSTILE_SITE_KEY` 同时配置且非占位值时才启用 `+AI`，任何共享 secret 或私钥绝不进入前端。

### 4.3 转发给 Vertex AI Search 的请求体

```json
{
  "query": "<query>",
  "pageSize": 8,
  "contentSearchSpec": {
    "snippetSpec": {
      "returnSnippet": true,
      "maxSnippetCount": 1
    },
    "extractiveContentSpec": {
      "maxExtractiveAnswerCount": 1
    },
    "summarySpec": {
      "summaryResultCount": 3,
      "includeCitations": false,
      "ignoreAdversarialQuery": true,
      "ignoreNonSummarySeekingQuery": false,
      "languageCode": "zh"
    }
  }
}
```

### 4.4 返回给前端的 JSON 结构（推荐精简格式）

将 Vertex AI Search 的原始响应清洗为轻量 JSON 返回给前端（前端 `parseAiSearchPayload` 也能直接解析原始格式，但由 Worker 清洗可显著缩小响应体积并避免暴露 GCP 内部字段）：

```json
{
  "summary": "文章指出相比每次提问都用 RAG 从零检索拼凑，让 LLM 增量维护持久 Markdown 维基能让知识产生复利积累。",
  "items": [
    {
      "url": "/posts/llm-knowledge-base/",
      "title": "让 AI 替我维护知识库：从 Karpathy 的 LLM Wiki 说起",
      "snippet": "今天我们让大模型读资料，多半走的是 RAG 的路子……"
    }
  ]
}
```

字段映射参考（来自 Vertex AI Search `results[i].document`）：

- `url`：`document.structData.url || document.structData.link || document.derivedStructData?.link`
- `title`：`document.structData.title || document.derivedStructData?.title`
- `snippet`：优先取 `document.derivedStructData?.extractive_answers?.[0]?.content`，其次 `document.derivedStructData?.snippets?.[0]?.snippet`，兜底 `document.structData?.description || ""`（去除 HTML 标签）
- `summary`：`summary?.summaryText`（如果为无结果兜底文案如包含“找不到任何结果”或 `summarySkippedReasons` 非空，可置空省略）

### 4.5 故障降级行为

- 若 Google API 超时、返回非 2xx 或配额耗尽，Worker 返回 `502` / `503`（不泄露内部密钥或堆栈）；
- 前端 `aiProvider.ts` 会自动捕获并静默降级为纯 Pagefind 搜索，完全不影响用户阅读与全文检索体验。

---

## 5. Worker 部署完成后的前端接入与文章同步

1. **接入前端**：在 Cloudflare Pages 的项目构建环境变量中同时配置以下两个公开变量（任一未配置时，前端保持禁用 `+AI`，仅提供 Pagefind）：

```bash
PUBLIC_AI_SEARCH_ENDPOINT="https://holoblog-ai-search.helebest.workers.dev/api/search"
PUBLIC_TURNSTILE_SITE_KEY="<PUBLIC_TURNSTILE_SITE_KEY>"
```

或在 `site.config.ts` 的 `features.aiSearch` 中填入上述两项公开值（绝不写入任何 secret）。

2. **文章更新同步**：每次发布、修改或删除文章后，执行构建并同步索引：

```bash
pnpm build && pnpm sync:ai-search
```
