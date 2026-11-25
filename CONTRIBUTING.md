# 贡献与写作指南

欢迎为本站贡献文章、修正错别字或改进站点功能。为了保持仓库整洁和内容规范，请遵循以下约定。

## 1. 协作流程（必读）

- **所有改动都必须通过 Pull Request（PR）合入**，禁止直接向 `main` 分支推送（push）提交。
- 推荐工作流：
  1. 从最新的 `main` 分支拉出新分支（如 `post/my-new-article`、`fix/typo-about`、`feat/custom-style`）。
  2. 在特性分支上完成修改并提交。
  3. 提交前在本地运行 `pnpm install && pnpm build`（以及 `pnpm lint` 与 `pnpm format:check`），确认类型检查与构建全部通过。
  4. 推送分支到远端并在仓库发起 Pull Request。不要直接向 `main` 推送。
  5. CI 全绿、且没有未解决的 review 评论后，符合条件的 PR 会自动 squash merge 到 `main`（见第 6 节）。

## 2. 文章和图片放哪

### 文章存放位置

所有博客文章统一放在 **`src/data/blog/`** 目录下（支持 `.md` 与 `.mdx`）：

- 可以直接放在 `src/data/blog/` 根目录，例如 `src/data/blog/hello-world.md`。
- 也可以按主题或年份建立子目录，例如 `src/data/blog/notes/astro-tips.md`（子目录路径会成为文章 URL 的一部分）。
- 以下划线 `_` 开头的文件或目录会被构建忽略，适合临时草稿或内部资料。

### 图片存放位置

根据使用场景选择以下任一位置：

1. **推荐（支持 Astro 自动优化与格式转换）**：放在 **`src/assets/images/`** 目录下（可按文章 slug 建子目录，如 `src/assets/images/hello-world/cover.png`），在文章中通过相对路径或别名引用：
   - 正文引用：`![图片说明](../../assets/images/hello-world/demo.png)`
   - Frontmatter 封面：`cover: ../../assets/images/hello-world/cover.png`
2. **静态直出（不经过构建优化）**：放在 **`public/images/`** 目录下（如 `public/images/hello-world/demo.png`），在文章或 Frontmatter 中以根路径引用：
   - 正文引用：`![图片说明](/images/hello-world/demo.png)`
   - Frontmatter 封面：`cover: /images/hello-world/cover.png`

> 建议优先将文章配图放入 `src/assets/images/`，以获得构建期图片压缩、尺寸校验和现代格式优化。

## 3. 文件命名规范

- **文章文件名**：统一使用 **全小写英文 + 短横线（kebab-case）**，以 `.md` 或 `.mdx` 结尾，不使用空格、大写字母或特殊符号。
  - 推荐：`hello-world.md`、`2026-11-astro-guide.md`、`linux-network-notes.mdx`
  - 避免：`Hello World.md`、`测试文章 1.md`、`my_post!.md`
- **图片文件名**：同样使用 **全小写英文 + 短横线**（如 `cover.png`、`architecture-diagram.webp`），避免中文或空格导致 URL 编码冗长。

## 4. Frontmatter 字段说明与示例

内容集合在 `src/content.config.ts` 中启用了严格校验。**缺少任一必填字段或必填字段为空时，`pnpm build` 会直接报错并中断构建。**

### 字段列表

| 字段            | 类型                                       | 是否必填 | 说明                                                                                                                                                                        |
| --------------- | ------------------------------------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`         | `string`                                   | **必填** | 文章标题（不能为空字符串）                                                                                                                                                  |
| `pubDatetime`   | `Date`                                     | **必填** | 发布日期时间，推荐使用带东八区偏移的 ISO 8601 格式（如 `2026-11-19T13:00:00+08:00`），站点默认时区为 `Asia/Shanghai`                                                        |
| `tags`          | `string[]`                                 | **必填** | 文章标签列表，至少包含 1 个非空标签                                                                                                                                         |
| `description`   | `string`                                   | **必填** | 文章摘要，用于列表卡片、SEO 描述与 RSS 订阅（不能为空字符串）                                                                                                               |
| `cover`         | `image \| string`                          | 可选     | 文章封面图（支持 `src/assets/images/` 相对路径或 `public/` 根路径），同时在未单独设置 `ogImage` 时作为社交分享图                                                            |
| `ogImage`       | `image \| string`                          | 可选     | 自定义社交媒体分享卡片图片                                                                                                                                                  |
| `modDatetime`   | `Date`                                     | 可选     | 最后更新日期时间                                                                                                                                                            |
| `author`        | `string`                                   | 条件必填 | 原创文章可选（默认使用 `site.config.ts` 中的 `site.author`）；`translation` 与 `reprint` **必须显式填写原作者**                                                             |
| `sourceType`    | `"original" \| "translation" \| "reprint"` | 可选     | 内容来源类型，默认 `original`：`original`（本站原创）、`translation`（跨语种译文，自指 canonical 并进 sitemap）、`reprint`（同语种逐字转载，站外 canonical 且不进 sitemap） |
| `translationOf` | `string`                                   | 条件必填 | 仅 `sourceType: translation` 时**必填**，填站外原文的完整 HTTP(S) URL（不含 `#`），仅作出处元数据，不写入 canonical；其余类型禁止填写                                       |
| `draft`         | `boolean`                                  | 可选     | 设为 `true` 时仅在开发模式可见，生产构建不发布                                                                                                                              |
| `featured`      | `boolean`                                  | 可选     | 设为 `true` 时在首页「精选文章」区块置顶展示                                                                                                                                |
| `canonicalURL`  | `string`                                   | 条件必填 | 仅 `sourceType: reprint` 时**必填**，填站外权威原文的完整 HTTP(S) URL（不含 `#`）；`original` 与 `translation` 禁止填写（自动生成本站自指链接）                             |
| `hideToc`       | `boolean`                                  | 可选     | 设为 `true` 时隐藏文章目录                                                                                                                                                  |
| `timezone`      | `string`                                   | 可选     | 单篇文章覆盖时区（IANA 名称，默认继承站点 `Asia/Shanghai`）                                                                                                                 |

> 完整内容来源与 Canonical / Sitemap 规范、三种类型 YAML 模板及报错排查指南见 [`docs/content-source-and-canonical.md`](./docs/content-source-and-canonical.md)。标签 `转载` / `译文` 仅作防呆校验，不驱动 SEO：写译文请填 `sourceType: translation` + `translationOf`（不要填 `canonicalURL`、不要打 `转载`），写同语种逐字转载才填 `sourceType: reprint` + `canonicalURL`。

### Frontmatter 示例

```markdown
---
title: 我的第一篇技术笔记
pubDatetime: 2026-11-19T13:00:00+08:00
tags:
  - 前端
  - Astro
description: 记录搭建中文静态博客过程中的目录规划、内容校验与构建配置经验。
cover: ../../assets/images/my-first-note/cover.png
draft: false
featured: false
---

这里开始正文内容……
```

> 若文章不需要封面图，直接省略 `cover` 字段即可。

## 5. 本地验证

提交 PR 前请确认以下命令均无报错（与 CI 中的检查一致；CI 还会做去品牌扫描）：

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm format:check
pnpm test
pnpm build
```

`pnpm build` 已包含 `astro check`。

## 6. CI 与自动合并

- **所有改动都必须通过 Pull Request 合入，禁止直接推送 `main`。**
- 针对 `main` 的 PR 以及推送到 `main` 的提交会跑 GitHub Actions 工作流 `CI`（job 名称：`CI / build`），包括：依赖安装、去品牌检查（除 `LICENSE` 版权声明外不得出现上游主题原名，大小写与是否带连字符均算）、`pnpm lint`、`pnpm format:check`、`pnpm test`、`pnpm build`（含 `astro check`）。
- **在 CI 全绿、并且没有未解决的 review 评论（unresolved review threads）之后，带 `automerge` 标签的 PR 会自动 squash merge，并在合并后删除分支。** 外部检查（如 CodeRabbit）也计入「全绿」。Codex 等以评论形式给出的 review **不是** status check，因此不会单独挡住 CI；但合并前必须处理完未解决的 review 评论，否则自动合并工作流会跳过该 PR。
- 本仓库是免费私有仓库，无法启用 branch protection / ruleset，也不能打开 GitHub 原生 auto-merge（`allow_auto_merge` 不可用）。因此自动合并由 GitHub Actions 工作流 `Automerge` 执行，而不是 `gh pr merge --auto`。
- **如何开启自动合并：** 给针对 `main` 的、非 draft、同仓库分支的 PR 打上 `automerge` 标签。不要对来自 fork 的 PR 使用该标签（工作流会忽略 fork PR）。
- 工作流会再次校验当前 head SHA 与检查时所见 SHA 一致，避免合并过期提交。使用 `GITHUB_TOKEN` 合并后，不会再触发后续工作流，这是已知且可接受的限制。
- `Automerge` 工作流必须位于默认分支 `main` 才会生效。该工作流合入 `main` 之前，请手动 squash merge（仍须 CI 全绿、review 评论已处理）。
