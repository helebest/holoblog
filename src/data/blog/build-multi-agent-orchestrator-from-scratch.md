---
title: 从零构建多 Agent 编排器
pubDatetime: 2026-11-30T23:04:00+08:00
author: Erwin（@ErwinWu000）
sourceType: translation
translationOf: https://x.com/ErwinWu000/status/2127418399672463751
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 翻译转载 Erwin（@ErwinWu000）原文：作者从第一性原理拆解 T3 Code、Orca 这类多 Agent 编排工具，分清编排工具与 Agent 运行框架，并按能力注入、Agent 间通信、状态与容错、上下文交接四层，讲清 MCP 与 CLI + Skill、RPC 执行树与邮箱队列、事务性发件箱与 Task/Dispatch 等取舍。
ogImage: ../../assets/images/build-multi-agent-orchestrator-from-scratch/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How to Build a Multi-Agent Orchestrator from Scratch](https://x.com/ErwinWu000/status/2127418399672463751)，作者 Erwin（[@ErwinWu000](https://x.com/ErwinWu000)），发布于 2026 年 11 月 30 日 23:04（北京时间）。

---

![封面图：白底，标题「How to Build a Multi-Agent Orchestrator from Scratch」（从零构建多 Agent 编排器），其中 Orchestrator 一词带橙色下划线。下方是一张小示意图：顶部橙色方框「Orchestrator」，左下蓝色方框「Claude Code」，右下蓝色方框「Codex」；编排器与两者之间的箭头分别标着「Inject」（注入）和「Handoff」（交接），编排器与 Claude Code 之间标着「Message」（消息），Claude Code 与 Codex 之间是一条带信封图标的虚线，编排器下方标着「Persist」（持久化）。](../../assets/images/build-multi-agent-orchestrator-from-scratch/01-cover.jpg)

我最近一直在拆解 T3 Code 和 Orca 这类多 Agent 编排工具的架构。

作为用户，并排运行不同厂商的模型，体验很棒。可一旦把 Claude Code 和 Codex 放到同一张桌子上，难点几乎都与提示词无关，而是实实在在的系统工程问题。

于是我从一个简单的问题倒推：

如果让我从零构建一个多 Agent 编排工具，从底层到上层需要哪些模块，每一层真正的工程取舍又是什么？

样板代码就略过了。下面是围绕目标与取舍、从第一性原理出发的架构。

## 编排工具与 Agent 运行框架

在讨论架构之前，需要先区分两个经常被混为一谈的概念：Agent 运行框架（Agent Harness）与编排工具（Orchestration Tool）。

Claude Code 和 Codex 这样的官方工具是原生的 Agent 运行框架。它们围绕模型提供执行环境（工具链、提示词格式和 Agent 循环）。

要把模型的能力发挥到最好，它的原生运行框架通常是最稳妥的选择，因为模型正是针对那套循环和工具格式做的后训练。

不过，OpenCode 和 DeepSeek Harness 这类运行框架也可以接入多家模型厂商，让不同模型共享同一个工作区。这依然发生在单个运行框架内部，每个模型共用同一套工具。

T3 Code 和 Orca 这类工具位于更上一层，它们是编排工具。它们不试图取代底层的 Claude Code 或 Codex，而是把这些相互隔离、互不感知的运行框架包装起来，组成一支团队。在一个运行框架内运行多个模型相对简单，编排工具存在的意义，是解决跨运行框架的协作问题。

![对比图，标题「Agent Harness vs. Orchestration Tool」（Agent 运行框架与编排工具）。左侧「Single Harness」（单个运行框架）：多模型，共用一套工具。蓝色大框「Native Harness」（原生运行框架）里有「Model A」「Model B」和「Shared Tools & Loop」（共享的工具与循环）；底部注明「Easy: same tools, same context」（容易：同样的工具，同样的上下文）。右侧「Orchestration Tool」（编排工具）：跨运行框架的团队协作。顶部橙色方框「Orchestrator (T3 Code / Orca)」，标注「Context & Messaging」（上下文与消息），向下分别连到「Claude Code」（原生工具）和「Codex」（原生工具）两个相互独立的运行框架；底部注明「Hard: isolated contexts, no direct pipe」（困难：上下文相互隔离，没有直接的管道）。](../../assets/images/build-multi-agent-orchestrator-from-scratch/02-harness-vs-orchestration.jpg)

一旦把来自不同厂商的运行框架放到同一张桌子上，四个紧密关联的工程问题会依次出现：

- **能力注入：** 底层模型怎么知道自己运行在编排器里，并且可以召唤其他 Agent？
- **Agent 间通信：** 两个 Agent 之间没有直接的管道，消息和任务怎么流转？
- **状态与容错：** 发生不可预测的崩溃时，如何保持全局状态完整？
- **上下文交接：** 每个运行框架都拥有自己独立的会话，怎样切换模型才不会丢掉对话历史和提示词缓存？

## 第一步：让模型知道自己运行在编排器里

编排器的首要任务不是调度，而是让底层模型明白两件事：

- 你正运行在我的宿主环境里，
- 你有能力召唤其他 Agent。

目前主要有两种做法：MCP 和 CLI + Skill。

- **MCP（例如 T3 Code）：** 编排器启动一个 MCP 服务器，把 `delegate_task` 这类动作注册为标准工具，并把它们的 JSON schema 直接注入模型 API 原生的 `tools` 参数。
- **CLI + Skill（例如 Orca）：** 系统提示词把模型指向一份 Skill 手册。需要协作时，模型阅读手册，并在终端里运行编排器的 CLI 命令。

![对比图，标题「How Models Invoke the Orchestrator: MCP vs. CLI + Skill」（模型如何调用编排器：MCP 与 CLI + Skill）。左侧「MCP (T3 Code)」：LLM（已加载工具 schema，Tool Schemas loaded）与 MCP Server 之间有 call 1、call 2、call 3 三组调用和等待（wait），再往下是 Orchestrator（含 delegate_task 和 get_status）。底部优点「Strict schema & high reliability」（schema 严格、可靠性高），缺点「1 LLM round-trip per call」（每次调用一次 LLM 往返）。右侧「CLI + Skill (Orca)」：Skill Manual（Skill 手册）「1. Tells LLM how to call」（告诉 LLM 如何调用）给 LLM，LLM「2. Embeds CLI in Bash」（把 CLI 嵌入 Bash）形成一次「Single Bash Call」，内容为 git diff | jq | for -> orca dispatch，带环境变量「ENV: Agent ID」，一次发出「3 tasks at once」（同时 3 个任务）到 Orchestrator。底部优点「Pipeline fan-out & low context cost」（管道式扇出、上下文成本低），缺点「CLI strings can slip」（CLI 字符串可能出错）。](../../assets/images/build-multi-agent-orchestrator-from-scratch/03-mcp-vs-cli-skill.jpg)

两种做法各有明确的取舍：

- **可靠性与合规：MCP 胜出。** 参数类型和必填字段都走模型原生的工具调用协议，并有约束解码（constrained decoding）作保障，很少出错。用 CLI 时，模型需要手写 shell 字符串，记错参数、引号写错，以及跳过 Skill 手册凭记忆猜命令的情况都会发生。
- **复杂工作流组合：CLI 胜出。** 在一次 Bash 调用里，模型可以把编排命令直接接入 Unix 管道。它可以运行 `git diff`，用 `jq` 解析，再用 `for` 循环遍历输出，一次扇出三个子任务。MCP 做不到这一点，每次工具调用都是一次孤立的往返。
- **集成成本：CLI 零摩擦。** 只要 Agent 能运行终端（这是编码 Agent 的必备能力），就能立刻加入编排器。相比之下，部分 Agent 的 MCP 支持仍需额外插件或手动接线。
- **上下文开销：CLI + Skill 精简得多。** MCP 会预先把每个已注册工具的完整 JSON schema 加载进上下文，即使这一轮根本不涉及编排，也要付这笔 token 税。CLI + Skill 则按需加载。

| 维度           | MCP（例如 T3 Code） | CLI + Skill（例如 Orca） |
| :------------- | :------------------ | :----------------------- |
| **调用可靠性** | 高                  | 中                       |
| **工作流组合** | 弱                  | 强                       |
| **集成成本**   | 中                  | 很低                     |
| **上下文开销** | 较高                | 低                       |

## 核心问题：Agent 之间如何对话？

模型能调用编排器之后，真正的架构问题才开始：

当 Agent A 想让 Agent B 做一件事或回答一个问题时，这条消息究竟怎么送达？

Agent 之间从不直接对话，编排器始终是中间人。这个中间层怎么设计，会分化出两种差异很大的通信模型：RPC 执行树（RPC Execution Trees，绑定到协调者的请求/响应式委派）和持久邮箱队列（Persistent Mailbox Queues，采用 Actor 模型设计，Agent 长期存在且可寻址）。

### 1. T3 Code 风格：RPC 执行树

RPC 模型用起来就像异步函数调用。

协调者 Agent 调用一个委派工具，派生一个子 Worker，拿到一个线程句柄，然后继续处理其他工作，同时异步等待 Worker 完成并返回输出。

好处是简单。编排器几乎不需要管理中间的运行时状态。

一旦协作不再简单，裂缝就出现了。比如，一个后端 Worker 写代码写到一半，不知道规范里某个 API 字段是什么。纯 RPC 模型围绕请求/响应的返回值构建，子 Agent 只能停下来，把问题作为部分结果抛回给协调者。即使编排器支持之后复用同一个线程句柄恢复执行，每一次来回仍然得经过协调者，走一次全新的往返。

![示意图，标题「RPC Execution Tree (T3 Code Style)」（RPC 执行树，T3 Code 风格）。顶部橙色方框「Coordinator」，注明「Forced to relay everything」（被迫转发一切）。左下半透明方框「Worker A (Run #1)」带问号，注明「Exits & dies」（退出并终止）；步骤 1「Blocked on “?” -> returns & dies」（卡在问题上，返回后终止）指向协调者。步骤 2「Spawns NEW Worker A with info」（带着信息派生新的 Worker A）指向「Worker A (Run #2)」（New instance，新实例）。它与「Worker B」之间是一条画了叉的虚线，标注「No direct link」（没有直接连接）。底部文字：「Every question forces a new RPC call -> Main thread context bloats」（每个问题都会强制发起一次新的 RPC 调用，主线程上下文膨胀）。](../../assets/images/build-multi-agent-orchestrator-from-scratch/04-rpc-execution-tree.jpg)

这就带来两个眼前的瓶颈：

- 协调者变成了消息中继，要管理零碎的恢复周期或重新委派，导致主线程的上下文不断膨胀。
- Worker 之间无法对话。如果 Worker A 需要从 Worker B 那里获取一个字段名，这个问题必须经由协调者传递。整个团队的上限被卡在这个单一瓶颈上。

### 2. Orca 风格：持久邮箱队列

邮箱模型借鉴了 Actor 模型：每个活跃的 Agent 都是真实、持久存在的实体，有自己的收件箱地址。

还是以刚才被卡住的 Worker 为例。它不用拆掉重来，而是向对应的队友发一条消息，然后原地挂起。编排工具拦截这条消息，检查接收方的状态。如果接收方正在运行工具，消息就在队列里等待，直到那一轮结束。回复到达后，编排工具会在被挂起的 Worker 停下的地方把它唤醒。

这就摆脱了临时的、调用即销毁的执行方式。你获得了真正的双向异步消息，以及 Worker 之间无需打扰协调者的直接点对点通信。代价是工程上的负担：编排工具现在要负责路由、排队、挂起和唤醒的生命周期管理。

![示意图，标题「Persistent Mailbox Queue (Orca Style)」（持久邮箱队列，Orca 风格）。顶部虚线灰色方框「Coordinator (unbothered)」（协调者，未被打扰）。中间橙色方框「Orchestrator」，里面是「Mailbox Queue」（邮箱队列），下方标着「Routes · Queues · Suspends · Wakes」（路由、排队、挂起、唤醒）。左侧「Worker A (Persistent)」（持久 Worker A），注明「Suspends in place -> Wakes & continues」（原地挂起，然后唤醒并继续）；右侧「Worker B (Persistent)」，注明「Reads queue when idle」（空闲时读取队列）。四个步骤：「1. Send ‘?’ & suspend」（发送问题并挂起）、「2. Queue & deliver when idle」（排队，空闲时投递）、「3. Send reply」（发送回复）、「4. Wake A in place」（原地唤醒 A）。底部文字：「No restart needed — Orchestrator handles routing, queuing & wake-up」（无需重启，由编排器处理路由、排队和唤醒）。](../../assets/images/build-multi-agent-orchestrator-from-scratch/05-mailbox-queue.jpg)

有意思的是，第三方编排器也好，前沿的原生运行框架也罢，在多轮协作中都在向邮箱模式靠拢。主要区别在于邮箱放在哪里：

- **本地 JSON 文件：** Claude Code 的 Agent Teams 给每个队友配了一个本地 JSON 收件箱文件。
- **内存队列：** Codex Multi-Agent V2 在进程内存中维护队列。
- **外部数据库：** Orca 把邮箱持久化到 SQLite，以支持持久性和依赖触发。

## 状态持久化与容错

在接口和消息传递之下，是状态管理和崩溃恢复。

抛开那些流行词，基本情况很简单：这些工具都把运行时状态持久化到外部数据库，或配有锁的 JSON 文件里。区别在于每种模式保护的是失败生命周期中的哪个阶段：一边是执行前的可靠分发，另一边是执行后的过期写入隔离。

分发之前，T3 Code 关注的是可靠投递。它被构建成一个多客户端同步的控制平面，所以跨客户端的状态一致性是第一位的。编排器既要更新数据库状态，又要启动本地或远程的 Agent 进程。如果应用恰好在数据库里把任务标记为运行中、而进程还没真正启动时崩溃，重启后就会出现僵尸任务。

T3 Code 用事务性发件箱（Transactional Outbox）模式解决这个问题。状态更新和待分发的命令在同一个数据库事务内提交，由后台循环扫描并执行，即使断线或崩溃，也能让每个已连接的客户端严格保持同步。

![对比图，标题「State Fault Tolerance: Outbox vs. Task / Dispatch」（状态容错：发件箱与 Task / Dispatch）。左侧「T3 Code: Transactional Outbox」（事务性发件箱），说明「Prevents zombie tasks on crash」（防止崩溃时出现僵尸任务）：黄色虚线框「Single DB Transaction」（单个数据库事务）里有「Task = running」和「Outbox: spawn cmd」（发件箱：启动命令），经「Background Loop」（后台循环）进入「Spawn Agent Process」（启动 Agent 进程），标注「Crash-safe & synced」（崩溃安全且保持同步）。右侧「Orca: Task vs. Dispatch」，说明「Blocks stale workers from overwriting」（阻止过期的 Worker 覆盖结果）：「Task #1 (Active: Dispatch #2)」（任务 1，当前有效：Dispatch 2）。「Worker A (Dispatch #1)」的回报被打叉，标注「Stale -> Dropped」（过期，丢弃）；「Worker B (Dispatch #2)」的回报标注「Accepted」（已接受）。](../../assets/images/build-multi-agent-orchestrator-from-scratch/06-fault-tolerance.jpg)

分发之后，Orca 关注的是并行的多终端 worktree 调度，用来隔离过期的 Worker。假设一个任务交给了 Worker A，Worker A 卡死了，协调者让它超时，并把任务重新分配给 Worker B。几分钟后，Worker A 从假死中醒来，覆盖了 Worker B 刚产出的结果。

为堵上这个漏洞，Orca 把逻辑上的任务（Task）与每一次具体的分发尝试（Dispatch）拆开。每次重新分配都会生成一个新的 Dispatch ID。当过期的 Worker 带着失效的 ID 回报时，编排器直接将其丢弃。

这两种模式并不是非此即彼的替代方案，生产级的编排器往往两者都需要。发件箱的重试本身就可能产生重复分发，所以用 Dispatch ID 做围栏（fencing）是顺理成章的第二道防线。

## 切换模型时的上下文交接

最后一个值得研究的设计，是 T3 Code 的上下文交接（Context Handoff）。

如果你每天使用编排工具，就知道这种工作流：

在同一个线程里，第 1 到 3 轮你用 Codex 构建实现 👉 第 4 到 5 轮切换到 Claude Code 设计重构 👉 第 6 轮再切回 Codex 应用修改。

第 6 轮最朴素的做法，是开一个全新的 Codex 会话，把第 1 到 5 轮从头重放一遍。这会在两方面造成损失：

- Codex 在第 1 到 3 轮积累的提示词缓存完全失效，你得重新支付全额 token 费用。
- 更糟的是，Codex 在第 1 到 3 轮通过工具调用查看过的所有文件内容都没了，它得把整个代码库重新读一遍。

![分层示意图，标题「Dual-Layer Context Handoff (T3 Code)」（双层上下文交接，T3 Code）。第 1 层「AppThread (Full User Ledger)」（完整的用户账本）：T1、T2、T3（Codex）→ T4、T5（Claude Code，黄色虚线框）→ T6，旁边气泡「Switch back to Codex」（切回 Codex）。从 T4-T5 向下「Extract T4-T5」（提取 T4-T5）。第 2 层「Orchestrator (T3 Code)」：「Codex synced to T3 → Auto-pastes ONLY T4-T5」（Codex 已同步到 T3，只自动粘贴 T4-T5）。向下「Paste delta」（粘贴增量）。第 3 层「ProviderThread (Native Sessions)」（原生会话）：左边「Codex Native Session (Reused)」（Codex 原生会话，复用）里是「T1-T3」（Cache Reused!，缓存被复用）加「T4-T5 (Pasted)」（已粘贴），再到「Run T6」（运行 T6）；右边「Claude Native Session」里是「T4-T5」，注明「Synced up to: T5」（已同步到 T5）。底部文字：「Orchestrator pastes only the delta → T1-T3 cache & tool memory stay intact」（编排器只粘贴增量，T1-T3 的缓存和工具记忆保持完好）。](../../assets/images/build-multi-agent-orchestrator-from-scratch/07-context-handoff.jpg)

T3 Code 通过把一次对话拆成两层来解决这个问题：

- **AppThread**（面向用户的账本）记录从第 1 轮到第 6 轮的完整对话。
- **ProviderThread**（引擎映射表）记录每个底层运行框架（Codex、Claude Code 等）的原生会话 ID，以及一个游标，标明已同步进该会话的最后一轮位置。

当你在第 6 轮切回 Codex 时，编排工具查表，发现 Codex 的原生会话已经同步到第 3 轮，从而判断出只缺第 4 和第 5 轮。于是它复用原来的 Codex 原生会话，只把缺的这两轮作为增量追加进去。如果你在第 7 轮切回 Claude Code，过程也完全一样。

注：要留意提示词缓存的 TTL（通常是几分钟到一小时，取决于厂商）。

## 整合起来

把这四层叠起来，你就得到了多 Agent 编排工具的完整骨架：

- **能力注入：** MCP 强在严格的工具合规，CLI + Skill 强在管道灵活性和低上下文开销。
- **通信：** RPC 执行树胜在简单，持久邮箱队列胜在真正的异步点对点协作。
- **状态与容错：** 用事务性发件箱扛住崩溃，用 Task/Dispatch 分离把过期的 Worker 挡在门外。
- **上下文交接：** 双层线程追踪加增量同步，保留每个运行框架的缓存和工具记忆。

下一篇文章里，我们会探讨编排工具的其他方面：

- 如何在更底层驱动运行框架？
- 多个 Agent 同时工作时，如何避免冲突？
- 如何管理不同 Agent 的工作权限？

读完下一篇之后，你就具备了从零构建一个简单编排器所需的一切。如果不想错过第二部分，请继续关注。
