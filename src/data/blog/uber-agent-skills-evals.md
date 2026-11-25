---
title: Uber 如何评估每月 100 万次的 Agent skill 调用
pubDatetime: 2026-11-25T16:24:00+08:00
author: Uber Engineering（@UberEng）
sourceType: translation
translationOf: https://x.com/UberEng/status/2125008806249930999
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 翻译转载 Uber Engineering（@UberEng）原文：Uber 的共享 skill 市场一年内从 1 个增长到 5,000 多个，单月调用超过 100 万次。文章讲他们如何分发、发现和衡量 skill，如何用评估、消融实验和成本杠杆管住质量与效率，以及如何让 Agent 自己提交 papercut 来驱动持续改进。
ogImage: ../../assets/images/uber-agent-skills-evals/01-cover-2124992402649952256.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How Uber Evals 1 Million Agent Skill Invocations a Month](https://x.com/UberEng/status/2125008806249930999)，作者 Uber Engineering（[@UberEng](https://x.com/UberEng)），发布于 2026 年 11 月 24 日 07:29（北京时间）；同文亦见 [Uber 工程博客](https://www.uber.com/us/en/blog/optimizing-ubers-agent-skills/)。文中动图以循环播放的短视频呈现。

---

![封面「Agent skill 全景图」（Uber Engineering）：一次构建、规模化执行、在每个反馈闭环中改进。5,000 多个 Agent skill，每月 100 万次执行。五个阶段：构建（SKILL.md、负责人与版本、市场）、运行（工程师的 Agent、托管 Agent、Minion 和 Cortana）、衡量（使用与留存、成本与延迟、错误与 trace）、评估（结构与行为、带与不带 skill 对比、回归测试）、改进（papercut 报告、基于 trace 的修改、负责人评审的修复），其中评估和改进属于 Skill Workshop；真实世界的反馈经评审修复后回到构建阶段](../../assets/images/uber-agent-skills-evals/01-cover-2124992402649952256.jpg)

## 企业规模下的 skill

skill 是一个 Markdown 文件，教会 AI Agent 把一件事做好，比如创建拉取请求（PR）、查询指标存储，或者为每周的销售汇报列提纲。skill 是 [Uber 软件工厂](https://www.uber.com/us/en/blog/efficient-software-factory/)的基础构件之一。Uber 共享的 skill 市场从 2025 年 10 月的 1 个 skill 起步，短短一年内便增长到 5,000 多个。数千人编写过 skill，Agent 单月调用 skill 超过 100 万次。

在企业级规模下，skill 的管理、质量、效率与分发既带来了诸多挑战，也蕴含着不少机遇。本文写给正在全公司推广 Agent 的团队，分享我们如何提升 AI 赋能（AI enablement），以及如何让 Agent 协助推进这一过程。

### 什么是 skill

skill 本质上是一个工作流，正如「企业的原子单位是工作流」[1]。每个 skill 封装了一个工作流：可以是一份运维手册（runbook）、一个团队的既有流程，或一项由专家手工完成的任务。它可以短到只编辑一个 Linear® issue，也可以长到完成一次完整的根因分析。

在磁盘上，skill 表现为一个目录。其中的 SKILL.md 文件包含名称、描述和指令正文，目录中还可以存放脚本和参考文件。Agent 分三个阶段加载 skill，因此即便有数千个 skill，每个在常驻时也只占一小段描述的开销：

- **始终加载：** 名称和描述，大约 100 个 token。Agent 根据描述判断这个 skill 是否适用。
- **skill 运行时加载：** 正文，控制在 500 行以内。
- **按需加载：** 脚本和参考文件，仅由需要它们的步骤读取。

![「skill 的组成」：以 summarize-changes/ 目录为例。SKILL.md 的描述部分（名称与「总结未提交的 Git 改动，用户说『总结我的改动』时使用」）始终加载，约 100 个 token；SKILL.md 的正文（第 1 步取 diff，第 2 步分组总结并标出风险）在 skill 运行时加载，500 行以内、约 5,000 个 token；scripts/ 和 references/ 按需加载，只由需要它们的步骤读取](../../assets/images/uber-agent-skills-evals/02-body-2124993717824335872.png)

[Agent Skills 规范](https://agentskills.io/)详细描述了这一开放格式。

### 分发 skill

我们为所有人搭建了一个统一存放 skill 的地方，无论大家在何处使用 Agent，都能轻松加载。事实证明，Git® 仓库是最佳选择，因为版本控制天然为每个 skill 提供了负责人、评审和变更历史。

<video src="/videos/uber-agent-skills-evals/03-gif-2124994013220786176.mp4" poster="/videos/uber-agent-skills-evals/03-gif-2124994013220786176-poster.jpg" autoplay loop muted playsinline aria-label="动图「Agent 市场中的 skill 数量」：曲线从 2025 年 11 月起几乎为零，2026 年 3 月 22 日超过 200 个，此后快速攀升，到 11 月 1 日超过 5,300 个" style="width: 100%; height: auto"></video>

<video src="/videos/uber-agent-skills-evals/04-gif-2124994374912364544.mp4" poster="/videos/uber-agent-skills-evals/04-gif-2124994374912364544-poster.jpg" autoplay loop muted playsinline aria-label="动图「所有 Agent 每月记录到的 skill 调用次数」：柱状图从 2026 年 3 月接近零，4 月约 25 万次，此后逐月增长，9 月约 75 万次，10 月突破 100 万次" style="width: 100%; height: auto"></video>

**给混乱理出秩序：常驻、核心与领域**

我们的目标是让团队能够轻松编写 skill，同时默认为他们提供一套精选的 skill。为了兼顾开发速度与质量，我们将市场划分为三个层级；skill 每晋升一级，对质量和效率的要求也随之提高。要让 skill 晋级，我们会运行评估系统，并执行一系列质量与实用性检查。

- **领域（Domain）。** 任何团队都可以开辟自己的领域。每个领域指定自己的评审者，团队只需一位同行批准并通过一项 CI 检查即可发布，无需等待中心团队审批。
- **核心（Core）。** 被广泛使用的 skill 会晋升到这里。它们属于推荐使用的 skill，由对应团队负责测试与维护，平台团队会评审每一处改动。
- **常驻（Always-on）。** 约 100 个用途广泛的 skill 对所有人默认开启，新员工首次运行即可使用。它们涵盖 PR、代码审查、工具访问、数据分析和聊天。

![「市场布局与所有权」：一个 Git 仓库分三层，skill 逐级晋升、要求逐级提高。常驻层：为所有人安装 8 个插件、约 100 个 skill，覆盖 PR、代码审查、数据和聊天；核心层：推荐使用，150 多个插件中近 700 个 skill，由团队测试和维护；领域层：任何人都可开辟领域，120 多个领域中 4,600 多个 skill，各自指定评审者。右侧是一个插件（data-analyst/）的目录结构：plugin.json、README.md、skills/analyze/SKILL.md、scripts/、references/ 等。底部流程：向某个领域提 PR，CI 检查名称、描述和元数据，领域评审者一人批准，合并后更新笔记本和网关](../../assets/images/uber-agent-skills-evals/05-body-2124994497566388224.png)

**一次安装，所有 Agent 通用**

支持多种不同的 Agent 是我们策略的一部分。这既是机遇，因为大家可以为手头任务挑选最合适的 Agent；也是挑战，因为每种 Agent 定义和安装 skill 的方式各不相同。

我们开发了一个名为 aifx 的命令行工具，用于启动各类 Agent 并保存配置，随后又将其扩展至 skill 管理、MCP 调用、可观测性及更高级的配置。aifx 抹平了各平台在 skill 定义与安装上的差异。人或 Agent 只需运行 aifx plugin add data-analyst 即可安装一组 skill（称为*插件*，plugin），或运行 aifx skill add analyze 安装单个 skill。aifx 会将这一选择记录在统一的配置文件中，并应用到接下来启动的任意 Agent 上。因此，在 Claude Code™、Codex™ 和 OpenCode™ 之间切换的工程师，始终能使用同一套 skill。

![「aifx 做什么」：人或 Agent 运行 aifx plugin add data-analyst（安装一组 skill）、aifx skill add analyze（安装单个 skill）、aifx agent run claude（带着 skill 启动 Agent）、aifx mcp call <server> <tool>（调用工具）。aifx 作为统一命令行工具，提供身份（Agent 和工具一次登录）、skill（所有 Agent 共用一份配置）、工具（MCP 调用经由同一网关）和遥测（每个 Agent 都有使用情况 hook），连接到所有 Agent（Claude Code、Codex、OpenCode、Cursor 和托管 Agent）、skill 市场（Git 仓库，每台机器保留一份副本）和工具网关（一次登录即可使用数千个 MCP 工具）](../../assets/images/uber-agent-skills-evals/06-body-2124994603413889024.png)

aifx 会按层级合并配置：公司默认、团队或项目、仓库、工作目录、用户以及本地覆盖。后续层级只会追加插件而不会移除，因此仓库可以声明所有在其中工作的成员都需要用到的插件。

![「一份清单，为每个 Agent 转译」：配置分 6 层叠加合并，从下到上依次是公司默认、团队或项目、仓库（仓库根目录的 .aifx/aifx.yaml）、工作目录、用户（~/.aifx.yaml）和本地覆盖（.aifx.local.yaml，用于实验），后面的层只添加插件、不移除。aifx agent run 合并各层并写出各 Agent 自己的配置，分别生成 Claude Code、Codex 的插件与 skill 以及 OpenCode 的 skill；本地市场副本在后台刷新；云端开发机和 Minion 上也是同样的设置](../../assets/images/uber-agent-skills-evals/07-body-2124994724104941568.png)

aifx 为工程师、数据科学家及其他角色管理角色设定（persona），并据此配置默认的 skill 与各项设置。

![「一个 skill 仓库，服务所有 Agent」：skill 仓库（每个 skill 含 SKILL.md、脚本和参考文件；核心层由平台团队评审，领域层有 126 个团队领域、各有评审者；每个 PR 都跑 CI 检查，每个插件有版本）经由三条路径分发：aifx CLI 把一份清单转译成各 Agent 的配置，送到笔记本上的 Agent（Claude Code、Codex、OpenCode、Cursor）和托管 Agent（后台编码 Agent Minion、自动化代码维护 Fawkes、AI 代码审查 uReview）；网关同步在每次合并到主分支时运行，送到 Cortana（聊天、Web 和角色设定）；目录汇总 9 个来源、每 6 小时重建，供会话内的 skill 搜索使用。底部回流给负责人：来自 hook 的使用遥测、评估结果、Agent 提交的 papercut、修复 PR](../../assets/images/uber-agent-skills-evals/08-body-2124994810826440704.png)

### 发现 skill

面对成千上万个 skill，帮用户为特定工作流找到合适的 skill 至关重要。我们提供了一个名为 find-skills 的 skill，可以查找并下载高质量的 skill，并在特定工作流中运行它。为了方便发现，我们结合评估结果与运行次数对 skill 进行分类和排名，并生成 skill 质量分。

借助内部的上下文图谱（context graph），任何员工都可以这样提问：「列出同事们都在用、而我还没用的 skill。」

![「find-skills 如何找到一个 skill」：提示词「查看项目当前状态」→ Agent 运行 find-skills 搜索合适的 skill → 搜索请求发到 skills 服务器（Skills MCP）→ 按 skill 质量和会话上下文排序 → 下载 skill 并在同一工作流中运行](../../assets/images/uber-agent-skills-evals/09-body-2124994902681612288.png)

### 衡量 skill 的使用情况

我们在 hook 中通过 OpenTelemetry 从 Agent 收集使用统计数据。hook 会发送会话开始、工具调用等事件，从而记录 skill 的使用情况及其上下文。当被调用的工具是 skill 时，事件会记录 skill 名称、版本号，以及是由 Agent 自主选择还是由用户输入命令触发。这些事件不包含任何提示词文本或文件内容。

![「从 hook 到展示 skill 使用情况的页面」：Agent hook 在会话开始、每次工具调用和会话结束时运行，在后台发送，失败也不会阻塞会话；使用事件记录 skill 及其版本、由 Agent 选择还是由人输入、模型，不含提示词文本和文件内容；数据管道每三小时运行一次，为每个 skill 计算指标；最终输出到使用仪表板（趋势和排行榜）、目录排名（搜索结果顺序）和 Skill Workshop 页面（每个 skill 一页）。注：Claude Code 和 OpenCode 通过 hook 发送事件，Codex 的使用情况根据对 SKILL.md 文件的读取推断，Cortana 的使用情况来自 trace](../../assets/images/uber-agent-skills-evals/10-body-2124994972244189184.png)

基于这些事件，我们为每个 skill 计算 12 项指标，涵盖用户数、留存、成本、延迟和错误。作者可以在我们的编写工具 Skill Workshop 中，于对应 skill 的页面上查看这些指标。

![「每个 skill 的十二项指标」：用量（每天的调用、用户和会话，用于看趋势和新 skill）、留存（28 天内有 3 天及以上使用的用户，用于推荐列表）、覆盖面（每个插件的用户数、每个团队的调用次数，用于看各团队采用情况）、共同使用（同一会话中被调用的 skill，用于跨 skill 的工作流）、成本（每次调用前后的会话成本，用于评估改动的成本）、上下文（每次调用增加的输入 token，用于找出占满上下文的 skill）、延迟（实际耗时的中位数和 90 分位，用于找慢 skill）、错误（skill 被调用后的工具失败，用于 papercut 分诊）、工具与模型（skill 调用的工具和运行它的模型，用于看依赖）、版本（运行时看到的插件版本，用于看修复多快到达）、Agent（各 Agent 的调用次数，用于比较 Agent）、安装（插件添加与移除命令，用于对比安装量和使用量）](../../assets/images/uber-agent-skills-evals/11-body-2124995049893367808.png)

### skill 质量：一场永无止境的战斗

skill 构建的 Agent 工作流带来了与 Agent 本身不同的挑战。人们期望它能在多变的上下文中稳定运行，能在需要人类判断才能确定正确答案的领域发挥作用，也能适配各种不同的 Agent 环境。为此，我们打造了集插件与 Web 应用为一体的 Skill Workshop，借助科学方法、系统化评估和用户反馈，帮助 skill 的作者与使用者持续改进 skill。

**Skill Workshop**

每个 skill 都有自己的生命周期：作者编写、测试并通过市场发布，随后根据真实运行的反馈不断打磨，直到更强大的模型使其不再必要而退役。Skill Workshop 为每个阶段都配备了工作流，并为每个 skill 提供专属页面，展示其用量、成本和质量。

一个 skill 始于一份定义清晰的规格（spec）。模型和运行框架（harness）迭代极快，我们希望在持续优化实现的同时，skill 仍能稳定工作。规格保留了 skill 的核心意图：目标、输出、必需或禁止的工具操作，以及适配的 Agent 和模型。Skill Workshop 会根据规格编译生成 SKILL.md 及其测试提示词，并在模型或 Agent 发生变化时重新编译。

![「Skill Workshop：每个 skill 一个页面，三组工作流」：顶部 plugin:skill 页面展示来自生产遥测的用量、成本和质量：运行次数和用户数（近 90 天）、留存、延迟（p50 和 p90）、增加的上下文 token、质量分（满分 100）。下方三组工作流：发现（挖掘提示词，把真实请求变成测试用例；skill 缺口，哪些提示词没有 skill 覆盖；skill 审计，重复和重叠的 skill）；评审（评审闸门检查结构、就绪度和触发条件；lint 与评分，42 项通过/失败检查；单元测试，测 skill 自带的脚本；本地评估，在作者自己的 Agent 中运行；洁净室评估，mock 工具、指定模型和运行框架），之后通过市场发布；改进（改进 skill，根据 trace 归类失败；确定性重构，把固定逻辑移到脚本；模型卡，记录测试过的模型和运行框架）。生产 trace 和 papercut 回流到改进环节](../../assets/images/uber-agent-skills-evals/12-body-2124995143250182144.png)

**把 skill 的代码坏味道提炼成 linter**

我们将优质 skill 的共性、常见问题的诱因、相关研究论文以及模型提示词指南，提炼成一个包含通过/失败检查项的 linter。其中最实用的几条规则包括：

- 步骤清晰编号，每步仅设单一目标，并至少具备某种方式对其进行软验证。
- 每一步都给出具体命令，并在进入下一步前检查执行结果。
- skill 须包含错误恢复部分，以表格形式列出常见失败及对应修复方法。「再试一次」不算数。

**评估**

我们需要摆脱仅靠用户手动反馈来评估 skill 质量的局限。为此，我们构建了多套系统，在众多 Agent 界面上对 skill 进行评估，并准备了人工标注的提示词及相应的测试运行环境。对于评估套件的配比，我们的建议是：约 5% 为黄金用例（golden cases），采用固定输入、预期输出并对工具进行 mock；80% 为真实提示词，按轨迹评分；15% 由作者亲自评判。_轨迹_（trajectory）指的是 Agent 是否按正确的顺序调用了正确的 skill 和工具。

![「评估提示词与评估环境」：评估套件中的提示词，5% 是黄金用例（固定输入、预期输出），80% 是按轨迹打分的真实提示词，15% 由作者评判。测试 skill 改动的地方：洁净室评估（可以 mock 工具结果、设置上下文、更换模型和运行框架的专门环境）、本地评估（像作者平时那样在 Claude Code、Codex、OpenCode 等中运行），以及针对脚本和确定性改动的单元测试和 linter](../../assets/images/uber-agent-skills-evals/13-body-2124995290575011840.png)

我们在三个环境中运行评估：后台 Agent 平台 Minion、托管 Agent 沙箱 AES，以及远程开发机 devpods。这种「洁净室」环境能揪出对作者本地笔记本电脑的隐性依赖。就像开发者常说的「在我机器上明明是好的」，强制在远程环境中运行暴露了不少问题。有些 skill 必须依赖特定的文件路径、本地缓存文档或特定的操作系统工具才能正常工作。

面对非确定性的 LLM，评估依然是一半艺术、一半科学。根据我们的经验，通过率在 70% 到 90% 之间的评估可能比 100% 通过的评估更有价值。模型的回答会波动，评判者亦然；100% 的通过率反而可能意味着评估漏掉了回答中有意义的变化。

判定一次评估运行是否通过，核心在于界定什么才是重要的：措辞必须完全一致吗？哪些表述可以变动而不改变原意？Agent 自身未必能稳定地做出这种区分。它们可能紧盯无关紧要的细节，也可能在回答格式看似完全符合预期时，放过一个严重的幻觉。

LLM 作为评判者（LLM-as-judge）在有人工标注数据集时效果最佳。skill 作者必须亲自构建这些数据集、从用户处收集样本，并反复进行标注评分。这正是我们将评估套件划分为黄金集、真实提示词和作者自建用例的原因。

轨迹评估关注的是 Agent 试图做什么以及为何这么做，而不看最终结果。Agent 是否按预期调用了 MCP 或流程？有没有查询那张表、读取那份 Google Doc、检索上下文图谱？是否查阅了错误恢复说明？我们结合结果分与轨迹分，综合评估对 skill 和工作流所做的改动。

**有时少即是多：消融实验**

我们在隔离的评估环境中，使用相同的输入提示词，测试从工作流中删减部分文字乃至移除整个 skill 的影响。针对整个 skill 的测试，我们会将真实提示词重放两次（一次启用 skill，一次不启用），再由盲评的评判者选出更优的回答。我们用真实提示词对高频 skill 进行了测试，分别对比启用完整 skill、不启用 skill 以及仅保留部分内容的表现。随着模型能力越来越强，文字越多反而可能拉低表现，因此我们也会测试精简 skill 的文案。

<video src="/videos/uber-agent-skills-evals/14-gif-2124995386993709056.mp4" poster="/videos/uber-agent-skills-evals/14-gif-2124995386993709056-poster.jpg" autoplay loop muted playsinline aria-label="动图「skill 消融：用了 skill，答案更好吗？」：11 个 skill 中用了 skill 的答案胜出的比例及区间。有帮助的：文档下载 91%、内部站点读取 89%、上下文图谱查询 87%、数据仓库查询 87%、聊天搜索 72%、数据分析 67%（处于临界，结论取决于区间的计算方式）、知识搜索 64%；被吸收（与不用 skill 无明显差别）的：聊天读取 60%、数据集元数据查询 52%、代码搜索 49%、工具发现 48%。灰色带为相同运行之间的噪声范围" style="width: 100%; height: auto"></video>

在大多数情况下，skill 不仅提升了会话的成功率，还降低了成本。收益最显著的，是那些为 Agent 提供了原本难以获取或理解的信息的 skill，例如访问内部文档，或执行数据仓库查询的方法。

### skill 的效率

借助 skill，我们得以衡量单次任务的成本，这也促使我们将更多会话迁移到 skill 上。未使用 skill 的会话可能会尝试多种路径、找错表并得出错误答案，甚至把工具调用得一团糟；而使用 skill 后，得出正确答案、并且高效得出的概率都会上升。在对一个数据仓库查询 skill 进行的消融测试中，未启用该 skill 的会话工具调用次数多了 13%，工具错误次数是前者的六倍，耗时增加了 31%；而在对比中，启用该 skill 的回答在 87% 的情况下胜出。

能够改善回答的 skill 本身也有成本。它的指令、发起的工具调用及其返回结果都会进入 Agent 的上下文，会话后续的每一轮对话都要为这段上下文重复付费。为此，我们衡量每个 skill 的成本，并通过以下几个杠杆来压低开销。

**我们如何衡量一个 skill 的成本**

Agent 会持续累计当前会话的总花费，遥测系统则会定期以快照形式上报这一累计值。当 Agent 调用某个 skill 时，我们取调用前最后一次上报的累计值与调用后第一次上报的累计值，两者之差即为该次调用的成本。我们将每个 skill 每天的调用成本累加，再除以调用次数，便得出该 skill 的单次调用成本。

这一数字涵盖了模型读取 skill、随后的多轮交互以及该时间窗口内的其他工具调用。我们借此追踪成本流向，并对比 skill 改动前后的开销变化。

**我们用来降低 skill 成本的杠杆**

我们有一个中心团队专门负责优化最常用 skill 的效率，平台负责人对待 skill 的所有权，就像对待 UI 或软件的所有权一样，并为质量和效率设定了 KPI。

- **能用代码就不用 LLM。** 将固定不变的步骤交给脚本执行，让模型不必阅读每一个工具定义和每一次返回结果。这就是下文要介绍的 Code Mode。
- **在 worker 中用更便宜的模型运行 skill。** skill 派发一个子 Agent，由调用方按需指定模型：查找类任务用小模型，关联分析结果则用能力最强的模型。庞大的工具返回结果只留在 worker 的上下文中，仅向上游返回一份受长度限制的摘要，后续轮次便无需再为此付费。在一次前后对比中，某个链路追踪 skill 的单次调用成本降低了 46%。不过，另一个部署 skill 在改动后的第一周并未出现成本下降，因此每次改动后我们都会对单个 skill 进行独立测量。
- **在加载 skill 时预运行脚本。** 当脚本输出较小且每次必用时，skill 会在加载阶段直接运行脚本并将输出注入提示词，从而省去一轮模型交互。一个搜索 skill 借此从四轮对话缩减为三轮，平均成本下降了 32%。
- **将轮询移出主会话。** 在我们花费最高的 20 个会话中，通知类轮次占了约三分之一的开销。9 月，我们将 PR 监控 skill 的轮询逻辑迁移到了一个运行更便宜模型的后台 Agent 中。

**Code Mode：能用代码时就别用 LLM**

对于确定性任务，代码比 LLM 更便宜、更易测试，结果也更好。我们发现，大量 token 都消耗在重复的工具调用上：执行查询并读取响应、收发 Slack® 消息、搜索远程代码、收发邮件。Agent 原本只想要最终结果，却不得不把所有信息都塞进 LLM 的上下文窗口里走一遍，既慢又贵。

LLM 客户端默认的 MCP 安装方式更是雪上加霜，因为它会在每次调用时加载所有工具的完整描述。当工具超过 100 个时，用户尚未输入任何内容，这些工具定义就已经占用了 50,000 到 70,000 个 token。

受 [Cloudflare 的 Code Mode](https://blog.cloudflare.com/code-mode/) 启发，我们将这些流程重构为通过网关调用工具的实用脚本。在我们的配置下，这避免了预加载那些工具定义，Agent 也只需读取返回结果中自己真正需要的部分。这些脚本提升了最常用流程的成功率，并改善了延迟与成本。

这些 Code Mode skill 逐渐演变为软件包，公司内的其他 skill 可以按名称直接引用，从而让自身流程复用高质量的实现。同时，我们在 skill 和插件中禁用了用于安装工具服务器的 .mcp.json 文件。

![「标准工具用法与 Code Mode 对比」：左侧是安装工具服务器，启动时加载每个工具的定义，100 多个工具在第一条提示词之前就占用 5 万到 7 万个 token，查询结果也内联进上下文，对一张宽表做 50 行查询约需 140 万个 token。右侧是 Code Mode：skill 从命令行调用工具（aifx mcp call，传入服务器、工具和 JSON 参数），经工具网关访问内部工具，结果写入文件，Agent 只读取需要的部分，上下文中只有指令、skill 描述、对话以及命令和它读取的几行，其余空间留给任务；同样的查询约 900 个 token](../../assets/images/uber-agent-skills-evals/15-body-2124995496528027649.png)

### 持续改进，以及 Agent 自己提交 bug

一个 skill 可能因上千种原因失效：模型升级改变了 Agent 理解指令的方式，某个工具调整了参数，或是某个 Agent 运行框架变更了执行 skill 的机制。

当某个 skill、工具或流程不好使时，Agent 自己是有所察觉的。当它费尽周折却完不成任务、已经花了 100 轮与某个古怪报错搏斗时，它心知肚明。它能发现帮助文档里列着但工具却拒绝接收的参数、出错时仍返回退出码 0 的命令，或是本该命中却返回为空的查询。

Agent 有时能摸索出变通方案，但会为此消耗大量 token 和宝贵的上下文。我们发现，只需添加一个常驻可用的 skill，让 Agent 主动上报遇到的阻碍或 bug，就能构建起一个强大的持续改进飞轮。

**发现问题**

我们将每份此类报告称为一个 _papercut_。Agent 通过常驻 skill log-papercut 提交报告。由于该 skill 默认开启，每个 Agent 都能看到它，无需用户叮嘱即可自主上报。这不仅能改进未来的会话，也能让当前遇到 bug 的会话本身受益：Agent 会意识到系统有时确实会出问题，从而更敏锐地察觉自己何时陷入了困境，甚至还能检索别人曾用过的绕过方案。

报告中会写明 Agent 尝试了什么、预期结果是什么、实际发生了什么，以及建议的修复方式。所有报告都会按 skill 分组汇总到同一个仪表板上。

![「papercut 的组成」：字段部分记录卡在哪里和逐字的失败信息，如 text「search.py 无法列出已合入的改动；--lifecycle merged 被静默忽略，返回的是打开、草稿和已关闭的条目」、kind input、ref code-review-inbox、signature、blocked false、agent claude-code。报告部分写明负责人修复所需的信息：我想做什么（列出用户过去 3 天合入的改动）、我运行了什么（search.py --author <user> --lifecycle merged --since 3d --limit 50）、我预期什么（skill 文档把 --lifecycle 写成过滤条件但没列出有效值，所以 merged 看起来没问题）、实际发生了什么（merged 被静默忽略，结果混入了打开、草稿和已关闭的条目，并且恰好在 50 行处截断，没有提示还有更多）、我改用了什么办法（用 --lifecycle done --limit 100 重跑，再从保存的输出里筛出已合入的改动）、怎样能修好（加一个 --landed 参数；拒绝未知的 --lifecycle 值；行数等于 --limit 时打印提示）](../../assets/images/uber-agent-skills-evals/16-body-2124995596843159552.png)

**解决问题**

每条 papercut 都会依次经过分组、分诊、根因分析、修复、评估与审批。修复上线后，还需经过效果衡量与回归检查，工单才会最终关闭。

<video src="/videos/uber-agent-skills-evals/17-gif-2124995688824188928.mp4" poster="/videos/uber-agent-skills-evals/17-gif-2124995688824188928-poster.jpg" autoplay loop muted playsinline aria-label="动图「从 papercut 到发布修复」：01 捕获，Agent 在会话中提交 papercut；02 提升，由人对报告分组并点一下确认；03 用例与基线，Agent 写测试用例，分别在带 skill 和不带 skill 的情况下运行；04 修复与评审，Agent 起草 PR，由负责人评审并合并（需人参与）；05 重跑，运行框架在合并后的版本上重跑用例；06 关闭，通过则关闭工单，之后如有匹配的 papercut 会重新打开，即发现缺陷回归" style="width: 100%; height: auto"></video>

短短三个月内，Agent 就提交了数千条 papercut。其中数百个问题已得到修复，不仅理顺了工作流，也大幅提升了 token 使用效率。以下是几个有意思的修复案例：

- PR skill 将提交信息写入了一个共享的临时文件，导致两个并发会话改动了对方的 PR。
- 一个部署 skill 指示 Agent 传入以秒为单位的时间戳，而 API 实际期望的是毫秒。
- 一个配置查询 skill 在请求的键不存在时不仅没有报错，反而静默返回了另一个属性。
- 一个 PR skill 在根本没有配置 CI 检查的仓库上死等 CI 结果，不断收到同样的 404 响应，直到超时。

**人类信号**

独立于 Agent 自身的判断之外，我们还安排了人类评分员对 Agent 会话进行评估。在 Uber 的自动化软件维护工厂 Fawkes 中，负责代码维护的 skill 会自动创建 PR。如果某个 PR 收到了审阅意见、经历了多轮修改，或者最终未被合并，我们就会利用这些信号来改进生成它的 skill；那些被拦截的 PR 也会被纳入评估集。我们在众多业务领域和 Agent 平台上都采用了这一模式。

## 结论

skill 将文字转化为了实际的行动与成果。随着使用量攀升和模型不断进化，我们的工作重心正从编写 skill 转向 skill 的质量与评估。目前尚未攻克的难题，是如何评估那些很少运行、影响重大又难以评判的工作流。在持续投入的同时，我们也在积极探索轨迹与 trace 分析、结构化人工标注以及 skill 路由等方向。

## TL;DR

- **一种格式、一个仓库，服务所有 Agent。** 同一个 skill 既可在本地笔记本上的 Claude Code™、OpenAI Codex™、OpenCode™ 和 SpaceXSI Cursor® 中运行，也能在我们所有的托管 Agent 中运行。命令行工具 aifx 为每一个 Agent 界面提供身份认证、skill 分发和 MCP 连接。
- **skill 面向所有人，而不只是工程师。** 工程师用它完成各种任务，如根因分析和实验结果解读；其他团队则用它查询指标、起草待评审文档，以及协助客户经理解答商户的支持问题。
- **规格先行。** spec.md 记录了 skill 必须产出的结果及其适配的 Agent 与模型。编写工具 Skill Workshop 会据此编译出 SKILL.md 与测试提示词，确保模型和 Agent 迭代时 skill 依然可用。
- **有时少即是多。** 我们将真实提示词在启用与不启用 skill 的情况下各重放一次，由盲评的评判者选出更好的回答。随着模型愈发强大，部分 skill 需要修改乃至退役。
- **从 trace 中改进 skill。** 作者在自己的会话中排查 skill 在真实运行中的出错环节，并将每一次失败都转化为一个测试用例。
- **Agent 自己提交 bug。** 当 Agent 遇到失效的参数、错误的文档或静默报错时，会提交一份名为 _papercut_ 的结构化报告，并由对应负责人接收处理。

### 下一步？

下面是我们接下来要做的事：

- **对 skill 进行 A/B 测试。** 我们希望对 skill 的内容开展 A/B 测试以实现大规模评估，从而能够对重要 skill 的改动进行金丝雀发布。
- **按模型编译 skill。** 随着各模型的提示词指南与建议不断演变，我们发现不同措辞和长度的 SKILL.md 文件在不同模型家族上各有更优的表现。
- **收集并处理 skill 运行的 trace。** 我们将按评估结果对会话建立索引，记录用户的意图、执行过程、遇到的阻碍以及最终是否成功。我们会进一步挖掘：哪些地方可以改进？哪些效果特别好、值得分享到更多会话中？
- **skill 推荐。** 我们会告诉用户他们应该使用哪些 skill。
- **任务路由器。** 无论用户想完成什么任务，都只需在一个统一入口提出需求，由它路由至合适的 Agent、skill 与上下文。

### 致谢

这项工作涉及 AIFX、Developer Platform、Michelangelo、uReview、Fawkes、Minion、Cortana、Agentic XP 和 Conan AI 等团队，以及 Uber 各处编写和维护市场中 skill 的数百名工程师。

_封面图片来源：由 ChatGPT 生成_

_Anthropic® 是 Anthropic PBC 的注册商标。Claude Code™ 和 Claude® 是 Anthropic, PBC 的商标。_

_Cloudflare® 是 Cloudflare, Inc. 的注册商标。_

_Cursor® 是 Anysphere, Inc. 的注册商标。_

_Git 及 Git 标志是 Software Freedom Conservancy, Inc.（Git 项目的法人机构）在美国和/或其他国家的注册商标或商标。_

_Linear 是 Linear Orbit, Inc. 的注册商标。_

_OpenCode™ 是 Anomaly Innovations, Inc. 的商标。_

_OpenAI®、OpenAI Codex™ 及其标志是 OpenAI® 的注册商标。_

_Slack® 是 Slack Technologies, Inc. 的注册商标和服务标志。_

_所有其他产品名称、标志和品牌均为其各自所有者的财产。_

### 参考资料

1. Shyam Sankar 接受 Ben Thompson 的访谈，_Stratechery_，2026 年 10 月 29 日。

作者：@Mager、@JasonVarbedian、@udaykiran

<https://www.uber.com/us/en/blog/optimizing-ubers-agent-skills/>
