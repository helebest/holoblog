---
title: 从零构建多 Agent 编排器（第二部分）
pubDatetime: 2026-12-02T22:25:00+08:00
author: Erwin（@ErwinWu000）
sourceType: translation
translationOf: https://x.com/erwinwu000/status/2128133510900883789
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 翻译转载 Erwin（@ErwinWu000）原文：接第一部分，讨论编排器如何用无头 CLI、原生 SDK 和 ACP 驱动底层运行框架，以及多 Agent 并发下的文件隔离、逻辑冲突防范、确定性与自主性的工作流取舍，还有项目级外层沙箱。
ogImage: ../../assets/images/build-multi-agent-orchestrator-from-scratch-part-2/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How to Build a Multi-Agent Orchestrator from Scratch (Part 2)](https://x.com/erwinwu000/status/2128133510900883789)，作者 Erwin（[@ErwinWu000](https://x.com/ErwinWu000)），发布于 2026 年 12 月 2 日 22:25（北京时间）。

---

![封面图：白底，标题「Multi-Agent Orchestrator From Demo to Production (Part 2)」（多 Agent 编排器：从演示到生产，第二部分）。下方是一张示意图：虚线框「Outer Sandbox」（外层沙箱）里，顶部橙色条是「Orchestrator」，其上有 Drive、Isolate、Control、Sandbox 四个小标签；左下是「Claude Code」，右下是「Codex」，左侧有黄色「Proxy」（代理）标签。](../../assets/images/build-multi-agent-orchestrator-from-scratch-part-2/01-cover.jpg)

在[第一部分](/posts/build-multi-agent-orchestrator-from-scratch/)里，我拆解了多 Agent 编排工具的基础模块。你可以点进去重温。

这些基础模块一旦跑通，你手里有的**仍然只是一个演示玩具**。一旦把来自不同厂商的编码 Agent 放进同一个仓库并行工作，你就会撞上难得多的生产工程问题。

> **编排器究竟如何驱动不同的原生运行框架？在多 Agent 并发下，又该如何隔离文件、控制工作流？**

本文走完从零构建编排层的后半程，涵盖决定它**能否在真实生产中活下来**的那些部分。

---

## MCP？ACP？如何驱动运行框架？

先澄清一个可能让你困惑的点。第一部分讲的是，编排器如何让模型调用编排器自己的能力。这里要讲的是相反的方向：编排器如何控制 Claude Code 这类底层的原生运行框架。

![对比图，标题「MCP vs. ACP: Opposite Protocol Directions」（MCP 与 ACP：相反的协议方向）。左侧橙色「Orchestrator (T3 Code / Orca / Paseo)」里上下两个框：「MCP Server」和「ACP Client」。右侧蓝色「Native Harness (Claude Code / Codex / OpenCode)」里上下两个框：「Model Calls Tools」（模型调用工具）和「Controlled Agent」（被控制的 Agent）。中间向上的箭头标着「MCP (Outward Tool Call)」（MCP，向外的工具调用），注释「Part 1: Expose capabilities to model」（第一部分：向模型暴露能力），内容为 delegate_task / read status。中间向下的箭头标着「ACP (Downward Control)」（ACP，向下的控制），注释「Part 2: Drive & control underlying harness」（第二部分：驱动并控制底层运行框架），内容为 Start / Steer / Approve / Stream。](../../assets/images/build-multi-agent-orchestrator-from-scratch-part-2/02-mcp-vs-acp.jpg)

对应到协议上，MCP 是向外的工具协议：编排工具**作为服务器**，对外暴露协作能力供模型调用。

ACP 则是向下的控制协议：编排工具**作为客户端**，驱动并中断底层运行框架，同时接管它的会话流和权限回调。下图清楚展示了这种方向上的差异。

说到编排器如何驱动运行框架，工程实践已经走过三个阶段。

**第一阶段：无头 CLI（Headless CLI）**

最早可落地的做法是调用各厂商的**无头 CLI** 来获取结构化输出。编排器发出一条命令，底层 Agent 通过 stdout 把推理过程、工具调用和最终回复流式返回。

这种模式接起来很简单，但本质上仍是一条围绕离散命令和轮次搭建的**单向管道**。凡是需要动态注入输入或阻塞式权限审批的场景，都很容易把这条管道卡住。早期把编码 Agent 接到 Telegram 或 Slack 里的桥接工具，靠的就是这种模式，用过的人都知道体验有多糟。

![三阶段示意图，标题「How Orchestrators Drive Harnesses: 3 Stages」（编排器如何驱动运行框架：三个阶段）。第一阶段「1. Headless CLI」：Orchestrator 连到 CLI，标注 stream-json，并有打叉的「Hard to steer」（难以中途干预）；要点为 Simple setup（接入简单）、One-way turn pipe（单向的轮次管道）、Stalls on approvals（审批时会卡住）。第二阶段「2. Native SDKs」：Orchestrator 分别连到 SDK A、SDK B、SDK C；要点为 True bidirectional（真正双向）、Mid-run steering（运行中可干预）、High adapter cost（适配成本高）。第三阶段「3. ACP + Hybrid」，右上标着「Pragmatic Today」（当前的务实做法）：Orchestrator 经「Private Protocol」（私有协议）连到 Claude Code / Codex，经「ACP Standard」（ACP 标准）连到「Long-Tail / OSS Harnesses」（长尾或开源运行框架）；要点为 Full flagship features（一线功能覆盖完整）、One adapter for the rest（其余共用一个适配器）。](../../assets/images/build-multi-agent-orchestrator-from-scratch-part-2/03-drive-harnesses-stages.jpg)

**第二阶段：原生 SDK**

接下来，厂商开始提供**原生 SDK 和本地服务器协议**。双向交互终于能顺畅运行，中途干预和动态参数也成为可能。不过，编排工具很快碰到了另一堵墙：每家的 SDK 完全不同，要支持五六个主流 Agent，就得编写并维护五六套独立的适配层。

**第三阶段：ACP**

最新的做法是 **ACP（Agent Client Protocol，Agent 客户端协议）**，眼下正在社区里受到关注。你可以把它理解成编码 Agent 领域的 LSP，把各厂商 SDK 的能力封装在一套统一接口后面。ACP 更有意思的地方在于，它不仅处理消息和回复，还把文件 I/O、终端执行和权限审批请求等周边能力一并纳入同一套标准协议。

> 说实在的，ACP 在各 Agent 上的落地还远谈不上完整。正因为如此，成熟的编排工具收敛到一种务实的拆分：把 Claude Code 和 Codex 这类**一线运行框架**继续留在各自的私有原生协议上，以保证功能覆盖完整；**其他运行框架**则走 ACP，以减少适配层的维护量。

---

## 关键问题：管理多 Agent 并发

一旦有多个 Agent 同时运行，下一个问题马上就来了：它们都在改同一个仓库，怎样才能避免互相踩踏？

按隔离范围从窄到宽排列，有三层技术方案。

![对比图，标题「Multi-Agent Concurrency: 3 Isolation Tiers」（多 Agent 并发：三层隔离）。第一层「1. File / Dir Lock」（文件或目录锁）：共享仓库里「auth/」被锁，Agent A 在其中，Agent B 被挡住（Blocked）。Isolates：仅隔离同一文件或目录的写入。Cost：并行性低，Git 状态共享。第二层「2. Git Worktree」，标着「Most Common」（最常见）：Worktree A 与 Worktree B 之下是「Shared Runtime: Port 8088 / Cache / Keys」（共享运行时：8088 端口、缓存、密钥），带冲突标记。Isolates：源文件和 Git 分支。Cost：运行时端口和缓存仍会冲突。第三层「3. Worktree + Docker」：容器 A、容器 B 各含 Worktree、Port、Env。Isolates：代码、端口、进程和环境变量。Cost：内存占用高，启动开销大。](../../assets/images/build-multi-agent-orchestrator-from-scratch-part-2/04-isolation-tiers.jpg)

- **目录锁和文件锁**是计算机科学里最基本的想法。编排器维护一份账本，一旦有 Agent 认领 `auth/`，就立刻将其锁定，保证同一个文件或文件夹上不存在并发。这种方案实现起来很简单，却会破坏并行性（尤其是 Agent 的运行时间远长于普通程序），而且在共享模块上，Git 暂存区和构建产物依然可能发生冲突。
- **Git worktree** 是目前最常见的隔离层。仓库被拆成多份独立的工作副本，每个 Agent 在各自的 worktree 里自由编辑，之后再合并回 main，解决冲突并整合为同一套代码。不过，worktree **只隔离磁盘上的源文件，对共享的运行时资源无能为力**。两个 Agent 仍然可能抢占 8088 端口、覆盖全局缓存，或共用同一份本地 API 凭证。
- **Docker 容器中的 worktree** 把隔离又推进了一步，将每份工作副本放进各自的容器。到这一步，源文件、端口和环境变量才算真正隔离开，代价是内存开销明显增大。

---

## 隔离是好选择吗？

这些工具用久了，你会意识到一件让人谦卑的事：即便每个 Agent 都被锁在自己的容器里，**逻辑冲突仍然会发生**。

后端 Agent 在自己的分支上重构了某个响应字段，前端 Agent 却在另一分支上按旧字段写调用。两条分支各自看来都干干净净，一合并，构建立刻炸掉。

想发明某种巧妙机制去抓住每一起逻辑冲突，往往**费力不讨好**。更聪明的做法，是直接借用有经验的人类工程团队如何在大型仓库里避免几十名开发者互相碰撞。人类团队多年前就解决了这件事，编排工具只需把这些规范写进自己的调度逻辑。

![示意图，标题「Preventing Logical Conflicts」（防止逻辑冲突），副标题「Borrow proven human team norms」（借用已被验证的人类团队规范）。从左到右三步：「1. Shared Contract」（共享合约）是一份只读的「API Types / Schema」（API 类型或 schema）；「2. Ownership Boundaries」（所有权边界），标着 CODEOWNERS，分为「Backend Worker api/*」和「Frontend Worker ui/*」；「3. Merge Queue」（合并队列）里 Branch A 与 Branch B 经「Rebase -> CI」进入打勾的 Main。](../../assets/images/build-multi-agent-orchestrator-from-scratch-part-2/05-logical-conflicts.jpg)

- **先约定合约（CONTRACT FIRST）。** 在分派并行任务之前，先加一步，把共享的接口定义或类型文件锁定下来。下游 Worker 针对同一份合约并行构建，而这些接口文件保持只读。**单这一条规则，就能消掉大约 80% 的集成冲突。**
- **目录所有权边界。** 就像大型团队里的 _CODEOWNERS_ 一样，为每个 Worker 定义明确的可写路径白名单。如果某个 Worker 试图改动 `package.json` 这类共享文件，就拦截这次编辑，转交给协调者统一处理。（译注：原文此句缺少主语，按上下文补为编排器或该规则本身。）
- **合并队列（Merge Queue）。** Worker 从不直接合并进 main。每条完成的分支进入合并队列，由编排器逐条 rebase 到最新的 main 上并跑 CI。如果后面的分支发生冲突，编排器把冲突上下文直接送回该 Worker，做有针对性的修复。

---

## 自动化理念：确定性与自主性的取舍

生产并发一旦稳住，软件就能正常工作了，但你会碰到系统设计里那个核心张力：**工作流该有多硬，又该给 AI 留多少自由？**

这是一个典型的自动化两难。把每一步都锁死，遇到意外错误或需求变化时，Agent 就无法适应。把完全的控制权交给模型，它又会跳过规范、忘掉审查，或让两个 Agent 陷入无尽的无效循环。

将主流工具按从确定性到自主性的光谱排列，会呈现出三个阵营。

**1. 确定性图编排（节点、边和 DAG）**

这个方向的先驱是 LangGraph 这类工具，并延伸到 Microsoft Conductor 等通过声明式配置定义 DAG（有向无环图）的产品。开发者把状态 schema、执行节点和转移条件硬编码进一张显式的图。执行可预测，易于审计和回放，路由也不额外消耗 token。

它擅长定义清楚的业务状态机，但编码是高度探索性的工作，你事先永远枚举不完所有分支。把一个探索性过程硬编码下来，维护成本很快就会超过它省下的开销。

![对比图，标题「Workflow Trade-Off: Determinism vs. Autonomy」（工作流取舍：确定性与自主性）。从左到右三个框。1. Deterministic Graph（确定性图）：节点与边组成的 DAG，说明「Nodes + Edges + DAG」「Predictable & zero-token routing, rigid on exploration」（可预测、路由不耗 token，面对探索时很死板）。2. Hybrid（混合），顶部标「Sweet Spot for Coding」（编码的甜区）：Plan、Code、Test、Review 依次相连，注明 Orca / T3 Code，「Hard outer gates, free inner execution」（外层硬门禁，内层自由执行）。3. Soft Guidance（软引导）：Prompt + Skill，Agent Teams / Paseo，「Highest ceiling, shaky floor」（天花板最高，地板不稳）。底部双向箭头从「Deterministic (High Control)」（确定性，高控制）到「Autonomous (High Freedom)」（自主，高自由）。规则：「Code owns gates & budget. Model owns execution.」（代码负责门禁和预算，模型负责执行。）](../../assets/images/build-multi-agent-orchestrator-from-scratch-part-2/06-determinism-vs-autonomy.jpg)

**2. 混合编排（确定的外框，加上自主的内循环）**

这是目前编码编排器的甜区，_Orca_ 的 DAG 调度和 _T3 Code_ 的工作流都在朝这个方向走。外层用确定性状态机**锁定主要阶段和硬门禁**（计划 → 实现 → 跑测试 → 独立审查 → 合并），而每个节点交给原生运行框架，**由 AI 决定在该阶段里具体怎么把活干完**。你既留住了硬的工程护栏，又没有剥夺模型解决棘手问题的能力。

**3. 高自主性的软引导（提示词与 Skill）**

不再硬编码状态图，而是通过系统提示词和预置的 Skill，教协调者如何拆分工作、何时向队友咨询，很像 Claude Code 的 _Agent Teams_ 或 _Paseo_ 里的协作 Skill。

这种做法在模糊、开放式的任务上天花板最高，改几行提示词就能重塑工作流。代价是地板更不稳，很大程度上取决于模型遵循指令有多可靠。

> 这三个阵营没有放之四海而皆准的答案，但指导原则很明确：**把依赖关系、质量门禁和成本上限交给确定性代码，把执行的自由留给模型。**

---

## 编排层的沙箱

Codex 和 Claude Code 这类一线运行框架已经自带操作系统级沙箱，为什么不直接复用它们，而非要在编排器里再做一层沙箱？

把多个运行框架放进一个真实项目，你会很快发现，光靠原生沙箱守不住这道防线。

- 第一，各运行框架的沙箱**成熟度差异极大**。前沿厂商的 CLI 也许边界很严，可一旦你的组合里出现一个沙箱很弱、甚至没有沙箱的轻量开源 CLI，安全门禁就会在最薄弱的一环被打破。
- 第二，原生沙箱**只保护宿主机**，并不能阻止多个 Agent 互相干扰。单 Agent 沙箱是为了防止某个 Agent 毁掉宿主机上的关键文件，但在跨运行框架的并发下，它们无法感知共享缓存或本地系统资源。
- 第三，团队里不同的 Agent **不该共享同一套权限**。写代码的构建者需要读写权限，做代码审查的审查者只需要只读权限。对所有 Worker 一视同仁，会留下过大的暴露面。

正因为是在跨运行框架做编排，才需要**在项目层级划定一道统一的外层沙箱边界**，把不同厂商和角色都包进一个可控的外壳里。

![示意图，标题「Outer Orchestration Sandbox vs. Native Sandboxes」（编排层外沙箱与原生沙箱）。大框「Outer Orchestration Sandbox (Project Boundary)」（外层编排沙箱，项目边界）里，顶部是「Unified Approval UI」（统一审批界面），标注「Intercepted Permissions (ACP)」（拦截到的权限，ACP）。其下两个槽位：「Builder Slot (Read-Write)」（构建者槽位，读写）里是 Claude Code Sandbox 和 Worktree A (RW)；「Reviewer Slot (Read-Only)」（审查者槽位，只读）里是「Open CLI (Weak / No Sandbox)」（开源 CLI，沙箱弱或没有）和带锁的 Worktree B (RO)。左侧「External APIs」（外部 API）经「Credential Proxy」（凭证代理）进入，注明「API Keys / Git Tokens Never injected into workers」（API 密钥和 Git token 从不注入 Worker 环境）。](../../assets/images/build-multi-agent-orchestrator-from-scratch-part-2/07-outer-sandbox.jpg)

实践中，这层外层沙箱有三项核心职责，而且直接与前面的文件隔离层衔接。

- **把凭证留在外面。** API 密钥、Git token 和云端密钥保存在外层沙箱或代理层中，而不是以明文传入 Worker 环境。当 Worker 经由代理发起外部请求时，再按策略注入凭证。许多个人助手机器人如今也采用这一模式。
- **按角色强制权限，并隔离工具与文件。** 这直接与「容器 + worktree」的挂载方式挂钩。编排器拉起一个容器槽位时，会根据 Worker 的角色决定挂载哪些目录、赋予怎样的 I/O 权限，以及暴露哪些工具。在操作系统和容器层强制划定边界，比在提示词里恳求模型别改代码可靠一百倍。😆
- **拦截并统一审批流。** 外层沙箱会拦截从各个底层运行框架冒泡上来的权限请求（例如前面提到的 ACP 权限回调），并将它们统一路由到编排器自己的集中审批界面。

---

## 结语

至此，第一和第二部分把多 Agent 编排工具的全部核心部件都摊到了台面上。第一部分关注的是让编排器的内部机制运转起来，本文则处理 Agent 一旦碰到真实代码库就无法回避的生产工程问题。

如果你打算自己做一层轻量的多 Agent 编排，没有必要第一天就把每个模块都做得过重。把 **ACP 运行框架驱动、worktree 隔离和混合工作流门禁**跑顺，已经覆盖了日常工程的绝大部分工作；外层沙箱和统一审批流，可以等团队规模或自动化深度上去之后再叠加上去。

> 今天，你已经可以愉快地把实现代码交给 AI，但是
> ⚠️**架构上的取舍，仍然得由人来想**

我写这篇文章，**并不是**要下达一份死板的蓝图。我是在带你走完每一层真实的工程取舍，好让你选出适合自己产品目标的设计。
