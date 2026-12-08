---
title: Google 工程师如何构建生产级 AI Agent 循环
pubDatetime: 2026-12-08T01:59:00+08:00
author: Google Cloud Tech（@GoogleCloudTech）
sourceType: translation
translationOf: https://x.com/GoogleCloudTech/status/2129999268446400616
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 翻译转载 Google Cloud Tech（@GoogleCloudTech）原文：把模型当作黑箱，围绕一个 while 循环搭建四层工程，即上下文管理、确定性护栏与测试驱动开发、语义与多模态审查、对 harness 本身的评估打分，让 Agent 循环值得在生产环境中信任。
ogImage: ../../assets/images/how-google-engineers-build-production-ai-agent-loops/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How Google engineers build production AI agent loops](https://x.com/GoogleCloudTech/status/2129999268446400616)，作者 Google Cloud Tech（[@GoogleCloudTech](https://x.com/GoogleCloudTech)），发布于 2026 年 12 月 8 日 01:59（北京时间）。

---

![封面图：深色背景，左上角是 Google Cloud 标志，下方是橙红渐变的大字标题「How Google engineers build production AI agent loops」（Google 工程师如何构建生产级 AI Agent 循环）。](../../assets/images/how-google-engineers-build-production-ai-agent-loops/01-cover.jpg)

<!-- prettier-ignore-start -->

一个够用的模型配上出色的 harness，总能胜过一流的模型配上糟糕的 harness。

AI 已经从自动补全单行代码，发展到像一名自主的软件工程师那样工作。这一变化背后的转变，就是循环工程（loop engineering）。

回想两三年前。你在聊天窗口里输入提示词，把代码复制出来，粘贴进编辑器。遇到报错，就把堆栈跟踪复制下来，再粘贴回聊天窗口。如此反复，直到代码跑通。换句话说，你自己在充当这个循环。你就是那个人肉中间件：在模型和终端之间来回搬运状态，运行工具，检查输出，并决定何时停下。

大语言模型（LLM）本身是一个无状态的预测引擎：输入提示词，输出 token，状态随即重置。从提示词工程转向循环工程，就是要替代你这个负责复制粘贴的中间人。

在这份指南里，我们会逐一讲解四个层次，它们叠加起来，就构成一个你可以信任的生产级 Agent 系统。

作者：Logan Hennessy（Google Cloud 高级开发者关系工程师）与 [@smithakolan](https://x.com/smithakolan)（Google Cloud 高级开发者关系工程师）

<video src="/videos/how-google-engineers-build-production-ai-agent-loops/02-agent-loop-talk.mp4" poster="/videos/how-google-engineers-build-production-ai-agent-loops/02-agent-loop-talk-poster.jpg" preload="none" controls playsinline aria-label="视频（约 27 分钟）：多位 Google Cloud 工程师出镜，配合幻灯片讲解 Agent 循环的几个层次，画面中出现「Persistent memory」「Deterministic checks」「Review」等幻灯片标题。" style="width: 100%; height: auto"></video>

## 什么是 Agent 循环？

Agent 循环位于 agent harness 内部。harness 是一层软件，处在底层的原始模型（如 Gemini 或 Gemma）和顶层的成品应用之间。harness 把模型当作一个固定不变的黑箱，围绕它搭建系统，让它变得可靠。

打开 harness 往里看，位于核心的引擎很简单：拿一个像 Gemini 这样的模型，配上工具（比如命令行、文件系统访问，或 Model Context Protocol（MCP）服务器），再套上一个 while 循环。

单独一个原始的 while 循环很脆弱。要把它变成一个可以在生产环境中信任的系统，你得围绕它工程化出四个层次，每一层各自解决引擎的一种失效模式：

- <strong>第 1 层（Learn）：</strong>解决无状态与上下文腐化（context rot）
- <strong>第 2 层（Guard）：</strong>解决作者偏见，以及构建全绿却是假阳性的问题
- <strong>第 3 层（Review）：</strong>解决隐蔽的技术债和视觉/UI 缺陷
- <strong>第 4 层（Score）：</strong>解决迭代 harness 时出现的静默回归

## 第 1 层：管理上下文窗口

![示意图：标签「LAYER 1 · LEARN」，标题「Managing the Context Window」（管理上下文窗口），副标题「Solves for: Statelessness & Context Rot」（解决：无状态与上下文腐化）。左侧三张卡片：Concise Context Maps（简明的上下文地图，AGENTS.md repo map）、Persistent Memory（持久记忆，Markdown plans & task lists on disk）、Modular Agent Skills（模块化 Agent skills，On-demand Cloud Run & IAM skills）。三者汇入中间的 Assembled Context Window（组装好的上下文窗口），再流向右侧的 Agent Loop（Gemini + Tools，CLI、Files、MCP）。](../../assets/images/how-google-engineers-build-production-ai-agent-loops/03-layer-1-context-window.jpg)

原始循环的第一种失效模式，是无状态与上下文腐化。

Agent 循环的每一轮，都从组装上下文窗口开始。给模型的上下文太少，它就会去猜无效的 CLI 参数，或用上过时的 SDK。把一本上千页的手册倒进提示词，又会撑爆上下文窗口，模型也会跟丢手头的任务。

第 1 层在 Agent 行动之前管理上下文窗口，具体分三个部分：

1. <strong>简明的上下文地图：</strong>与其给一本很快就过时的庞大手册，不如给循环一张轻量的地图，比如一个 `AGENTS.md` 文件，告诉 Agent 仓库是怎么组织的，下一步该去哪里找。
2. <strong>持久记忆：</strong>模型本身在两次运行之间会忘掉一切。对于长任务，循环会用磁盘上的 markdown 计划和任务清单，记录哪些已经完成、哪些失败了、接下来要做什么。
3. <strong>模块化的 Agent skills 与插件：</strong>你的 Agent 不需要每一轮都带着 Cloud Run 或 IAM 的说明。你可以把专门的工作流打包成存放在磁盘上的 Agent skills。为了让这些 skills 管理起来毫不费力，我们把它们打包进了 [Google Cloud Developer Plugin](https://cloud.google.com/blog/topics/developers-practitioners/introducing-the-google-cloud-developer-plugin-for-ai-coding-agents)。这个插件可以直接安装到编码 Agent（如 Claude Code、Antigravity 或 Codex）里，作为一个单独的包，为你的 Agent 提供官方的 Google Cloud CLI 护栏、认证模式，以及对 Developer Knowledge MCP 服务器的实时访问。harness 只在循环真正需要时，才动态拉入这些 skills 和文档。

这就是 Agent 在不撑爆上下文窗口的前提下，即时学会新领域专业知识的方式。

## 第 2 层：确定性护栏与测试驱动开发

![示意图：标签「LAYER 2 · GUARD」，标题「Deterministic Guardrails & TDD」（确定性护栏与 TDD），副标题「Solves for: Author Bias & False-Positive Green Builds」（解决：作者偏见与假阳性的全绿构建）。左侧 Agent Loop（Generates Code，生成代码）进入虚线绿框 Sandboxed Execution Environment（沙箱化的执行环境），框内依次是 Static Analysis（Linters、Type-Checkers、SAST / SCA）和 Automated Test Suite（SDD & TDD、Regression Tests）。测试通过（PASS）后进入 Ready for Review（可以评审）；失败（FAIL）则 Feed Error Back Into Loop（把错误回流到循环），并 Update Skills + Lock Regression Test（更新 skills，固化回归测试）。](../../assets/images/how-google-engineers-build-production-ai-agent-loops/04-layer-2-guardrails.jpg)

第 1 层给了你的循环一张地图、一份记忆和一套 skills。现在，Agent 写完代码，运行构建工具，看到零语法错误，于是停止循环。任务完成了，对吗？还不算。

没有语法错误地跑完，并不等于代码做了你想要的事。放任不管的话，原始循环会有作者偏见（author bias）：如果生成代码的模型同时也决定什么算「足够好」，它在第一次构建变绿时就会宣布胜利。

第 2 层用快速、确定性的护栏把循环包起来：

- <strong>沙箱化的执行环境</strong>，让失控的命令碰不到生产环境。
- <strong>静态分析工具</strong>（linter、类型检查器、SAST、SCA 和结构性测试），用来强制落实你的架构。
- <strong>自动化测试套件</strong>，用来验证代码确实能工作。

所有这些护栏，通过规格驱动开发与测试驱动开发（SDD 和 TDD）汇聚到一起。当循环针对真实的测试套件运行时，一个失败的测试并不会终结这次运行。它会把错误直接送回循环，让 Agent 自己修复自己的错误。当 Agent 撞上盲区时，你不会只是去调提示词，而是会更新它的 skills，并加上一个回归测试，把这个问题锁死，让同样的错误不再发生。

## 第 3 层：语义与多模态审查

![示意图：标签「LAYER 3 · REVIEW」，标题「Semantic & Multimodal Critique」（语义与多模态评审），副标题「Solves for: Tech Debt & UI Bugs Unit Tests Miss」（解决：单元测试漏掉的技术债与 UI 缺陷）。左侧 Green Build & Diff（Passed Layer 2 Tests，已通过第 2 层测试）进入虚线框 Decoupled Critique（解耦的评审），框内是 Independent Reviewer Agent（Fresh Gemini context · Standards audit，全新的 Gemini 上下文，按规范审查）和 Multimodal UI Inspection（Headless browser · Screenshots & video，无头浏览器，截图与视频）。两者汇入 Review Gate（Semantic & Visual Check，语义与视觉检查），通过（APPROVED）后交给 Human Sign-Off（人工签字放行）；发现问题（ISSUES FLAGGED）则 Feed Diagnostics Back Into Agent Loop（把诊断信息回流到 Agent 循环）。](../../assets/images/how-google-engineers-build-production-ai-agent-loops/05-layer-3-review.jpg)

现在，你的代码能编译，遵守模块边界，也通过了第 2 层中的每一个单元测试。可以合并了吗？还不行。

代码可以通过 100% 的单元测试，却仍然是错的。也许它引入了任何 linter 都发现不了的隐蔽技术债。也许这是一次前端改动：DOM 元素都在，所以测试通过了，但实际的按钮被渲染在了屏幕之外 50 像素处。

确定性测试只能抓住你想到要写断言（assert）的东西。第 3 层通过把生成与评审解耦，加入语义与多模态审查。具体做法如下：

- <strong>独立的评审 Agent：</strong>不再让编码 Agent 给自己批作业，harness 会另起一个独立的评审 Agent，对照你的工程规范审查这份 diff。比如，你可以在一个全新的、没有偏见的上下文窗口里提示 Gemini。
- <strong>多模态 UI 检查：</strong>由于 Gemini 原生支持多模态，循环可以在无头浏览器里把应用跑起来，截取 UI 的屏幕截图或视频，并在人类工程师最终签字放行之前，检查这个功能实际看起来和运行起来是什么样。

如果评审发现了问题，这些诊断信息会直接回流到循环中，再来一轮。

## 第 4 层：评估并给 harness 本身打分

![示意图：标签「LAYER 4 · SCORE」，标题「Evaluate & Score the Harness」（评估并给 harness 打分），副标题「Solves for: Blind Iteration & Silent Regressions」（解决：盲目迭代与静默回归）。左侧 Harness Change（harness 改动）列出 Edit AGENTS.md、Add MCP Tool、Upgrade Model，进入 Agent Harness（Layers 1–3 Runtime，第 1 到 3 层的运行时），再流向虚线框 Diagnostic Test Bench（诊断试验台），框内是 Macro E2E Benchmarks（Terminal-Bench · DeepSWE · Real repos）和 Fast Behavioral Evals（pytest trace checks · Tool call sequence）。两者汇入右侧的 Harness Scorecard（harness 计分卡）：E2E Solve Rate 为 Up，Trace Checks 为 Pass，下方是 Verified Gain（已验证的提升）。底部一行：Systematic iteration: Measure every change before shipping so wins never hide silent regressions.（系统化迭代：每次改动在上线前先度量，让收益不会掩盖静默回归。）](../../assets/images/how-google-engineers-build-production-ai-agent-loops/06-layer-4-score.jpg)

有了第 1、2、3 层，你就拥有了一台能执行单个任务的完整运行时引擎。第 4 层则像车库里的诊断试验台。

假设你改了 `AGENTS.md` 文件，加了一个新的 MCP 工具，或者升级了模型。你测了某个具体任务，发现有明显改善。可你怎么知道，你的 Agent 没有在另外十个任务上悄悄退步？

第 4 层在两个层面上评估并给 harness 打分：

1. <strong>宏观的端到端基准：</strong>像 Terminal-Bench 或 DeepSWE 这样的套件，会把数十个真实的容器化仓库交给 Agent，并统计它端到端解决了多少任务。
2. <strong>快速的行为评估：</strong>宏观基准分数并不能告诉你为什么会出现退步。因此，你还需要对会话轨迹（session trace，即 Agent 实际发出的工具调用序列）运行 `pytest` 风格的快速检查：面对含糊的提示词，它有没有先提出澄清问题？在结束之前，它有没有真正调用测试运行器？

没有第 4 层，迭代 harness 全靠猜。有了它，你就能系统地给每一次改动打分，并证明你的循环正在变得更好。

## 完整的引擎：构建你自己的 Agent 循环

一个够用的模型配上出色的 harness，总能胜过一流的模型配上糟糕的 harness。

当你把这几件事结合起来：Agent 如何通过上下文和 skills 学习，你如何用确定性测试为它们设防，如何审查它们的工作，以及如何随时间推移给 harness 打分，你就不再追逐那条完美的单个提示词，而是开始做循环工程了。

**你的团队现在已经在生产中使用 Agent 了吗？这四层里，哪一层在生产环境中最难做对？欢迎在回复里留言。**

<!-- prettier-ignore-end -->
