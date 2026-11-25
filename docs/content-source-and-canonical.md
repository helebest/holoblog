# Content Source Types, Canonical URLs, and Sitemap Policy

This specification defines how blog posts in `src/data/blog/` declare their content origin (`sourceType`) and how Holo's Blog enforces `<link rel="canonical">`, Sitemap inclusion, and social share URLs (`og:url` / `twitter:url`).

All URL rules are **domain-agnostic**: they apply uniformly to any external host (company engineering blogs such as `uber.com`, independent blogs, `x.com`, etc.). Never assume or special-case a domain.

## 1. Decision Tree

Choose `sourceType` based on the substance of the post:

1. **Written originally for this blog** (including essays that reference or synthesize multiple external articles) -> **`original`** (default; may be omitted).
2. **Translated into Chinese from an external source in another language** (including bilingual side-by-side editions with full Chinese translation or translator notes) -> **`translation`**.
3. **Verbatim / full-text reprint in the same language** (or cross-posted where an external URL is the authoritative canonical version) -> **`reprint`**.

## 2. Policy Matrix

| `sourceType` | `canonicalURL` | `translationOf` | `author` | Tag guardrails | Rendered `<link rel="canonical">` | `og:url` / `twitter:url` | Sitemap |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `original` (default) | Forbidden | Forbidden | Optional (defaults to `Holo`) | Must not include `转载` or `译文` | Self-referencing local page URL | Local page URL | Included |
| `translation` | Forbidden | Required (external HTTP(S) URL) | Required (explicit non-empty) | Must not include `转载` (recommended: `译文`) | Self-referencing local page URL | Local page URL | Included |
| `reprint` | Required (external HTTP(S) URL) | Forbidden | Required (explicit non-empty) | Must not include `译文` (recommended: `转载`) | External `canonicalURL` | Local page URL | Excluded |

### Notes

- **Tags do not drive SEO.** Only `sourceType` determines canonical and sitemap behavior. Guardrails on `转载` and `译文` exist solely to prevent contradictory metadata. Topic tags such as `翻译` or `机器翻译` are allowed on original posts.
- **External URL requirements** (for `translationOf` and `canonicalURL`):
  - Must be a complete `http://` or `https://` URL.
  - Hostname must differ from `site.config.ts` (`blog.i-am-holo.top`).
  - Must not include credentials (`user:pass@`) or a fragment (`#`).
  - Query strings (e.g., `?version=1`) are allowed.
  - Builds validate URLs offline without making HTTP requests.
- **Dual-hosted originals:** When an original article appears on both an official engineering blog (e.g., `https://www.uber.com/us/en/blog/...`) and a social platform (e.g., `https://x.com/...`), any valid external URL is accepted. Preferring the publisher's permanent blog URL is an editorial recommendation, not a hard rule.

## 3. Frontmatter Templates

### Original Post (`original`, default)

```yaml
---
title: 我的第一篇技术笔记
pubDatetime: 2026-11-26T10:00:00+08:00
tags:
  - 工程实践
  - 随笔
description: 记录一次工程实践总结。
---
```

### Chinese Translation (`translation`)

Use this template for every translated article (such as `bookworm` translation drafts). Do **not** set `canonicalURL`, and do **not** add the `转载` tag.

```yaml
---
title: 在 Uber 的规模上高效运行软件工厂
pubDatetime: 2026-11-26T10:00:00+08:00
author: Uber Engineering（@UberEng）
sourceType: translation
translationOf: https://www.uber.com/us/en/blog/efficient-software-factory/
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 中文译文摘要。
ogImage: ../../assets/images/example-slug/01-cover.jpg
hideEditPost: true
---
```

Another non-X example (independent blog):

```yaml
---
title: 软件架构演进笔记（译文）
pubDatetime: 2026-11-26T12:00:00+08:00
author: Martin Fowler
sourceType: translation
translationOf: https://martinfowler.com/articles/ai-engineering.html
tags:
  - 软件架构
  - 译文
description: 翻译自 Martin Fowler 原文。
---
```

### Same-Language Verbatim Reprint (`reprint`)

Use this template **only** for verbatim same-language reprints whose authoritative version lives externally. Do **not** set `translationOf`, and do **not** add the `译文` tag.

```yaml
---
title: AI 时代如何做产品：Manus 张涛北大分享逐字稿
pubDatetime: 2026-11-20T12:24:55+08:00
author: Viviennn ★（@whereisvivien）整理；张涛演讲
sourceType: reprint
canonicalURL: https://x.com/whereisvivien/status/2123103532182282353
tags:
  - AI 产品
  - Manus
  - 转载
description: 经授权转载逐字稿，保留原文全文与配图。
hideEditPost: true
---
```

## 4. Two-Layer Build Validation

1. **Content Schema (`src/content.config.ts` + `src/utils/postSource.ts`)**: Runs on `astro sync`, `astro check`, and `astro build` for all non-`_` files under `src/data/blog/` (including drafts). Enforces the full policy matrix above.
2. **Build Output Verification (`astro:build:done` in `src/utils/canonicalSitemap.ts`)**:
   - `src/layouts/PostLayout.astro` passes `canonicalURL` to `Layout.astro` only when `sourceType === "reprint"`, and emits `<meta name="holoblog:source-type" content="..." />` in `<head>`.
   - `src/utils/validateSitemap.ts` verifies that every built `original` and `translation` post emits a self-referencing `<link rel="canonical">` and is listed in `sitemap-*.xml`, and that every built `reprint` post emits a valid external `<link rel="canonical">` and is excluded from `sitemap-*.xml`.
   - `src/utils/validateSocialUrls.ts` verifies that every built HTML page emits self-referencing `og:url` and `twitter:url` meta tags pointing to the local site URL.

## 5. Error-to-Fix Quick Reference

| Validation Error | Cause | Fix |
| --- | --- | --- |
| `Original posts (default sourceType "original") cannot set "canonicalURL"` | `canonicalURL` was set without `sourceType` | For a translation, add `sourceType: translation` and rename `canonicalURL` to `translationOf`. For a verbatim reprint, add `sourceType: reprint`. |
| `Posts with sourceType "translation" must use a self-referencing canonical URL` | `canonicalURL` was set on a `translation` post | Remove `canonicalURL` and put the external URL in `translationOf`. |
| `Posts with sourceType "translation" must set "translationOf"` | Missing or invalid `translationOf` on a `translation` post | Provide a full external `http(s)://` URL without `#` or credentials. |
| `Posts with sourceType "translation" must not use tag "转载"` | Legacy `转载` tag left on a translation | Replace `转载` with `译文`. |
| `Tag "转载" is only allowed when sourceType is "reprint"` | `转载` tag used without `sourceType: reprint` | Add `sourceType: reprint` (verbatim reprint) or switch to `sourceType: translation`, `translationOf`, and tag `译文`. |
| `Tag "译文" requires sourceType: "translation"` | `译文` tag used without `sourceType: translation` | Add `sourceType: translation`, `translationOf`, and explicit `author`. |
| `Posts with sourceType "reprint" must set "canonicalURL"` | Missing or invalid `canonicalURL` on a `reprint` post | Provide a full external `http(s)://` URL without `#` or credentials. |
| `Posts with sourceType "reprint" cannot set "translationOf"` | `translationOf` set on a `reprint` post | Remove `translationOf`, or change `sourceType` to `translation` and remove `canonicalURL`. |
| `must explicitly set "author"` | `author` omitted on a `translation` or `reprint` post | Add `author: <original author>`. |
