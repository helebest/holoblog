---
title: Agent harness 图解指南：Pi、OpenCode、Hermes 与 OpenClaw
pubDatetime: 2026-12-01T00:33:00+08:00
author: Maarten Grootendorst
sourceType: translation
translationOf: https://newsletter.maartengrootendorst.com/p/a-visual-guide-to-agent-harnesses
tags:
  - AI 智能体
  - 译文
description: 翻译转载 Maarten Grootendorst 原文：把同一个 LLM 放进 Pi、OpenCode、Hermes 和 OpenClaw，会得到四个截然不同的 agent。文章从教学用的 TinyAgent 出发，用 30 多张图示逐个拆解这四个开源 agent harness 的压缩、工具、转向、服务器、子 Agent、记忆、skills 与心跳，最后并排比较它们的系统提示词、压缩与记忆机制。
ogImage: ../../assets/images/a-visual-guide-to-agent-harnesses/01-cover.png
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[A Visual Guide to Agent Harnesses](https://newsletter.maartengrootendorst.com/p/a-visual-guide-to-agent-harnesses)，作者 Maarten Grootendorst，发布于 2026 年 12 月 1 日 00:33（北京时间）。

---

<!-- prettier-ignore-start -->

并不是所有 agent harness 都生而平等。像 [Pi](https://github.com/earendil-works/pi)、[OpenCode](https://github.com/anomalyco/opencode)、[Hermes](https://github.com/nousresearch/hermes-agent) 和 [OpenClaw](https://github.com/openclaw/openclaw) 这样的 harness，各有各的理念，给你的能力也不同。选择其中一个而不是另一个，会对你的应用产生重大影响，而且该选哪个并不是一件简单的事。

事实上，如果我们把完全相同的 LLM 放进它们每一个里面，就会得到四个完全不同的 agent：

![示意图：同一个 LLM 放进四个不同的开源 agent harness。左上 pi（minimal，极简）：Terminal 直连 LLM，只有 read、write、edit、bash 四个工具。右上 OpenCode（client-server，客户端-服务器）：Terminal、Desktop、Web 经 Server 接入 LLM，共 12 个工具。左下 Hermes（self-improving，自我改进）：Terminal 和 Chat channels（经 Gateway）接入 LLM，另有 Skills，共 51 个工具。右下 OpenClaw（always on，常驻）：30 多个 chat channels 经 Gateway 接入 LLM，共 67 个工具。](../../assets/images/a-visual-guide-to-agent-harnesses/02-same-llm-four-harnesses.png)

Pi 是其中最极简的 agent，OpenCode 通过共享服务器来服务不同的客户端，Hermes 会把 skills 循环写回自己的记忆，而 OpenClaw 则拥有 30 多个聊天渠道。这些还只是部分差异……

我深入研究了源码，并用 30 多张<strong>自制图示</strong>，从底层探索这些 harness 是如何运作的。为此，我们先从一个教学用 harness 说起：它叫 `TinyAgent`，是我和合著者为[《An Illustrated Guide to AI Agents》](https://github.com/HandsOnLLM/An-Illustrated-Guide-To-AI-Agents)一书创建的。

由于这些框架更新很快，我想只聚焦某一个特定的快照会更有帮助。这样一年后更新这份指南也会更容易 ;)

![示意图：固定下来的快照，按语言、代码库规模、第 1 轮 token 数和定位，比较 TinyAgent、pi、OpenCode、Hermes 和 OpenClaw。](../../assets/images/a-visual-guide-to-agent-harnesses/03-pinned-snapshots.png)

下面是这些快照，方便你自己查看：

- [TinyAgent `v0.1.1`](https://github.com/HandsOnLLM/An-Illustrated-Guide-To-AI-Agents/tree/2fbd07e593)
- [pi `v1.2.0`](https://github.com/earendil-works/pi/tree/381a2d8eb62b9f7e4c710cf66aa516f8a92cb9bd)
- [OpenCode `v2.0.29`](https://github.com/anomalyco/opencode/tree/34d8ded0c58dd66808c1d60e081e8c66da12a896)
- [Hermes `0e427d7`](https://github.com/NousResearch/hermes-agent/tree/0e427d788d253630d38a3a51cd76849e73cd6925)
- [OpenClaw `v2026.10.3`](https://github.com/openclaw/openclaw/tree/a05ccb5b279d513b3248955fb79265d2dbd55c70)

## 什么是 agent harness？

要探索 agent harness，我们从头开始吧！

LLM 本身不过是一台「文本输入、文本输出」的机器：读入 token，生成 token。为了让它不止于此，我们会为 LLM（通常是推理模型）加上<strong>记忆（Memory）</strong>和<strong>工具（Tools）</strong>等额外能力，使它能够与环境交互。

![示意图：Agent 的概念结构，连接用户（User）与环境（Environment）。](../../assets/images/a-visual-guide-to-agent-harnesses/04-agent-anatomy.png)

LLM 负责推理，而这些增强能力把它连接到 token 之外的世界。这样我们就得到了拼图的两块：

- <strong>模型权重（Model Weights）：</strong>LLM 本身
- <strong>Agent harness：</strong>增强 LLM 并将其 token 转化为行动的部分

这条边界很有意思，也清楚地说明了 LLM 与 harness 之间的区别：

![示意图：把 agent harness 定义为围绕任意可插拔推理 LLM 的软件。](../../assets/images/a-visual-guide-to-agent-harnesses/05-harness-definition.png)

模型本身是无状态的（也就是说，它不会改变，也不会记得过去发生的事）。<strong>agent harness</strong> 则是模型周围的一切，负责构造提示词、执行工具、存储会话、实施护栏等。

两者合在一起，就构成了我们所说的 <strong>agent</strong>！

这些 agent 之间可能差异很大。如果选用小型 LLM，我们可以预料它的表现会不如前沿模型。但 harness 对输出的影响可以说同样重要，甚至可能更大。

有些 harness 很小巧，有些使用了大量工具，有些护栏较少，有些连接器更多，等等。一旦深入 harness 内部，我们就能看到各框架之间的诸多差异，尤其是在规模上：

![示意图：核心 harness 代码行数与完整仓库代码行数的按面积对比。](../../assets/images/a-visual-guide-to-agent-harnesses/06-codebase-size.png)

最左边是 TinyAgent，一个教学框架，主要用来展示自己动手构建一个 harness 意味着什么。它之所以小巧，是因为得放进书里 ;)

生产级框架要大不少，因为要处理护栏、跨多个会话的状态、更复杂的记忆系统等等。Pi 和 OpenCode 的代码库规模适中，而 OpenClaw 尤其庞大。注意，我在这里把核心应用和框架可能带的插件/扩展区分开来。我不确定把后者算进去是否公平，但它能让你知道插件能给一个框架增加多少代码。

虽然它们都是编码 agent，但与另外两个框架相比，Hermes 和 OpenClaw 更侧重「个人助理」这一用例。这并不容易实现，也让它们的代码库更大了一些：

![示意图：四个项目中 Coding harness 层与 Personal Assistant 层的对比。](../../assets/images/a-visual-guide-to-agent-harnesses/07-coding-vs-assistant.png)

因此，四个 harness 都共享一个能读取、编辑和执行代码的「<em>Coding</em>」核心。Hermes 和 OpenClaw 则在此基础上多了一层「<em>Personal Assistant</em>」，提供聊天连接器（如 Slack）、个人记忆、定时唤醒等功能。

它们代码库复杂度的递增，让我可以一步一步从小（TinyAgent）一路搭建到复杂（OpenClaw）。

那么……让我们从这个小巧的基线出发，逐个探索这些框架，看看把 LLM 变成 agent 的 <strong>agent harness</strong> 都包含哪些基本组件。

## TinyAgent

在[书](https://github.com/HandsOnLLM/An-Illustrated-Guide-To-AI-Agents)里（所有代码当然都是开源的），我们用 Python 从零创建了一个 `TinyAgent`。`TinyAgent` 是把本地 Gemma 4 模型变成 agent 的 harness。与另外四个框架相比，它不是为生产准备的，纯粹用于教学。它只有大约 600 行代码，用来展示循环的核心长什么样。我们涵盖了推理、记忆、工具、规划、子 Agent 等内容！

![示意图：认识 TinyAgent，六个与章节对应的 Python 模块，组成一个 600 行的基线 agent。](../../assets/images/a-visual-guide-to-agent-harnesses/08-tinyagent.png)

<em>认识 TinyAgent：六个与章节对应的 Python 模块，组成一个 600 行的基线 agent</em>

它包含几个小模块，将 `TinyAgent` 与不同章节对应起来，例如 `LLM()`、`Memory()`、`Tools()` 等。它们组合在一起，构成了我们能想到的最极简 agent：没有服务器，没有聊天连接器，也没有任何花哨的功能 ;)

在这个小小的代码库中，使用的核心循环叫作 Reason and Act，即 [ReAct](https://arxiv.org/abs/2210.03629)。虽然它听起来像是项「老」技术（2022 年的！），但本指南讨论的每个框架至今仍在沿用这个循环。ReAct 不是让模型一次性给出答案，而是让它不断经历推理、行动、观察的循环。

![示意图：ReAct 循环，在推理轨迹（reasoning traces）、工具 Action、环境（Environment）和 Observation 之间往复。](../../assets/images/a-visual-guide-to-agent-harnesses/09-react-cycle.png)

在每次循环中，模型先推理下一步该做什么，然后执行该动作，最后观察这一动作带来的结果。这个过程不断重复，直到模型认为已经收集到足够的信息来回答问题。现代推理 LLM 正是针对这种模式训练的，会使用特定的 token 来标示何时推理、何时调用工具以及何时停止。

让我们把这些步骤映射到 TinyAgent 的核心循环上来看一看。每一步，它会：

- <strong>Reason（推理）：</strong>模型思考下一步的最佳行动。
- <strong>Call a tool（调用工具）：</strong>模型输出一个工具调用，由 harness 执行。
- <strong>Observe（观察）：</strong>将工具调用的输出加入记忆。

![示意图：把 ReAct 映射为 TinyAgent 的五阶段运行循环，并给出每个阶段的具体产物。](../../assets/images/a-visual-guide-to-agent-harnesses/10-react-in-tinyagent.png)

`TinyAgent` 中的这个核心循环，其实不到[二十行 Python](https://github.com/HandsOnLLM/An-Illustrated-Guide-To-AI-Agents/blob/2fbd07e593/src/illustrated_agents/agent.py#L46-L80)就能写完：

```python
def _step(self) -> str | None:
    response = self.llm.generate(
        self.memory.get_messages(), tools=self.tools.schemas
    )
    self.memory.add(
        "assistant", response.content, tool_call=response.tool_call
    )
    if self.tools.is_done(response):
        return response.content

    result = self.tools.execute(response)
    role, observation = self.tools.observation(result)
    self.memory.add(role, observation)
    return None
```

这已经完全足够构建一个可运行的教学用 agent 了！

## Pi

[Pi](https://github.com/earendil-works/pi) 有一个很棒的理念：

> 「Pi 是一个极简、可扩展的 agent harness，你可以把它变成自己的。」

它是本次对比中的第一个生产级 harness，代码量略超 10 万行。它在终端中运行，没有服务器，默认只有四个工具（`read`、`write`、`edit` 和 `bash`）。

![示意图：认识 pi，一个极简的终端编码 harness，有四个默认工具、JSONL 会话树，以及运行中途转向（steering）。](../../assets/images/a-visual-guide-to-agent-harnesses/11-meet-pi.png)

与 `TinyAgent` 相比，它增加了更好的压缩、专用工具、可以在运行中途被引导，等等！

### 压缩（Compaction）

编码会话在处理大型代码库、做调研、自己写代码等过程中，迟早会触到上下文上限。Pi 没有直接丢掉旧的轮次，而是用一种叫作压缩（compaction）的技术。压缩时，对话历史的一部分会被裁剪，以腾出上下文窗口。在 Pi 里，当上下文窗口填满到 184k token 时，就会压缩对话历史。

压缩时，较早的轮次会交给 LLM 进行摘要总结；与此同时，最近的 20k token 会原封不动地保留，以便模型准确了解自己刚才在做什么。

![示意图：上下文压缩（compaction）把第 1 到 38 轮总结掉，原样保留最近的第 39、40 轮。](../../assets/images/a-visual-guide-to-agent-harnesses/12-compaction.png)

即便给 `TinyAgent` 加上压缩功能，它也不会保存对话，因此一旦关闭终端，整段对话就会丢失。相比之下，Pi 会把每一轮写入 <strong>JSONL</strong> 文件，并通过 `id` 和 `parent` 指针将它们串联起来：

![示意图：对比 TinyAgent 在内存（RAM）中的 Python messages 列表，和 pi 仅追加的 session.jsonl 行以及分支树。](../../assets/images/a-visual-guide-to-agent-harnesses/13-session-jsonl.png)

这套系统的一大优势在于，你可以轻松回退到对话中较早的某一轮，并创建一个新分支，就像使用 git 一样！

### 工具（Tools）

工具可以说是 agent 最重要的组成部分之一。它们通常针对 agent 编写、编辑和创建文件的能力。在 TinyAgent 里，我们给它的是写入整个文件的工具。然而，当你只想更新一行代码时，就得重写整个文件。相比之下，Pi 有一个 `edit` 工具，可以更新非常具体的某一行，这大大减少了模型需要写的内容。

![示意图：对比 TinyAgent 的 600 行整文件重写，和 pi 的 1 行精确编辑。](../../assets/images/a-visual-guide-to-agent-harnesses/14-edit-tool.png)

Pi harness 在处理日志信息上也做得更好。比如你运行一次 `pytest`，可能会拿回一个非常大的日志文件（例如 `pytest.log`）。用 Pi 的话，这些信息都会存在本地，只有最后 2,000 行加上文件路径会返回给模型。

由于测试失败通常能在轨迹末尾找到，模型仍然能看到错误，并在需要时通过 Agentic RAG 搜索 `pytest.log`。

![示意图：pi 把 15,000 行 pytest 输出全部保存到磁盘，只把最后 2,000 行放进提示词。](../../assets/images/a-visual-guide-to-agent-harnesses/15-log-truncation.png)

因此，模型可以使用的显式工具（例如 `edit`）和 harness 工具（例如截断日志），都是 agent harness 的重要组成部分。

### 转向（Steering）

最后，Pi 还有一项有意思的能力值得一探，那就是在它运行<strong>期间</strong>引导它！

这意味着，在模型运行时，你可以通过向模型发出查询来引导它，它会继续运行。做法是并行运行相互独立的工具，并在把输出交还给 LLM 之前，注入这条查询。模型会看到工具输出，并意识到用户可能有什么忘了补充的内容。

![示意图：pi 并行执行工具调用，中途注入 steer 消息，并在本轮结束后把 followUp 消息排入队列。](../../assets/images/a-visual-guide-to-agent-harnesses/16-steering.png)

我们本质上有两种消息：<strong>steer</strong> 消息会改变下一次 LLM 调用的方向，<strong>follow-up</strong> 消息则要等模型完全结束之后才会处理。

在 Pi 的引擎（[`agent-loop.ts#L294-L308`](https://github.com/earendil-works/pi/blob/381a2d8eb62b9f7e4c710cf66aa516f8a92cb9bd/packages/agent/src/agent-loop.ts#L294-L308)）中，这个区分只需要寥寥几行：

```typescript
while (hasMoreToolCalls || pendingMessages.length > 0) {
  // ... run turn and execute tools ...
  explicitContinuation = decision?.action === "continue";
  pendingMessages = (await config.getSteeringMessages?.()) || [];
  if (hasMoreToolCalls || pendingMessages.length > 0) {
    explicitContinuation = false;
  }
}
// Agent would stop here. Check for follow-up messages.
const followUp = (await config.getFollowUpMessages?.()) || [];
if (followUp.length > 0) {
  explicitContinuation = false;
  pendingMessages = followUp;
  continue;
}
```

`getSteeringMessages()` 在活跃的内层循环中运行，而 `getFollowUpMessages()` 则等到 agent 本来要停下时才运行。四个生产级 harness 都从这个基线上采用了压缩、精确编辑和截断。接下来，让我们看看 <strong>OpenCode</strong> 如何把这个循环从终端中解耦出来。

## OpenCode

<strong>[OpenCode](https://github.com/anomalyco/opencode)</strong> 的代码库大小与 Pi 大致相当，但它在 agent 前面加了一个 HTTP 服务器，让各种客户端（终端、桌面端等）共享同一个 SQLite 会话。

![示意图：认识 OpenCode，一个客户端-服务器架构的编码 harness，有共享的 HTTP 服务器、SQLite 数据库，以及 Plan/Build 规则。](../../assets/images/a-visual-guide-to-agent-harnesses/17-meet-opencode.png)

与 Pi 相比，OpenCode 引入了这个共享服务器、一个用来跟踪会话的 SQLite 数据库、带子 Agent 的特殊 Code Mode，等等！

### 服务器（Server）

如果我们关闭 Pi 的终端，循环就会停止，因为一切都在终端里执行。OpenCode 把它的所有轨迹写入数据库（例如 `opencode.db`），从而解耦了这一点。这意味着，即使你关闭终端，也可以用 Web 应用继续这个过程。

![示意图：OpenCode 在每个无状态步骤里，都从 SQLite 重新加载会话行并追加新事件，因此 CLI 关闭后 Web 端可以接着继续。](../../assets/images/a-visual-guide-to-agent-harnesses/18-opencode-server.png)

每一步，服务器都会从数据库读取会话历史，让模型运行一遍，并把新信息保存起来，供下一步查询。下一步可以在任何地方运行。

### Code Mode

当 agent 面对复杂用例时，可能需要按正确的顺序运行好几个工具。在较简单的 harness 里，这意味着 LLM 每一轮运行一个工具，等拿到该工具的输出后，再调用下一个。

OpenCode 的做法有点不同，它使用一种他们称为 <strong>Code Mode</strong> 的东西。本质上，这个模式允许 LLM 写一小段脚本，把这些调用串起来。它不必一步执行一个工具，而是一次把它们全部调用，等全部完成后才看到输出。

![示意图：对比标准的三轮 JSON 工具往返，和 OpenCode 一次调用的 Code Mode 脚本。](../../assets/images/a-visual-guide-to-agent-harnesses/19-code-mode.png)

这个 Code Mode 是一种名为 [CodeAct](https://arxiv.org/abs/2402.01030) 的方法论的很好的例子。CodeAct 是一种模式：模型编写可执行代码（例如 Python），来编排它的一系列工具调用。随着这些模型越来越强，我们可以放手让它们自己写脚本。这样，它们不仅能用它来编排多个工具调用，还能创建新的工具！

### 规划（Planning）

我在翻看代码库时注意到一件有意思的事：它是如何处理规划模式的。我原以为会看到某种专门的或复杂的规划架构。结果，他们用了一种相当简单却优雅的方式，在 Build Mode 和 Plan Mode 之间切换。

这个方法里，agent 循环保持不变，什么都没变。它仍然是我们之前见过的同一个类 ReAct 循环。不过，当你切换到 <strong>Plan Mode</strong> 时，harness 会屏蔽 `edit` 工具，除了 `plan.md` 之外的所有文件都不能编辑。这个限制会引导模型专注于规划。反正它也做不了别的事！

当你切换到 <strong>Build Mode</strong>，`edit` 工具又可以编辑你选定的文件了。

![示意图：OpenCode 在同一个 agent 循环上，只改一条权限规则，就在 Build 模式和 Plan 模式之间切换。](../../assets/images/a-visual-guide-to-agent-harnesses/20-plan-build.png)

这些简单的小技巧，很好地体现了我们正在走向的方向。随着 LLM 越来越强，就越不需要构建这些复杂的系统。

### 子 Agent（Subagents）

压缩是管理大型轨迹的好技术，这些轨迹会占用模型上下文窗口里太多的空间。不过，它并不完美。假设你想让 agent 去探索一个新的代码仓库，找到某个特定的函数。agent 可能光为了找到那个函数，就用掉几千个 token。虽然之后可以运行压缩来缩减它的对话历史，但这是一种相当低效的做法！

OpenCode 有一种更高效的压缩方式：使用子 Agent！

每当模型需要执行读取类任务（`read`、`grep`、`glob`）时，就会交给子 Agent 来完成。子 Agent 执行任务时会填满自己的上下文窗口，但最终只向主 agent 返回一份工作摘要：

![示意图：OpenCode 派生一个隔离的只读子 agent，它读了 25 个文件、吸收约 40k token，只返回约 200 token 的摘要。](../../assets/images/a-visual-guide-to-agent-harnesses/21-subagent.png)

这样一来，庞大的上下文窗口就被浓缩成了主 agent 可用的摘要，而子 Agent 执行的所有搜索过程基本都被丢弃了。

这是用简单技术防止更大问题的又一个好例子：启动一个子 Agent 来处理任务，再丢弃它的上下文窗口，避免噪声进入主 agent。

## Hermes

Hermes 的体量已经大得多，主要原因只有一个：它增加了一层 <strong>Personal Assistant</strong>（个人助理）层，使其能力不再局限于编码。因此，它集成了多种聊天应用（如 Slack 和 WhatsApp）、更多工具（超过 50 个）以及丰富多样的 skills（超过 50 个）。

![示意图：认识 Hermes Agent，其 Personal Assistant 层的新增部分包括网关、58 个自学习 skills、审批 LLM 和 7 种后端。](../../assets/images/a-visual-guide-to-agent-harnesses/22-meet-hermes.png)

与只做编码的 harness 相比，Hermes 增加了多聊天网关、自学习 skills、审批裁判（approval judge）和内部的并行 worker，以及若干可插拔的沙箱后端。

### 记忆（Memory）

以编码为主的 harness 和个人助理的记忆，必须有所不同。做编码的话，一个 `AGENTS.md` 通常就够了，能帮你走完大部分路。而要创建个人助理的 harness，就得超越这一点，往往还需要学习你的偏好。

Hermes 是一个很好的例子，说明如何用 markdown 文件来做个性化。它有 `USER.md` 和 `MEMORY.md`，agent 可以写入并更新它对你及你偏好的了解。

![示意图：对比 pi 和 OpenCode 中由人编辑的项目记忆，与 Hermes 中由 agent 自己编辑的个人记忆。](../../assets/images/a-visual-guide-to-agent-harnesses/23-memory-compare.png)

这些 markdown 文件包含不同类型、不断变化的信息：

- `MEMORY.md`：agent 发现的环境事实、项目结构、工具的怪癖和技术教训。
- `USER.md`：关于用户的事实，比如角色、沟通风格、工作习惯和偏好（例如总是使用 pytest）。

因此，技术环境与结构（`MEMORY.md`）和用户（`USER.md`）之间是分开的。这种模块化让模型可以轻松区分项目信息和用户偏好。

### Skills

Hermes 内置了 50 多个用于各种用途的 skills：

- <strong>效率：</strong>`obsidian`、`notion`、`google-workspace` 等。
- <strong>软件：</strong>`github-pr-workflow`、`test-driven-development`、`docker-management` 等。
- <strong>安全：</strong>`1password`、`oss-forensics` 等。
- <strong>外部 Agent：</strong>`claude-code`、`codex` 等。

这些 skills 都和 Hermes 打包在一起，让它不需要用户自己安装很多不同的 skills，就能轻松完成各种各样的任务。

遵循 skills 的常见做法，Hermes 只会加载它们的头部信息，以了解有哪些可用 skills。当 agent 需要读取完整内容时，可以通过 `skill_view("...")` 工具按需加载。

![示意图：Hermes 在第 1 轮只加载约 30 token 的 YAML skill 索引，只有在调用时才取回约 1,200 token 的完整说明。](../../assets/images/a-visual-guide-to-agent-harnesses/24-hermes-skills.png)

agent 开始工作时，只能看到带有 skill 名称和描述的那一小段 YAML 头部。

### Skill 学习（Skill Learning）

如前所示，与其他 harness 相比，Hermes 更侧重学习流程（以及用户）。虽然 `MEMORY.md` 和 `USER.md` 是其中一部分，但如果 agent 想学习某个具体的模式呢？把所有这些信息都塞进这些 markdown 文件，会让它们变得很嘈杂。

它的做法很简单：创建新的 skills！

它靠的是一个<strong>评审 agent（review agent）</strong>，在会话结束时触发，评估是否需要创建新的 skill，或更新已有的 skill：

![示意图：Hermes 立即返回最终答案，同时后台的 Review Agent 把 10 多次工具调用提炼成可复用的 SKILL.md。](../../assets/images/a-visual-guide-to-agent-harnesses/25-skill-learning.png)

评审 agent 会在一次会话调用了超过 10 次工具之后触发。触发后，评审 agent 会查看整条轨迹，思考是否应该把它压缩成一个模式。例如，模型本来用 3 次工具调用就够了，却用了 10 多次。把这个模式记录下来，会让以后的运行高效得多。

这是一种有意思的做法，似乎结合了 <em>[Voyager](https://arxiv.org/abs/2305.16291)</em>（不断增长的 skill 库）和 <em>[Reflexion](https://arxiv.org/abs/2303.11366)</em>（对自身行为进行反思）的思路。

### 子 Agent（Subagents）

与 OpenCode 类似，Hermes 也可以派生子 Agent 来分担部分工作。不同之处在于，Hermes 支持并行派生子 Agent，并将它们的输出合并成一组摘要，供主 agent 查看：

![示意图：Hermes 的 Parent Agent 把 auth.py、jwt.py 和 tests/ 委派给并行的 depth-1 worker，再合并成摘要（Summaries）。](../../assets/images/a-visual-guide-to-agent-harnesses/26-hermes-subagents.png)

每个子 Agent 负责处理拼图中的某一块（例如单个文件或一个文件夹），并返回结果摘要，随后由主 agent 统一查阅。

Hermes 是个人助理层的绝佳范例，但总还有空间容纳更多功能。让我们来看看最大的框架 <strong>OpenClaw</strong>。

## OpenClaw

<strong>OpenClaw</strong> 是最知名的 harness 之一，毫无疑问也是最大的框架。很大程度上是因为它有众多聊天渠道、工具和后端，基本上什么都能做。

![示意图：认识 OpenClaw，一个常驻的网关，有 30 多个聊天渠道、30 分钟心跳、memory flush 和夜间 dreaming。](../../assets/images/a-visual-guide-to-agent-harnesses/27-meet-openclaw.png)

这个 harness 基本上能做前面那些 harness 能做的一切，只是有几处差异和额外的能力。

### 多渠道网关（Multi-Channel Gateway）

Hermes 已经配备了将聊天应用路由至 LLM 的网关，而 OpenClaw 更进一步，通过多渠道网关将私聊与群聊隔离开来，在两者之间建立起隐私边界。

![示意图：OpenClaw 把所有个人私信路由到带 MEMORY.md 的同一个 Main Session，同时隔离团队群聊。](../../assets/images/a-visual-guide-to-agent-harnesses/28-multichannel-gateway.png)

它分为两种会话：<strong>Main Session</strong> 和 <strong>Group Session</strong>。Main Session 包含你所有的私人直接消息，而 Group Session 则是彼此独立的群聊会话，从而确保没有任何私人信息会泄露到群聊中。

### 心跳（Heartbeat）

OpenClaw 让一样东西出了名，那就是引入了<strong>心跳（heartbeat）</strong>。心跳本质上是一个每 30 分钟触发一次的机制，唤醒 agent，让它检查是否有新消息，以及是否应该开始新任务。

如果 agent 判断没有需要处理的事项，就会保持安静；如果发现诸如重要邮件之类的情况，则可通过聊天渠道通知用户。具体规则记录在 `HEARTBEAT.md` 中，以便它清楚每 30 分钟需要关注哪些内容。

![示意图：OpenClaw 的时钟时间线，对比定时的 Cron 任务，和每 30 分钟读取 HEARTBEAT.md 的静默 NO_REPLY 心跳以及一次提醒。](../../assets/images/a-visual-guide-to-agent-harnesses/29-heartbeat.png)

在这个例子中，有一个定时任务（cron-job）每天早上 08:00 启动，生成并发送新邮件摘要。在 8:30（第一次心跳）和 9:00（第二次心跳），agent 会检查是否需要采取行动；如果不需要，就什么都不做。到了 9:30，一封重要邮件到达，agent 随即通知用户。

### 记忆（Memory）

OpenClaw 的设计是常驻运行。然而，由于会话可能持续数天甚至数周，压缩最终会把轨迹中的重要信息删掉。

为此，OpenClaw 会在压缩之前运行一个叫作 <strong>memory flush</strong> 的步骤，说白了就是把记忆写入磁盘：

![示意图：OpenClaw 在运行压缩之前插入一轮静默的 memory flush，把每日 markdown 笔记写入磁盘。](../../assets/images/a-visual-guide-to-agent-harnesses/30-memory-flush.png)

为了在需要时便捷地检索这些信息，OpenClaw 采用了 Agentic RAG。这是一种混合式 RAG，同时结合了经典技术（BM25）和较新的技术（嵌入）：

![示意图：OpenClaw 查询时的混合搜索，把 0.7 权重的稠密向量分数与 0.3 权重的 BM25 关键词分数合并，再经过 30 天衰减和 MMR 处理。](../../assets/images/a-visual-guide-to-agent-harnesses/31-hybrid-search.png)

然后它应用 30 天的新近度衰减，降低较旧文件的相关性。接着用最大边际相关性（Maximal Marginal Relevance，MMR）对输出去重并重新排序。重新排序后的信息再送给 LLM，让它掌握重要信息的最新情况。

但这还不是全部！

经过数周的积累，每日日志仍可能夹杂许多噪声。为避免这一问题，OpenClaw 会运行第二轮处理，称为 <strong>Scheduled Dreaming</strong>（定时做梦）：

![示意图：OpenClaw 夜间的定时 dreaming，依次运行 Light、Deep、REM 三个阶段，把每日笔记提升到 MEMORY.md。](../../assets/images/a-visual-guide-to-agent-harnesses/32-dreaming.png)

每天夜里，agent 会经历三个「睡眠」阶段，即 <strong>light</strong>、<strong>deep</strong> 和 <strong>REM</strong>：它先如前文所述对每日日志进行评分（<strong>light</strong>），接着检索并提取重要事实（<strong>deep</strong>），最后将这些内容存入长期记忆 `MEMORY.md` 中（<strong>REM</strong>）。

我喜欢这个框架努力模仿我们人类的做法。反正用户在睡觉，何不趁这个机会把白天发生的事整合一下呢？

## 比较各个 harness

为了结束这份指南，我想把这些 harness 放在一起，看看它们有哪些不同，先从系统提示词说起。

在你敲下哪怕一个字之前，每个 harness 就已经往上下文窗口里填了一部分系统指令、工作区文件和工具 schema。

![示意图：五个项目第 1 轮起始上下文 token 的等比例对比，分为提示词/文件与工具 schema 两部分。](../../assets/images/a-visual-guide-to-agent-harnesses/33-turn1-context.png)

Hermes 和 OpenClaw 很有意思。它们花掉的 token 几乎一样多，但原因截然不同。Hermes 的重点在工具 schema（21 个默认工具），而 OpenClaw 默认只暴露 7 个核心工具，重点放在工作区文件（`SOUL.md`、`MEMORY.md`、规则）上。

然后，当会话逐渐逼近某个上下文窗口时，每个 harness 使用不同的压缩机制：

![示意图：TinyAgent、pi、OpenCode、Hermes 和 OpenClaw 在 200k 上下文窗口下的压缩阈值对比。](../../assets/images/a-visual-guide-to-agent-harnesses/34-compaction-thresholds.png)

与所有其他 harness 相比，Hermes 压缩得相对较早，而 OpenClaw 还会把大部分上下文保存到每日日志里，用于追踪。

最后，我们可以并排比较这五个 harness 如何管理会话存储、持久文件和跨会话回忆：

![示意图：对比 TinyAgent、pi、OpenCode、Hermes 和 OpenClaw 的会话存储（Session Store）、持久文件（Durable Files）和跨会话回忆（Cross-Session Recall）。](../../assets/images/a-visual-guide-to-agent-harnesses/35-memory-storage.png)

你可以看到，随着 harness 变得更复杂，记忆是如何演进的。比如，OpenCode 用数据库来跟踪会话，而 OpenClaw 保存每日文件，这很有意思。

这恰恰说明了不同的 harness 可以多么不同！

不过，要选一个并不那么简单。这很大程度上取决于你在找什么。下面是一些考虑因素的概览：

![示意图：五个开源 harness 的最适用场景与主要取舍汇总表。](../../assets/images/a-visual-guide-to-agent-harnesses/36-choose-harness.png)

## 完整结构

Jay 和我花了不少时间，确保对「agent 是什么」有一个统一的总体想法。所以，当你用上这个想法，并把它与我们在这里讨论的一切联系起来，就能围绕 harness 画出一份关于若干原则的漂亮总览：

![示意图：agent harness 的完整结构，把 Interfaces（第 10 章）、Multi-Agent（第 8 章）、Memory（第 4 章）、Tools（第 5 章）和 Planning（第 6 章）映射回书中的核心结构。](../../assets/images/a-visual-guide-to-agent-harnesses/37-complete-anatomy.png)

LLM 位于 harness 的中心，但 harness 并不会改变它。相反，是 LLM 周围的一切，把它从一个出色的聊天机器人，变成能与世界交互的东西。

看看 AI 世界在过去几年里的变化，真是美妙：

> 「从文字到行动，从 LLM 到 agent。」

## 结语

我们的这趟开源 agent harness 可视化之旅到此结束！

希望把这些框架放在一起比较，能在你选择 harness、甚至设计自己的 harness 时，给你一张清晰的心智地图。

<!-- prettier-ignore-end -->
