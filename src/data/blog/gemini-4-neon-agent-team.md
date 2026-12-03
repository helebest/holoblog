---
title: Gemini 4 Neon：用 8 步搭建一支基于谷歌最强模型的 AI Agent 团队（完整教程）
pubDatetime: 2026-11-27T15:29:00+08:00
author: Movez（@0xMovez）
sourceType: translation
translationOf: https://x.com/0xMovez/status/2125577359269019791
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 翻译转载 Movez（@0xMovez）原文：Gemini 4 Neon 单独跑 SWE-sweep 得 12.8%，放进团队运行框架则是 39.0%。文章用 8 步说明如何安装、用 Orchestrator 搭配 Hydrogen、把团队写进 .agents/、跑带核查的 /swarm，以及用 gemini-api、ADK 和 9 条提示词把它用满。
ogImage: ../../assets/images/gemini-4-neon-agent-team/01-cover-2125575620469915648.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[Gemini 4 Neon: Build an AI Agent team with the best Google model in 8 Steps ( Full-course )](https://x.com/0xMovez/status/2125577359269019791)，作者 Movez（[@0xMovez](https://x.com/0xMovez)），发布于 2026 年 11 月 25 日 21:08（北京时间）。

---

![封面「Gemini 4 Neon Agent Team」（完整教程）：Orchestrator、/swarm、核查者、gemini-api；8 步、9 条提示词、6 个真实配置。右侧是 Google Antigravity /swarm 示意图：你发出一条提示词、得到一份摘要；@coordinator（Orchestrator，Neon High 规划、Hydrogen 执行）在共享板上给 @api、@tests、@ui、@film 分派简报（写明拥有、不可碰、完成标准），@verifier 用另一个模型重跑测试并可拒绝，@monitor 在卡住时才发帖；底部是任何 Agent 都可调用的 gemini-api 工具（Deep Research、Nano Banana 2.1 图像、Omni 1.2 Flash 视频、3.8 Flash TTS 语音）](../../assets/images/gemini-4-neon-agent-team/01-cover-2125575620469915648.jpg)

**Gemini 4 Neon 是本月最被低估的 AI 模型，而 99% 的人只用到了它三分之一的能力**

- 一半人在聊天窗口里试了试，得到一个还行的回答，就回到 Claude 去了
- 另一半人单独开 xhigh 来跑，配额还没到午饭就用光了

**谷歌在 11 月 18 日发布了这个模型：**

> **Google AI（[@GoogleAI](https://x.com/GoogleAI)）· 2026 年 11 月 19 日 05:35**
>
> 认识一下 Gemini 4 Neon，我们最新的模型：它把前沿水平的智能，带到复杂的软件工程、知识工作和科学工作流中，并能较快完成端到端任务。
>
> Neon 把前沿水平的表现带进你的日常工作，面向复杂的编码和问题解决，而不必长时间等待。
>
> 你可能会问，它是怎么做到的？
>
> - 更聪明的编码：多文件调试与重构，修改精准、下手克制
> - 有依据的回答：擅长多步指令跟随，并延续我们在抑制捏造方面的进展；在 Google 内部的 Antigravity 测试中，录得迄今最低的捏造率
> - 100 万 token 的上下文窗口：一次消化大型项目、表格和图表
> - 可调的思考：四个思考层级，可随时在速度与深度之间权衡
>
> 看 Gemini 4 Neon 在 [@antigravity](https://x.com/antigravity) 里跑一场 12 小时的 /swarm：根据档案照片重建艾伦·图灵 1936 年的书房，还带有一台可运行的通用图灵机，也就是现代计算的蓝图。
>
> [查看原帖](https://x.com/GoogleAI/status/2123168242797809944)（原帖附视频）

> 在 alpha 之前，关注我的 Substack 获取更多内容：[substack.com/@0xmovez](https://substack.com/@0xmovez)

如果你觉得 Neon 不过是谷歌拿来对标 Opus 的更便宜方案，你并不孤单。我也这么想过。

但 Neon 并不是被做成聊天机器人的。谷歌把它做成一个团队的老板：规划工作、分配下去、检查，然后签核。

谷歌自己的数字：同一个模型，单独跑 SWE-sweep 得分为 **12.8%**，放进它的团队运行框架（harness）里则是 **39.0%**。同样的权重，结果是 3 倍。

Theo 就是这么用的。他的 Neon swarm 用了不到 10 个小时，就超过了另一个模型追了 7 天以上才得到的结果：二进制体积缩小 5.95 倍，测试套件快了 48.6%。

**在这篇文章里，我会确切说明怎么做：**

- 拿到 Neon 的 4 种途径，包括 19.99 美元的套餐，以及一条适合 Workspace 账号的 API 密钥路线
- 那个把 Neon 和半价工人搭配在一起的 Orchestrator 设置
- 把整个 AI 团队写进一个文件夹：规划者、工人、核查者
- 那条 /swarm 提示词，它的核查者在内容交付前抓住了 2 条错误发现
- 把谷歌最新的工具（视频、音频和文档作为工具结果，11 月 23 日发布）用在 Claude Code 和 Codex 里
- 用 ADK 把同一支团队写成代码，再在上面做一个动态设计工作室
- 9 条可直接复制的提示词

一个晚上就能搭好。所以先收藏，你会回来看的。

## 图景：Neon 团队里谁负责什么

谷歌自己的发布帖只用一句话描述了设想中的配置：一个快速、判断力强的 Orchestrator，指挥并行的 Hydrogen 子 Agent。

![「The Neon agent team, end to end」：一条提示词进去，规划者、工人、核查者和 Gemini API 工具协作，一份经核查的结果出来。你通过 T3 Code、应用或 agy CLI 进入 Google Antigravity 运行框架，仓库规则来自 AGENTS.md 和 .agents/，账号是 AI Pro、Ultra 或 API 密钥。Orchestrator（Gemini 4 Neon High）负责规划、修正和判断；/swarm 板上的 @landing、@film、@copy 等 Hydrogen 工人在被提及之前休眠且不产生费用；@verifier 换模型、用全新上下文核对构建、测试和行号，驳回则回去修改；@monitor 仅在 swarm 卡住时发帖。经核查的结果可以是 PR、mp4 或排序报告，你只读一次。底部是无状态的 gemini-api CLI：Deep Research、Nano Banana 2.1、Omni 1.2 Flash、3.8 Flash TTS](../../assets/images/gemini-4-neon-agent-team/02-body-2125563089701502976.jpg)

这些席位如下：

- **Gemini 4 Neon（High）：** 阅读代码仓库，撰写简报，在工人卡住时修正计划，并做签核。
- **Gemini 4 Hydrogen：** 每人一份范围明确的任务，各自一份工作副本，在被提及之前休眠且不产生费用。
- **换一个模型、全新的上下文：** 核对路径、行号和测试。换模型是为了不和工人共享盲点。
- **gemini-api CLI：** 深度研究（Deep Research）、图像、视频、语音、音乐。任何带有 shell 的 Agent 都可以调用它。

---

## 01. 安装并选好你的席位

**Neon 通过四扇门到达你这里，你选哪一扇，就决定了怎么付费。**

- Antigravity 应用和 agy CLI 计入你的 AI Pro 或 Ultra 配额。
- T3 Code 通过 ACP 驱动同一套 Antigravity 运行时，因此也走你的订阅。

Gemini API 和 ADK 按 token 计费。现在先选一个主席位。之后再加其他入口，不用重做任何事，因为它们都会读取同一份 `.agents/` 文件夹和 `AGENTS.md`。

> Option A · Antigravity 应用或 CLI（订阅）：

桌面应用是观察 swarm 最省事的地方。CLI 则适合放在服务器上，或通过 SSH 使用。

![终端截图，在 ~/code/launch-kit 中安装并运行 agy 1.5.12。标题显示 Antigravity CLI、Google AI Pro，模型为 Orchestrator（Gemini 4 Neon High），执行者是 Gemini 4 Hydrogen，已加载 AGENTS.md 以及 4 个 Agent、3 个 skill、2 条规则。用户发出 /swarm，要求为 landing page、20 秒发布影片和文档各派一个工人，核查者用 Claude Opus 5.5 跑 npm run build 和 Lighthouse。板上出现简报，其中 @verifier 以 pricing.tsx:42 与 plans.ts:11 不一致为由拒绝了 @landing 的第 5 号帖](../../assets/images/gemini-4-neon-agent-team/03-body-2125563947507986433.jpg)

无论走哪条路，都先装上 CLI，只要两分钟：

<!-- prettier-ignore -->
```bash
# macOS / Linux (installs to ~/.local/bin/agy)
curl -fsSL https://antigravity.google/cli/install.sh | bash

# Windows PowerShell
irm https://antigravity.google/cli/install.ps1 | iex

# check and start
agy --version
agy
```

```caption
在 macOS / Linux 上用安装脚本把 agy 装到 ~/.local/bin/agy；Windows 用 PowerShell 脚本。
然后检查版本并启动。
```

在应用里：**New Project → Add Folder → Create**，然后选择 **Local** 或 **New worktree** 作为模式。首次启动时，它会提供

**Bring over my setup from other Agentic Developer Tools**。如果你已经在 Claude Code、Codex、Cursor 或 Gemini CLI 里有 MCP 服务器、skill 或规则，就选是。它会导入这些内容，而不用你手工复制文件。

> Option B · 用 API 密钥代替订阅

如果你用的是买不了 AI Pro 的 Workspace 账号（也就是下面 Richie 碰到的那堵墙），就用付费的 Gemini API 密钥来跑 CLI。

把下面这段放进 `~/.gemini/antigravity-cli/settings.json`：

<!-- prettier-ignore -->
```json
{ "modelProvider": "gemini" }
```

```caption
在配置里把模型提供方设为 gemini。
```

<!-- prettier-ignore -->
```bash
export GEMINI_API_KEY="your-key"
agy   # header should now say "Gemini API key"
```

```caption
导出 GEMINI_API_KEY，再运行 agy，标题栏应显示「Gemini API key」。
```

> **Richie（[@richiemcilroy](https://x.com/richiemcilroy)）· 2026 年 11 月 24 日 08:21**
>
> 好吧，我认了。在 T3 Code 里用 Gemini 4 Neon，怎样才能用得最好、用量也最划算？
>
> 自从 Cursor 还是个新玩意儿之后，我就再也没用过 Gemini 模型。上一次尝试是在那之前，我得登录某个莫名其妙的 Google「App Studio」网站之类的地方，还要求有某种 Gemini 订阅。我当时用的是 Google Workspace 账号，买不了？好像必须用 Google 个人账号？
>
> 那次体验非常糊涂。希望现在已经好很多了。
>
> [查看原帖](https://x.com/richiemcilroy/status/2125021999776903485)

> Option C · T3 Code（一个窗口里用上各家实验室）

第 5 步会正经讲到。

如果 T3 Code 已经是你的日常主力，就从那里开始：**Settings → Providers → Antigravity**，安装运行时，登录。Neon 会出现在和你的 Claude、GPT 席位同一个模型列表里。

![T3 Code 的 Providers 设置页，环境为 woodrig-pc、Windows x64。Antigravity 已开启，登录方式为 Google 账号，账号已确认 Google AI Pro，运行时为托管的 Antigravity 1.5.12。模型列表包括 Gemini 4 Neon、Hydrogen、Carbon，以及 Orchestrator、Claude Opus 5.5 和 Claude Sonnet 5.5。下方 Claude Code（Max）和 Codex（Pro）也已登录并开启](../../assets/images/gemini-4-neon-agent-team/04-body-2125564232120897536.jpg)

在 Antigravity 里，Neon 正在向付费的 Google AI Pro 和 Ultra 订阅者推送（企业则通过 Gemini for business）。

**/swarm** 本身在所有套餐上都能用，所以在免费套餐上，你仍然可以先用能看到的模型学习这套工作流，升级后再把 Orchestrator 换成 Neon。

---

## 02. 设定大脑：Orchestrator 和思考层级

**最重要的那一项设置不是提示词，而是在模型选择器里选「Orchestrator」。**

![Antigravity 应用窗口，项目 flaviocopes.com，模型选择器打开。列表中高亮的是 Orchestrator Gemini 4 Neon High，旁边展开规划者选项：Gemini 4 Neon Medium、Carbon Medium、Argon Medium、Claude Opus 5.5 Medium。背景问题是「What should we build today?」，输入框下方显示当前为 Gemini 4 Neon High](../../assets/images/gemini-4-neon-agent-team/05-body-2125564692546326528.jpg)

Orchestrator 在一次会话里跑两个模型：Neon 做规划者，Hydrogen 做执行者。Hydrogen 碰到阻力时，会把控制权交回 Neon，由它检查状态、修正计划，再继续。

你在决策上用到 Neon 的判断力，在敲键盘的活上付的是 Hydrogen 的价格。

选好这一对：

1. 打开聊天框下方的模型选择器，选择 **Orchestrator · Gemini 4 Neon High**。
2. 要改这一对，去 **Settings → Models → Orchestrator Settings**。规划者可选 Gemini 4 Neon（默认）、Carbon、Argon 和 Claude Opus 5.5。执行者可选 Gemini 4 Hydrogen（默认）和 Claude Sonnet 5.5。
3. 第一周先保留默认。只有在跨越多天、跨度很长的工作里，才把规划者换成 Carbon。

### 按任务来选思考层级：

Neon 有四个层级：low、medium、high（默认）和 xhigh。

以前的旋钮已经没了。如果你向 API 发送 `thinking_budget` 或 `MINIMAL`，会得到 HTTP 400，所以从任何正在从 Gemini 3.x 迁移的代码里删掉它们。

![图「按任务而不是按习惯选择思考层级」，给出 Gemini 4 Neon 相对 low 的每任务成本及各层级用途。thinking_level 为 low、medium、high（默认）、xhigh；发送 thinking_budget 或 MINIMAL 会得到 HTTP 400。Low 为 1 倍，用于分类、路由和小型、规格明确的函数；Medium 为 2.5 倍，用于你还在回路里时的快速来回；High 为 5 倍，默认日常写代码、跑 Agent 和工具循环，Philipp Schmid 建议从这里开始；xhigh 为 8.6 倍，用于架构、棘手调试、评估和科学。Holter 给出 xhigh 相对 high：AutomationBench +0.1、FrontierCode +1.1、GDP.pdf -5.4、Terminal-Bench Science +4.3，每任务成本约 +72%](../../assets/images/gemini-4-neon-agent-team/06-body-2125565115466444801.png)

成本曲线比看上去更陡。Adam Holter 给出的每项任务成本相对 low 是 1 倍、2.5 倍、5 倍和 8.6 倍。

从 high 升到 xhigh，每项任务大约贵 72%，换来的是 Terminal-Bench Science +4.3、FrontierCode +1.1、AutomationBench +0.1，而在 GDP.pdf 上反而掉了 5.4 分。

Google DeepMind 的 Philipp Schmid 给出了我在用的那条规则：

> **Philipp Schmid（[@\_philschmid](https://x.com/_philschmid)）· 2026 年 11 月 23 日 20:19**
>
> Gemini 4 Neon 思考强度的默认用法：
>
> - Medium：我还在回路里时，用来快速来回
> - High：日常写代码和跑 Agent 的主力
> - xHigh：架构、调试和深度推理
>
> 从 High 开始。把 xhigh 留给评估、调试、测试和长时间运行的任务。
>
> [查看原帖](https://x.com/_philschmid/status/2124840350472622124)

---

## 03. 把团队写进 .agents/

没有成文规则的 swarm，每次运行都会重新学习你的仓库。Antigravity 会在任何 Agent 启动之前读取一组固定的文件，所以你的团队其实住在这里。

它会从仓库根目录和上级目录加载 `AGENTS.md` 和 `GEMINI.md`，以及 `.agents/` 里的全部内容。个人默认值放在 `~/.gemini/config/`。

> 这个文件夹：

<!-- prettier-ignore -->
```text
your-repo/
├── AGENTS.md                 # shared rules: every agent, every tool
├── GEMINI.md                 # Gemini-only notes (optional)
└── .agents/
    ├── agents/               # custom subagents, one .md each
    │   ├── planner.md
    │   ├── implementer.md
    │   ├── verifier.md
    │   └── motion-designer.md
    ├── rules/*.md
    ├── skills/<name>/SKILL.md
    ├── hooks.json
    └── mcp_config.json
```

```caption
仓库结构：根目录放 AGENTS.md 和可选的 GEMINI.md；
.agents/ 下分放自定义子 Agent、规则、skill、hooks 和 MCP 配置。
```

Antigravity 只扫描一层。如果某个子 Agent 需要把辅助文件放在旁边，它也可以放在 `.agents/agents/<name>/agent.md`。

> **AGENTS.md：写给 swarm，而不是写给人**

swarm 发出的简报有三个部分：一个工人拥有什么，它不能碰什么，以及何时算完成。

把规则写成同样的形状，每份简报都会继承它们。

<!-- prettier-ignore -->
```markdown
# AGENTS.md

## Project
<one paragraph: what this repo is, stack, how to run it>

## Commands (agents may run these without asking)
- install: pnpm install
- test: pnpm test
- typecheck: pnpm tsc --noEmit
- lint: pnpm lint

## Ownership
- app/(marketing)/  → landing work only
- content/          → copy only, Markdown
- lib/billing/      → nobody edits without @verifier sign-off

## Done means
- tests and typecheck pass
- every claim in a report has a repo-relative path + 1-based line number
- post "@verifier [done]" with a summary under 15 lines

## Never
- push, deploy or touch .env*
- rewrite files outside your owned paths
- invent numbers: if you did not measure it, say "not measured"
```

```caption
AGENTS.md 示例：项目简介、Agent 可自行运行的命令、目录所有权、完成标准，
以及禁止推送、部署、改 .env、越权改文件和编造数字。
```

> **自定义子 Agent**

每个文件是 YAML frontmatter 加上一段系统提示词。只有 name 和 description 是必填的。

这是我在用的核查者，因为它是那个能把自己赚回来的角色：

<!-- prettier-ignore -->
```markdown
---
name: verifier
description: Read-only reviewer. Checks every path, line number and test claim in worker reports before anything is accepted.
tools: [view_file, grep_search, find_by_name, run_command]
model: pro
commandExecutionPolicy: sandbox
skills: [skills/test-runner]
---
You review, you never edit.
For each report you receive:
1. Open every file path cited. If a path or 1-based line number is wrong, reply to the author with the exact mismatch.
2. Re-run the commands the worker claims passed (test, typecheck). Paste the last 20 lines of output.
3. Flag any number that has no command or file behind it.
Only post "[accepted]" when all three hold. Otherwise post "[rejected]" with a numbered list of fixes.
```

```caption
verifier 子 Agent：只审查、不修改；
核对路径和行号，重跑声称通过的命令，对没有依据的数字提出异议；
三项都成立才发 [accepted]，否则发 [rejected] 并列修复项。
```

其他值得了解的字段：`mainAgent` 和 `subagent`（它可以在哪里被使用）、`mcpServers`，以及 `commandExecutionPolicy`，取值是 off、auto、eager 或 sandbox（默认）。在信任工人之前，让他们保持在 sandbox 上。

![Antigravity 的 Customizations 页，内容来自 .agents/、AGENTS.md 和 ~/.gemini/config/。自定义 Agent 有 planner（pro）、implementer（flash）、verifier（pro、sandbox）、motion-designer（pro）；规则包括 AGENTS.md、rules/no-secrets.md 和仅用于 film/**、app/** 的 rules/brand-tokens.md；skill 有 render-film、gemini-api、launch-checklist；MCP 服务器有 github 和 playwright。工作区为 launch-kit](../../assets/images/gemini-4-neon-agent-team/07-body-2125565963340849152.jpg)

打开侧边栏里的 **Customizations**。你的四个 Agent 会出现在 Agents 下面。在聊天里输入 `@verifier check README.md`，它应当在自己的上下文里回答。

---

## 04. 跑你的第一次带核查的 /swarm

**输入 /swarm，按 Tab，然后把工作描述成若干独立的轨道，外加一个核查者。** 你的对话会变成 `@coordinator`。

![Antigravity 的 /swarm 看板「launch-kit: landing page, launch film, docs」，板上 6 条、成员 6 人。@coordinator 给 @landing 的简报限定只改 app/(marketing)/，完成条件是 npm run build 通过且 Lighthouse 不低于 90；给 @film 的简报要求用一个 HTML 文件做 20 秒、60 fps 的发布影片，旁白走 gemini-api tts，完成条件是 mp4 存在且时长 20.0 秒正负 0.2 秒。@copy 已向核查者提交 content/landing.md 第 1 到 48 行。[verifier] 拒绝第 5 号：pricing.tsx:42 把价格写死为 19 美元，但 config/plans.ts:11 写的是 24 美元，且 Lighthouse 为 87，要求两处都修好后再标记完成](../../assets/images/gemini-4-neon-agent-team/08-body-2125568230018158592.jpg)

它会花大约一分钟检查仓库，拉起有名字的工人，并在一块共享板上给每人贴出一份公开简报。待命中的工人不消耗 token。你看的是这块板，而不是十二个聊天标签页。

> **Kevin Hou（[@kevinhou22](https://x.com/kevinhou22)）· 2026 年 11 月 24 日 06:33**
>
> 如果你还没试过用 Neon 和 Orchestrator 跑 /swarm，那可就错过了。
>
> 配额刚刚重置，现在正是尝试的好时候。
>
> [查看原帖](https://x.com/kevinhou22/status/2124994672682733856)（原帖附视频）

你的第一次 swarm 不应当改任何东西。

这是 Flavio Copes 在 Kevin Hou 推荐之后，在自己站点上跑过的原话提示词。它是很好的模板，因为它点明了文件、输出格式和核查者的职责：

<!-- prettier-ignore -->
```text
/swarm Audit three areas of flaviocopes.com with separate read-only workers:
(1) scripts/check-internal-links.mjs and recent drafts for broken internal links,
(2) scripts/audit-images.mjs and public/images/ for oversized or unused assets,
(3) scripts/build-site.mjs and package.json for the biggest build-time bottlenecks.
Have a verifier cross-check every reported file path and line number,
then post one ranked summary on the board.
```

```caption
一次只读 /swarm：用独立工人分别审计 flaviocopes.com 的内链、过大或未使用的图片，以及构建瓶颈；
核查者核对路径和行号后，在板上贴一份排序摘要。
```

换成你自己的三个区域。保持这个形状：编号的轨道、只读、核查者核对路径和行号、一份排序后的摘要。

![flaviocopes.com 三区域只读审计的 /swarm 看板。@coordinator 分别给 @links-auditor、@images-auditor、@build-auditor 发出只读简报，核对内链脚本与近稿、过大或未使用的图片，以及构建流水线中的瓶颈，禁止改文件或做破坏性的 astro build；第 4 条简报要求核查者对照仓库逐条核对路径和从 1 起算的行号，发现问题直接回复相应审计员](../../assets/images/gemini-4-neon-agent-team/09-body-2125567679582932992.jpg)

### 那一次运行里实际发生了什么

拉起了五名成员：`@links-auditor`、`@images-auditor`、`@build-auditor`、`@verifier` 和 `@monitor`，全部跑在 gemini-4-hydrogen 上。

工人们回报了结果。随后核查者在第 7 号报告里标出了两条错误主张。链接审计员在 9 分 42 秒后贴出了更正报告，核查者签核，协调者把一份排序后的 10 项摘要作为第 14 号帖发出。

![「一次真实 /swarm 运行的解剖」，来源是 Flavio Copes 对 flaviocopes.com 的只读审计，Orchestrator 为 Neon High 加 Hydrogen，共 14 条板帖。@coordinator 先后向链接、图片、构建审计员和核查者发出简报，核查者待命且不耗 token。审计员提交第 7、8、12 号报告后，核查者在第 10 号帖标出第 7 号里的 2 条错误主张，链接审计员在 9 分 42 秒后交出更正报告，第 13 号帖确认三条轨道均已核查，第 14 号是排序后的 10 项摘要交给你](../../assets/images/gemini-4-neon-agent-team/10-body-2125567905815306240.jpg)

这些发现是真的：233 MiB 未使用或被遮蔽的资源，一个漏掉 3,646 张图中 3,021 张的图像审计脚本，一个对 79 个付费应用视而不见的链接检查器，以及一次以并发 2 跑大约 8,721 个产物的构建。

![同一 launch-kit swarm 的 Members 页：@coordinator 跑在 gemini-4-neon 上；正在工作的有 @landing（修 pricing.tsx:42、压缩主图）、@film（5 场中的第 3 场，120 BPM 跟拍）和换了 claude-opus-5-5 的 @verifier（正在重跑 npm run build 和 Lighthouse）；@copy 待命，上一条是第 4 号已完成；@monitor 待命，尚无发帖](../../assets/images/gemini-4-neon-agent-team/11-body-2125568338902257664.jpg)

一次单独的聊天会很有把握地报告前两项，并且永远不会去核对它们。

> 然后让它写代码

只读运行看起来对了之后，再交给它所有权。下面两条提示词改写自 Antigravity 文档：

<!-- prettier-ignore -->
```text
/swarm Add input validation to the three API handlers in src/routes/users.ts,
src/routes/orders.ts and src/routes/products.ts. Give each handler its own worker,
add tests next to each handler, and have a verifier run npm test when they finish.
```

```caption
一次写代码的 /swarm：给三个 API 处理函数分别配工人做输入校验并就近补测试，
完成后由核查者跑 npm test。
```

<!-- prettier-ignore -->
```text
/swarm Add retry with exponential backoff to the HTTP client in pkg/httpclient
and the webhook sender in pkg/webhooks. Run the verifier on a different model
than the workers, and have it check for race conditions and run go test -race ./...
```

```caption
另一次写代码的 /swarm：给 HTTP 客户端和 webhook 发送器加指数退避重试；
核查者换一个模型，检查竞态并跑 go test -race。
```

第二句很重要。默认情况下，工人跑的是和你这次对话相同的模型。

要求核查者换一个模型，你就能得到一份不与工人共享盲点的第二意见。

---

## 05. 在 T3 Code 里混用各家实验室

我见过的最好的 Neon 配置，并不是处处都用 Neon。它们把 Neon 真正擅长的席位留给它，其余交给其他实验室，而且都走各自的订阅。

T3 Code 让这件事变得容易，因为它把各家实验室的原生运行框架并排跑起来：Claude Code、Codex，以及现在通过官方 ACP Agent 接入的 Antigravity（t3dotgg 的 PR #9348）。

> **Theo - t3.gg（[@theo](https://x.com/theo)）· 2026 年 11 月 19 日 12:32**
>
> 又一次出人意料的好模型发布，我很庆幸自己在用 T3 Code。
>
> - Fable 主导实现
> - GPT-6.2 Astra 当试玩者
> - Gemini 4 Neon 专写文案
>
> 全都走各自的原生运行框架和订阅 :)
>
> [查看原帖](https://x.com/theo/status/2123273253850628260)（原帖附图片）

Theo 的分工是有意为之。Neon 文笔好，也听得进否定指令。他测试过：让它忽略某个 skill 的写作风格，它照做了。

在代码审查里，它给了他 21 条有效发现、5 条次要问题、0 条错误。但在架构问题上，72 条主张里错了 10 条。所以：Neon 负责写和审，另一个模型主导实现，第三个模型来扮演用户。

而且不只是 T3 Code。Neon 也在把人从其他编辑器里拉过来：

> **lauren（[@poteto](https://x.com/poteto)）· 2026 年 11 月 25 日 05:26**
>
> 没想到自己会说这句话，但我现在在 Cursor 里日常使用 Gemini Neon 了。
>
> 这是个好模型。
>
> [查看原帖](https://x.com/poteto/status/2125340394938593344)

> 接入 Antigravity：

1. **Settings → Providers**，启用 **Antigravity**，点击安装运行时（需要 Antigravity 1.5 及以上，建议 1.5.12，大约 1.25 GiB）。
2. **Sign in**，四种方法之一：Google 账号、Gemini Enterprise、Gemini API 密钥，或 Agent Platform（Vertex）。买不了 AI Pro 的 Workspace 用户应走 API 密钥或 Enterprise 路线。
3. 在模型列表里选择 Gemini 4 Neon。思考层级选择器就在它旁边。
4. 原生命令会透传：`/plan`、`/compact`、`/goal`。skill 从 `.agents/skills` 加载，和第 3 步是同一个文件夹。

![T3 Code 窗口正在跑「Launch Film And Landing Copy」。提示词要求计划用 Claude 实现、文案和发布影片用 Gemini 4 Neon、审查用 GPT，并在 mp4 渲染完成且构建变绿时停止。计划由 Gemini 4 Neon High 拆成 3 条轨道加 1 名审查者，文案和影片共享 docs/launch-brief.md。四个子 Agent 正在运行：按简报写文案、20 秒影片、落地页构建，以及审查构建、无障碍和价格计算。右侧显示分支 master，上下文 184k/1m，模型为 Gemini 4 Neon High](../../assets/images/gemini-4-neon-agent-team/12-body-2125568982614781952.jpg)

> 一套管用的分工：

- **规划者和审查者：** 开 High 的 Neon。判断力强，文笔好，便宜到可以在每个 PR 上跑。
- **大量实现：** 通过 Orchestrator 使用 Hydrogen，或者，如果你已经在为 Claude 付费，就用你的 Claude 席位。
- **试玩者：** 干脆换一家实验室。它不应当读过那份计划。
- **3D 和重度着色器的工作：** 不要只靠 Neon 一个模型。Theo 说它的 3D 输出偏弱，而且那些看起来很出色的 swarm 演示，都有人指定过视觉风格。

Theo 的配置故事，是「团队」这一想法最好的证明：他让 Neon 在他的 Windows 机器上配好带认证的 Antigravity，在 T3 Code 里验证，并通知另一个线程，只用了 8 分钟。

做这件事的时候，它还发现 T3 Code 的 Antigravity 适配器在丢弃 `html_render` 帧，于是绕过了这个问题并开了一个 PR。

---

## 06. 让每个 Agent 用上 Gemini 的工具

**过去 72 小时里发布的两件事，改变了一个 Neon 团队能够触达的范围。**

11 月 23 日，Gemini API 开始接受视频、音频和文档作为函数结果。11 月 24 日，谷歌开源的 gemini-api CLI 火了起来，于是你的 Claude Code 或 Codex Agent 现在可以从自己的 shell 调用 Gemini 的整套媒体能力。

> **青山（[@lbang_2580](https://x.com/lbang_2580)）· 2026 年 11 月 24 日 15:27**
>
> 再见了Antigravity ！！！😱😱
>
> 谷歌刚刚开源了 gemini-api-cli：纯 Go、零依赖、单文件。
>
> 作用就一句：让你手上的 Claude Code、Codex 能顺手调 Gemini。
>
> 生图、啃 PDF、后台跑调研，都是一行命令的事。
>
> 不切窗口、不换客户端、不用把上下文重讲一遍。工具终于开始适应人了😤
>
> https://github.com/google-gemini/gemini-api-cli
>
> [查看原帖](https://x.com/lbang_2580/status/2125129105603719203)

这个标题错得很有用。这并不是要和 Antigravity 说再见。而是说，你团队里属于 Gemini 的那一半，再也不必住在 Antigravity 里面。

> 安装 gemini-api（v0.5.0，11 月 20 日）：

<!-- prettier-ignore -->
```bash
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.sh | bash
# Windows PowerShell
iwr -useb https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.ps1 | iex
# or with Go
go install github.com/google-gemini/gemini-api-cli/cmd/gemini-api@latest

# store the key in your OS keychain, then check
gemini-api configure --api-key "YOUR_API_KEY"
gemini-api whoami
gemini-api generate "Hello from my agent" --dry-run
```

```caption
安装 gemini-api：macOS / Linux 用安装脚本，Windows 用 PowerShell，或用 go install。
随后把密钥存进系统钥匙串，并用 whoami 和一次 --dry-run 生成来检查。
```

> 教会你的 Agent 它的存在：

把 README 里的这段贴进 `AGENTS.md`、`CLAUDE.md` 或 `.cursorrules`：

<!-- prettier-ignore -->
```text
You have access to gemini-api through the shell.
Use it to call Gemini models, generate or edit media, analyze files, or launch managed agents.
1. Inspect --help or --usage to choose a command, and --schema when building a --body JSON payload.
2. Preview API calls with --dry-run (or --dry-run --output-format json).
3. For discrete JSON output or --jq filtering on streaming commands (generate, agent run, agent status --stream), pass --stream=false --output-format json (--background on agent run returns a single interaction without streaming unless --stream is passed).
4. Capture returned file paths (from media commands) and interaction IDs (from agent/model runs) to continue multi-step tasks.
```

```caption
贴进 AGENTS.md 的说明：Agent 可通过 shell 调用 gemini-api；
先看帮助再选命令，用 --dry-run 预览，需要离散 JSON 时关闭流式输出，并保存返回的文件路径和 interaction ID。
```

它在设计上是无状态的。计划与上下文由你的 Agent 掌管；gemini-api 只负责发出调用，并返回一个文件路径或一个 interaction ID。

你的团队最常用的命令：

<!-- prettier-ignore -->
```bash
# background Deep Research, returns an ID immediately
ID=$(gemini-api agent run "Research competing pricing pages for dev tools and cite sources" \
  --agent deep-research-preview-04-2026 --background --jq '.id')
gemini-api agent status "$ID" --stream=false --output-format json

# read a PDF / compare screenshots
gemini-api analyze --input product-brief.pdf "What should we build first, and why?" > plan.md
gemini-api analyze --input before.png --input after.png "Summarize the visual design changes"

# media: Nano Banana 2.1, Omni 1.2 Flash, 3.8 Flash TTS, Lyria
gemini-api image "A friendly robot mascot, soft studio lighting" --out ./assets/mascot.jpg
gemini-api video "A slow camera move through a sunlit workshop" --out ./assets/
gemini-api tts "Welcome. Let's build something together." --out ./assets/welcome.wav
gemini-api music "Warm ambient music for a product walkthrough" --out ./assets/
```

```caption
常用命令：
后台启动 Deep Research 并查询状态；
分析 PDF 或对比截图；
以及用 Nano Banana 2.1、Omni 1.2 Flash、3.8 Flash TTS 和 Lyria 生成图像、视频、语音和音乐。
```

### 11 月 23 日的发布：工具可以返回视频

> **Philipp Schmid（[@\_philschmid](https://x.com/_philschmid)）· 2026 年 11 月 24 日 02:12**
>
> Gemini 4 Neon 现在能原生读取工具或子 Agent 返回的视频和音频片段了！今天我们正在向 Gemini API 推出文档、音频、视频的函数结果。
>
> 函数调用现在支持所有原生模态，让工具使用更接近原生的用户输入。你现在可以做的一些例子：
>
> - 原生的 Agent 视频编辑器
> - 能听出语气和停顿的 Agent 搜索
> - 能把 UI bug 回放成视频的 UI 子 Agent
> - Agent 播客剪辑器
>
> 开始使用：https://aistudio.google.com/docs/function-calling?e=0#multimodal
>
> [查看原帖](https://x.com/_philschmid/status/2124929125974450503)（原帖附视频）

在此之前，工具只能把文本交给 Neon。现在，一个 UI 子 Agent 可以把一个 bug 录成 mp4，作为函数结果返回，Neon 会自己看这段视频，而不是去读别人对它的描述。

![图「新变化：工具和子 Agent 可以把视频、音频和文档交给 Neon」，Gemini API 多模态函数结果，2026 年 11 月 23 日推出。Neon（orchestrator、high）发起 function_call 让 UI 子 Agent 录下 bug.mp4，函数结果以视频块返回并把 media_processing 设为 agentic，也可返回音频和 Office 文档；Neon 自己观看片段，修复和 PR 指向它看到故障的那一秒，而不是一则日志。一条规则：把媒体留在工具结果里，不要作为新的用户轮次贴回去](../../assets/images/gemini-4-neon-agent-team/13-body-2125570843744800768.png)

电话录音、一份 .docx 规格说明，或电子表格里的一个标签页，也是一样。让这件事成立的规则是：把媒体留在工具结果*里面*。不要把它再粘贴成一轮新的用户输入，否则会打断函数调用链。

---

## 07. 用 ADK 把团队作为代码交付

Antigravity 是你为自己跑这支团队的地方。当这支团队必须为其他人跑起来（一个 Slack 机器人、一份夜间任务、一个 API），你就要在 ADK 2.0 里重建同一张图，并部署到 Cloud Run。

![图「用代码组建同一支团队：ADK 2.0 Workflow 加 Interactions API」。应用用户经 Cloud Run 前端进入。工作流中，gemini-4-neon 规划者（思考层级 HIGH）连到路由节点，再扇出到三个单轮 Hydrogen 工人（api、ui、tests），经 JoinNode 汇合后交给输出 schema 为 Verdict 的 Neon 核查者，通过则回复用户，驳回则回到规划者。右侧列出 Neon 与 Hydrogen 的 API 标价、Interactions API 的 previous_interaction_id，以及 MCP 工具和 Agent Runtime](../../assets/images/gemini-4-neon-agent-team/14-body-2125571119046377472.png)

模型角色保持不变：Neon 负责规划和核查，Hydrogen 工人向外铺开，一条条件边把被拒绝的工作送回来。

> 最小而有用的交接：Interactions API：

直接来自谷歌的 Neon 开发者指南。Neon 做规划，然后 Hydrogen 通过 `previous_interaction_id` 接过同一条线程，这样你就不必把计划再发一遍：

<!-- prettier-ignore -->
```python
from google import genai

client = genai.Client(enterprise=True, project="PROJECT_ID", location="global")

plan_turn = client.interactions.create(
    model="gemini-4-neon",
    input="Design a 3-step plan to migrate our REST order service to gRPC in Go.",
    store=True,
)
exec_turn = client.interactions.create(
    model="gemini-4-hydrogen",
    input="Implement step 1 (.proto service definition) from the plan.",
    previous_interaction_id=plan_turn.id,
)
print(exec_turn.output_text)
```

```caption
Interactions API 最小交接：
Neon 制定把 REST 订单服务迁到 gRPC 的 3 步计划并存储会话，
Hydrogen 通过 previous_interaction_id 接过同一条线程，只实现第 1 步。
```

> 完整的图：ADK 2.0 Workflow：

ADK 2.0 的工作流是节点之间的边。一个元组会向外铺开，一个 `JoinNode` 等待每一条分支，并把一个以节点名称为键的字典交给下一个节点；一个路由字典则让边带上条件。

只要回边是有条件的，循环就是允许的。下面是这支团队的一份可改写草图（请按你所用版本的 ADK 文档核对名称）：

<!-- prettier-ignore -->
```python
from pydantic import BaseModel
from google.adk import Agent, Workflow, Event
from google.adk.workflow import START, JoinNode
from google.genai import types

HIGH = types.GenerateContentConfig(thinking_config=types.ThinkingConfig(thinking_level="HIGH"))

class Verdict(BaseModel):
    accepted: bool
    fixes: list[str]

planner = Agent(name="planner", model="gemini-4-neon", generate_content_config=HIGH,
    instruction="Split the request into api, ui and tests briefs. Each brief: owns / must not touch / done.")
worker_api   = Agent(name="worker_api",   model="gemini-4-hydrogen", instruction="Do only the api brief.")
worker_ui    = Agent(name="worker_ui",    model="gemini-4-hydrogen", instruction="Do only the ui brief.")
worker_tests = Agent(name="worker_tests", model="gemini-4-hydrogen", instruction="Do only the tests brief.")
join = JoinNode(name="join")
verifier = Agent(name="verifier", model="gemini-4-neon", generate_content_config=HIGH,
    output_schema=Verdict, instruction="Check every claim against the code. Reject anything unverified.")

def check(node_input: Verdict):
    yield Event(route="pass" if node_input.accepted else "revise")

def respond(node_input):
    return "Done. Summary for the user."

root_agent = Workflow(
    name="neon_team",
    edges=[
        (START, planner, (worker_api, worker_ui, worker_tests), join, verifier, check),
        (check, {"pass": respond, "revise": planner}),
    ],
)
```

```caption
ADK 2.0 工作流草图：
Neon 规划者拆出 api / ui / tests 简报，三个 Hydrogen 工人并行，
JoinNode 汇合后由 Neon 核查者按 Verdict schema 接受或驳回，驳回则有条件地回到规划者。
```

在工作流里，Agent 节点默认是 `mode="single_turn"`，意思是它看不到之前的对话。

这对工人来说正合适：一份干净的简报，没有残留的上下文。如果你更想从 ADK 去驱动一个真正的 Antigravity Agent，`google.adk.labs.antigravity` 里有 `AntigravityAgent`。

---

## 08. 把它做成一个动态设计工作室

这周传播最广的 Neon 演示不是应用，而是视频。而每一个好的例子都是代码：一个带有 Canvas、Three.js 或 WebGL 的单文件 HTML，再渲染成帧。

![六格「用 Gemini 4 Neon 做成、以代码写成」的作品墙：@cfenghub 的 15 秒跟拍广告（Three.js + GLSL + WebAudio，标题为「想象即现实」）；@IshanJX 的 15 秒 60 fps 展示片（单文件 HTML + WebGL）；@ai_for_success 的 Pixel 11 Pro Fold 组装（CAD + Blender，一次生成）；同一作者把一张照片做成 60 fps 雨景（Three.js + Depth Anything V2）；@simonw 的机甲踏过纽约（Three.js + OpenStreetMap）；@noel_ai_lab 的三模型说明片（动态图形，一次生成）](../../assets/images/gemini-4-neon-agent-team/15-body-2125571638015950848.jpg)

这让动态设计成了非常适合交给团队的工作，因为写成代码的影片可以像代码一样被核查：时长、切点落在节拍上、音频没有削波。

> 创作者实际输入的内容：

- **@IshanJX（Extra Effort）：** 「用一个纯代码文件（HTML/CSS/JS + WebGL/Canvas）做一段 15 秒、60FPS 的动态图形展示片。零外部库或素材。全力发挥：3D 镜头转场、动态字体、程序化着色器、物理粒子，以及跟拍的音效。」
- **@atomtanstudio：** 「只用代码，做一段向世界介绍 Gemini 4 Neon 的动态图形视频……全力发挥。不要外部素材。」
- **@cfenghub** 让 Neon 先写自己的提示词，再写影片：一个单页的 Three.js + GLSL 广告，15 秒，明亮的高调发布风格，Gemini 渐变。零人工修改。
- **@Jonathascosta89** 在 XHIGH 上只给了它一个项目文件夹，以及「给我的项目做一段介绍视频」。没有别的。

> **AshutoshShrivastava（[@ai_for_success](https://x.com/ai_for_success)）· 2026 年 11 月 20 日 01:23**
>
> Gemini 4 Neon 太猛了
>
> 我只给了它一张静态图，让它用 Three.js 做成动画。没有别的指示。
>
> 它自己从 Hugging Face 下载了 Depth Anything V2 Large，在我的 Mac 上本地运行生成深度图，把图切成图层和蒙版，把这一张图做成了可交互的 60 fps 场景：实时的雨、可以溅起水花的水坑、可以拨动的窗帘、闪烁的霓虹，还合成了雨声。
>
> 我把整个过程写在了展示网站上，想看的话下面有链接。
>
> [查看原帖](https://x.com/ai_for_success/status/2123467103110078747)（原帖附视频）

那场雨景就是值得照搬的模式。没有人告诉 Neon 去拉取一个深度模型。

它判定这张图需要深度，拿到了 Depth Anything V2 Large，在本地运行，并建好了图层。给一个团队一个目标和一个核查者，它会自己去造工具。

> **のえる｜AI動画クリエイター（[@noel_ai_lab](https://x.com/noel_ai_lab)）· 2026 年 11 月 19 日 21:05**
>
> 把「用动态图形给三个模型做说明视频」整件活儿丢给 Gemini 4 Neon 的结果。
> 一发就能做成这样。能做成是能做成……可怎么说呢，这种视频总觉得缺一点「品位」哈哈
> 不指定颜色的话，大体就会变成这种调子哈哈
> Gemini 文笔不错，但视频上的创意总觉得还是差点意思。其他视频也再验证一下吧。
>
> [查看原帖](https://x.com/noel_ai_lab/status/2123402376627499168)（原帖附视频）

Noel 的抱怨说得对，而这是简报的问题。你不给它任何指定时，Neon 会默认用它自己的渐变。把品牌色板和节拍时间写进简报，「品位」就会回来。

> 这条流水线：

![图「一个其实是代码流水线的动态设计工作室」：简报（时长、节拍、品牌色板）交给 Gemini 4 Neon 写成 film.html（Canvas / Three.js + WebAudio），用 Playwright 出帧、ffmpeg 合成 mp4，再用 gemini-api 生成语音和音乐，最后由核查者检查 20.0 秒正负 0.2 秒、节拍切点和是否削波；驳回时只改未通过的场次，而不是整部影片。下方引用 @atomtanstudio 的提示词：只用代码做动态图形视频，全力发挥，不要外部素材](../../assets/images/gemini-4-neon-agent-team/16-body-2125572113708797952.png)

作为一次 swarm，它看起来是这样。先把简报存成 `film/brief.md`：

<!-- prettier-ignore -->
```text
/swarm Make a 20-second launch film for this repo from film/brief.md.
Workers:
(1) @film writes film/film.html: one file, Canvas + Three.js, no external assets,
    exposes window.seek(t) so frames can be rendered deterministically.
(2) @copy writes film/script.md: 4 lines of voiceover, max 9 words each, timed to the beats in the brief.
(3) @sound runs: gemini-api tts -f film/script.md --voice-prompt "calm, warm narrator" --out film/vo.wav
    and gemini-api music "minimal pulse, 120 bpm, 20 seconds" --out film/
(4) @render uses Playwright to call seek(t) at 60 fps, then ffmpeg to mux frames + vo + music into film/out.mp4.
Verifier on a different model: duration 20.0s ±0.2s, every cut lands on a beat in the brief,
brand colors only from brief.md, audio peak below -1 dBFS. Reject with the scene number, not "make it better".
```

```caption
影片 swarm：
@film 写成带 window.seek(t) 的单文件，@copy 写不超过 9 个词的 4 句旁白，
@sound 用 gemini-api 生成语音和音乐，@render 用 Playwright 和 ffmpeg 导出 mp4；
换模型的核查者按时长、节拍、品牌色和音频峰值验收，驳回时指定场次。
```

## 提示词包

上面用过的每条提示词，再加上我放在片段文件里的那些。占位符用尖括号。

- 1 · Orchestrator 开场

在任何新仓库里的第一条消息。先拿到一张图，再去碰任何东西。

<!-- prettier-ignore -->
```text
Read AGENTS.md and the repo. Don't edit anything yet.
Give me: (1) a 10-line map of the codebase, (2) the 3 riskiest files and why, with paths and line numbers,
(3) which commands prove the project works. Then propose how you would split <goal> into 2-4 worker tracks
with owned paths, forbidden paths and a done condition for each.
```

```caption
开场提示词：先读 AGENTS.md 和仓库、先不改文件，
给出 10 行代码地图、3 个风险最高的文件及路径行号、能证明项目能跑的命令，
并建议如何把目标拆成 2 到 4 条带所有权的工人轨道。
```

- 2 · 只读审计 swarm

<!-- prettier-ignore -->
```text
/swarm Audit <N> areas of <repo> with separate read-only workers:
(1) <files> for <problem>, (2) <files> for <problem>, (3) <files> for <problem>.
Every finding needs a repo-relative path and 1-based line number.
Have a verifier on a different model cross-check every path and line, then post one ranked summary.
```

```caption
通用只读审计 swarm 模板：为 N 个区域各派只读工人，
每条发现都要有仓库相对路径和从 1 起算的行号，
换模型的核查者核对后贴一份排序摘要。
```

- 3 · 带所有权的功能 swarm

<!-- prettier-ignore -->
```text
/swarm Build <feature>. One worker per track:
@api owns <paths>, @ui owns <paths>, @tests owns <paths>. Nobody edits <shared files> without asking @coordinator.
Done = <test command> and <typecheck command> pass.
Verifier on a different model reads every diff and reruns both commands before accepting.
```

```caption
带所有权的功能 swarm 模板：按轨道指定 @api、@ui、@tests 的路径，共享文件须征求 @coordinator，
完成条件是测试和类型检查通过，
换模型的核查者阅读每个 diff 并重跑命令。
```

- 4 · 核查者系统提示词

来自第 3 步的正文，缩短后可给任何运行框架用。

<!-- prettier-ignore -->
```text
You review, you never edit. Open every cited path. Re-run every command claimed to pass.
Reject any number without a command or file behind it. Reply "[accepted]" or "[rejected]" + numbered fixes
naming the file and line. Never write "looks good".
```

```caption
缩短版核查者提示词：只审查不修改，打开每条引用路径，重跑每条声称通过的命令，
没有依据的数字一律驳回，回复 [accepted] 或 [rejected] 加编号修复，且点明文件和行号，
不要写「looks good」。
```

- 5 · 工人简报

<!-- prettier-ignore -->
```text
You are @<name>. You own: <paths>. You must not touch: <paths>.
Task: <one sentence>. Done when: <command> passes and <observable result>.
When finished, post "@verifier [done]" with: files changed, commands run with last 10 lines of output,
anything you could not verify marked "not measured". If blocked for more than 2 attempts, tag @coordinator.
```

```caption
工人简报模板：写明所有权和禁区、一句话任务、完成条件；
完成后向 @verifier 汇报改动的文件、命令及最后 10 行输出，
未核实的标成 not measured，两次以上受阻则标记 @coordinator。
```

- 6 · 深入调试

针对一个棘手的 bug，而不是一次 swarm。这是 Theo 那次排查 VPS 的形状：Neon 把 6.3 秒工作区延迟里的 3.8 秒，追到了一块他按机械硬盘格式化、三个星期都没发觉的磁盘上。

<!-- prettier-ignore -->
```text
<symptom with exact numbers> happens on <machine>, not on <other machine>.
Measure before you theorize: time each stage, show me the table, then rank causes by measured share of the delay.
Check the boring layers too (disk format, mount options, DNS, CPU governor). No fix until the cause is measured.
```

```caption
深入调试提示词：写明精确症状和发生的机器，
先测量再推测，把各阶段耗时列成表并按占比排序原因，
连磁盘格式、挂载选项、DNS、CPU 调速器这些无聊层也要查，原因测清楚之前不要修。
```

- 7 · 带 Gemini 媒体的落地页

README 自己的例子，任何读过第 6 步里那段 `AGENTS.md` 的 Agent 都可以用。

<!-- prettier-ignore -->
```text
Build a landing page for this app. Use Gemini to create a mascot image and a welcome voiceover,
and launch a managed research agent to investigate competing products.
Incorporate the assets and findings into the page.
```

```caption
落地页提示词：用 Gemini 生成吉祥物图和欢迎旁白，拉起一个托管研究 Agent 调查竞品，
再把素材和发现写进页面。
```

- 8 · 根据简报做动态影片

<!-- prettier-ignore -->
```text
Write film/film.html: a <duration>s motion graphics film about <subject>, 1920x1080, 60 fps.
One file, Canvas + Three.js only, no external assets. Colors only from: <hex list>. Fonts: <font>.
Beats at: <0.0, 2.4, 4.8 ...> seconds; every cut lands on a beat.
Expose window.seek(t) that renders the exact frame at time t. Add a 2-line comment per scene with its time range.
```

```caption
动态影片提示词：按给定时长、主题、分辨率和帧率写一个只用 Canvas + Three.js、只用指定颜色和字体的单文件，
切点落在给定节拍上，
暴露 window.seek(t)，并为每场加两行时间范围注释。
```

- 9 · 把结果读一遍就够

<!-- prettier-ignore -->
```text
Summarize this run for someone who saw none of it: what changed (files + one line each), what was verified
and how, what was rejected and why, what is still unverified, and the one thing I should check by hand.
Max 15 lines. No adjectives.
```

```caption
只读一次的总结提示词：给没看过过程的人概括改了什么、如何核查、为何驳回、还有什么未核实，以及我应当亲手检查的一件事，
最多 15 行，不要形容词。
```

### 它真正要花多少钱

两种付费方式，表现非常不同。

- **订阅（Antigravity 应用、agy、T3 Code）：** Google AI Pro 是每月 19.99 美元。这个一口价套餐会吸收思考 token，所以在那里 xhigh 会显得像免费。其实不是：一次 swarm 会烧掉单个 Agent 4 到 5 倍的配额，而且可能在中途用尽。
- **Gemini 4 Neon（API）：** 每 100 万 token 输入 3.00 美元、输出 15.00 美元，缓存输入 0.15 美元（95% 折扣）。隐式缓存会在提示词达到 4,096 个 token 及以上时生效，所以把你的 `AGENTS.md` 和简报放在提示词顶部，并保持稳定。
- **Gemini 4 Hydrogen（API）：** 输入 1.50 美元，输出 7.50 美元，缓存 0.075 美元。这是你的工人。
- **Gemini 4 Carbon（API）：** 引入价到 11 月 30 日是 2 美元 / 10 美元，从 12 月 1 日起变为 4 美元 / 20 美元。如果你这个月在 Carbon 上做原型，下周要再核对一下账单。

![Gemini API 价目表：Gemini 4 Neon 全球输入每 100 万 token 3.00 美元、缓存读取 0.15 美元、缓存写入 3.75 美元，文本输出（回复和推理）15.00 美元；非全球地区略高。Gemini 4 Hydrogen 全球输入 1.50 美元、缓存读取 0.075 美元、缓存写入 1.875 美元，文本输出 7.50 美元；非全球地区同样略高](../../assets/images/gemini-4-neon-agent-team/17-body-2125573618981543936.jpg)

按 token 算的价格，会掩盖按每次回答算的价格。Neon 想得很多：在 SimpleBench 上，它平均每题输出 2,385 个 token，而 Opus 5.5 是 575 个。因此完整跑一轮，Neon 花了 7.99 美元，Opus 5.5 是 2.74 美元，尽管 Neon 的标价更低。

![散点图「按 token 便宜，并不等于按每次回答便宜」，横轴为一次 SimpleBench 的美元成本，纵轴为得分。Claude Fable 5.2 为 94.9%、5.15 美元；Gemini 4 Neon 为 94.4%、7.99 美元（平均每题输出 2,385 个 token）；Gemini 4 Carbon 为 92.6%、16.21 美元；Hydrogen 为 91.7%、4.71 美元；Argon 为 91.7%、1.23 美元；Claude Opus 5.5 为 88.4%、2.74 美元（每题输出 575 个 token）；GPT-6.2 Astra 为 77.3%、0.96 美元。虚线是人类基线 83.7%。数据来自 flaviocopes.com 的 Gemini 4 Neon 评测，2026 年 11 月 23 日](../../assets/images/gemini-4-neon-agent-team/18-body-2125573753107034112.png)

这在实践中意味着：把 Neon 开在 High 上，用在规划和审查这些 token 能买到判断力的地方，把量放到 Hydrogen 上，把 xhigh 留给你卡住的那个晚上。

谷歌自己的数字也指向这种拆分：在 High 上，Neon 每项任务的成本比 Carbon 低 32%。

## 你的第一个晚上

1. **15 分钟：** 安装 agy 或应用，登录，选择 Orchestrator · Neon High。
2. **10 分钟：** 在你的主仓库上跑提示词 1，读它给回的那张图。
3. **25 分钟：** 写 `AGENTS.md`，写上命令、所有权和「完成意味着什么」，再加上 `.agents/agents/verifier.md`。
4. **30 分钟：** 用三个轨道跑一次只读的 /swarm 审计。只读最终摘要，然后亲手抽查两项发现。
5. **15 分钟：** 安装 gemini-api，贴上那段 `AGENTS.md`，让你常用的 Agent 出一份关于竞争对手的 Deep Research 报告。
6. **10 分钟：** 从审计里挑一项发现，就它跑你的第一次写作 swarm，核查者换一个模型。

---

## 结论：

提示，现在就是编制人员

同一个模型上 12.8% 和 39.0% 的差别，在于运行框架。Theo 的 7 天和 10 个小时的差别，在于一支有目标的团队。Flavio 的摘要和一份自信的错误摘要之间的差别，在于一个核对了行号的核查者。

把 Neon 用好，曾经意味着写一条更好的提示词。这个星期，它意味着写一张更好的组织架构图：谁规划，谁动手打字，谁检查，以及「完成」意味着什么。

**让 Neon 做决定。让 Hydrogen 打字。让一个陌生人来检查。**
