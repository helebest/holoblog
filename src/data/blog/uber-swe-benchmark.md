---
title: Uber SWE 基准：用我们自己合并的拉取请求给编程 Agent 打分
pubDatetime: 2026-12-17T01:05:34+08:00
author: Uber Engineering（@UberEng）
sourceType: translation
translationOf: https://x.com/UberEng/status/2133247173173408237
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 翻译转载 Uber Engineering（@UberEng）原文：Uber 超过 70% 的拉取请求出自编程 Agent。他们用自家工程师在 3 个单体仓库中合并的拉取请求构建了 Uber SWE Benchmark，在 1,075 道任务上为 19 个模型打分并测量每道任务的成本，发现 go-code 上有 7 个模型并列第一，而成本相差 5 倍以上，标价也不能预测每道任务的成本。
ogImage: ../../assets/images/uber-swe-benchmark/01-cover-2131162357233762305.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[Uber SWE Benchmark: Scoring Coding Agents on Our Own Merged Pull Requests](https://x.com/UberEng/status/2133247173173408237)，作者 Uber Engineering（[@UberEng](https://x.com/UberEng)），发布于 2026 年 12 月 17 日 01:05（北京时间）。

---

![封面（Uber Engineering）：标题「A merged PR becomes a graded task in six steps」（一个已合并的 PR 经过六步成为一道评分任务）。上排六个步骤：01 筛选（合并的 PR 给出基线提交和标准答案 diff）、02 改写（把描述改写为只有目标、不写方法的指令）、03 隔离（干净、固定的环境：基线提交时的仓库、工具链、依赖缓存）、04 提取测试（标准答案 diff 拆分为保留的修复和作为判定依据的测试）、05 验证（没有修复时测试必须失败，标准答案补丁必须通过构建和 lint）、06 评分（对模型补丁运行构建和测试关卡，再做质量评审，得分 0.75）。下排：关卡 B1 构建和 lint、B2 隐藏测试现在通过、B3 无回归、无测试编辑、B5 补丁留在范围内，乘以质量（清单评审和对照标准答案补丁的 LLM 评审），得到综合得分 S = P̂ × Q̄，即关卡通过率乘以通过补丁的平均质量；共 1,075 道评分任务，go-code 363 道、java-code 416 道、Python 296 道](../../assets/images/uber-swe-benchmark/01-cover-2131162357233762305.jpg)

## 摘要

如今，Uber 超过 70% 的拉取请求（PR）都出自本地或云端的编程 Agent，而每周的 Agent 请求量在 2026 年 2 月到 10 月间增长了 15 倍。每次这样的会话都运行在某个由人选定的模型上，而公开排行榜无法告诉我们哪个模型在我们的代码上表现最好。我们用自家工程师在 3 个 Uber 单体仓库（monorepo）中合并的拉取请求，构建了 Uber SWE Benchmark，在 1,075 道任务上为来自 4 家厂商的 19 个模型打分，并在记录得分的同时测量了每道任务的成本。有四点发现适用于任何面临这一选择的公司。

- <strong>用自己的任务来测试</strong>。每道任务都在沙箱中重现一次真实的变更；Agent 给出的补丁必须能够构建、通过原有测试、不破坏其他任何内容，并且不超出改动范围，之后才会进入质量评审。
- <strong>不存在唯一的最佳模型</strong>。在 go-code 上，有 7 个模型并列第一；尽管企业协议价各不相同，我们内部每道任务的成本却相差 5 倍以上，而这些模型的得分彼此难分高下。
- <strong>标价并不能说明一道任务要花多少钱。</strong>在我们的数据中，有一个模型的标价是另一个模型的两倍，每道任务的成本却更低，因为在得分相近的情况下，它读取的 token 大约只有对方的一半。每道任务的成本必须与质量一起测量。
- <strong>测试速度很重要，因为模型每隔几周就会更新。</strong>过去在开发者机器上为一个模型跑基准测试大约需要 3 天，现在不到 2 小时。

## 引言

如今，Uber 超过 70% 的拉取请求都出自本地或云端的编程 Agent，而每周的 Agent 请求量在 2026 年 2 月到 10 月间增长了 15 倍。工程师在 Claude Code™、OpenAI Codex™ 和 OpenCode™ 中以交互方式使用它们；此外，越来越多的托管 Agent 会提交拉取请求、评审代码、分诊告警，再由工程师审阅结果。每次这样的会话都运行在某个由人选定的模型上，而多家实验室每隔几周就会推出新模型。每个新模型都会同时改变得分、成本和速度。

公开排行榜只能回答部分问题。它们的任务来自开源仓库，规模只是我们单体仓库的一小部分；它们不使用我们的构建系统，而且大多数只根据测试是否通过来评判补丁。我们构建了 Uber SWE Benchmark（也称 <em>UberBench</em>），用工程师实际从事的工作，在他们实际工作的仓库中，为编程 Agent 打分。

UberBench 共有 1,075 道任务，挖掘自 3 个 Uber 单体仓库中已合并的拉取请求：34% 来自 go-code（Go），39% 来自 java-code（Java），28% 来自 uber-one（Python）。每道任务都在沙箱中从其基线提交开始重现一次真实变更。Agent 的补丁必须能够构建、通过原拉取请求中的隐藏测试、不破坏其他任何内容，并且不超出改动范围，之后才会接受质量评审。我们已经在全部 3 个仓库上运行了来自 4 家厂商的 19 个模型，并在 go-code 上对 60 多种模型与强度设置做了推理强度扫描。

本文将介绍我们为什么构建这个基准、任务如何构建、补丁如何评判和计分、基准如何运行、结果显示了什么，以及我们如何使用这些结果。

结果取自截至 2026 年 11 月 7 日的基准测试仪表板。其他厂商的成本按标价乘以所用 token 数计算，这是一个下限，并以星号（\*）标出。模型名称均为各厂商的公开名称。

## 我们为什么自建基准

Uber 的 Agent 会话分为四个层级运行，详见我们关于[高效运行软件工厂](https://www.uber.com/us/en/blog/efficient-software-factory/)的博文。表 2 列出了这四个层级。在专用层，每个 Agent 都有明确的工作单元，因此也都有各自的单位工作成本。

![表格「Table 1: Where agent sessions run at Uber and how each layer's cost is measured.」（表 1：Uber 的 Agent 会话在哪些层级运行，以及每一层的成本如何衡量）。列为层级、示例和成本单位。专用 Agent（Agent 驱动、人在回路中）：Minion 把意图转化为拉取请求，uReview 评审拉取请求，Agentic XP 把已完成的实验转化为结果报告，Conan AI 把告警转化为根因分析，Fawkes 运行定期的代码维护；成本单位为每个合并的 PR、每次评审、每份结果报告、每条告警、每次清理。通用 Agent：Cortana 无需任何设置即可用任意 skill 执行 Agent 任务；成本单位为每次查询。带 skill 的会话：在笔记本电脑上进行的交互式会话，使用 3,600 多个共享 Agent skill；成本单位为每次会话。原始会话：Claude Code、Codex 和 OpenCode，由工程师提供提示词、上下文并进行引导；成本单位为每次会话](../../assets/images/uber-swe-benchmark/02-body-2133064958326022144.png)

随着越来越多的工作转入托管 Agent，模型的选择也从工程师手中转移到了 Agent 身上。这一选择必须按任务类型分别做出。对于每个专用 Agent，我们取其执行的最窄任务，为该任务构建基准，并运行处于得分与成本帕累托前沿上的模型。UberBench 就是为代码生成任务构建的基准。

## 编程基准为什么难建

典型的语言模型评估是发出一个提示词，收到一个回答，然后与参考答案比对或交给评审打分。它几秒钟就能跑完，也不需要任何环境。而编程 Agent 的任务则是一次完整的工程会话。表 3 对两者做了比较。

![表格，图注「Table 2: A typical model evaluation compared with a coding-agent benchmark task.」（表 2：典型模型评估与编程 Agent 基准任务的比较），比较「Typical LLM evaluation」（典型 LLM 评估）与「Coding-agent benchmark」（编程 Agent 基准）。交互：一个提示词、一个回答；多轮会话：读代码、编辑、构建、测试、重复，每道任务约 35 轮。单次运行规模：数千个 token、数秒；每道任务 70 万到 900 万个输入 token，耗时 2.5 到 23 分钟。环境：无；每次运行一个沙箱：基线提交时的单体仓库检出、Bazel、固定的工具链、依赖缓存。评分：字符串匹配或评审；构建、隐藏测试、回归测试和范围检查，然后是质量评审。可复现性：相同的提示词、相同的输入；每次运行的起始状态相同；发现并排除不稳定测试、依赖时钟的测试和对线上服务的依赖。任务来源：公开数据集；从已合并的拉取请求中挖掘的私有任务，因为公开任务最终会进入训练数据](../../assets/images/uber-swe-benchmark/03-body-2133064720051826688.jpg)

我们仓库的庞大规模进一步推高了每次运行的成本。在我们的三个主要单体仓库（Go、Java 和 Python）中，我们追踪着数百万个文件和数十 GB 的代码。例如，单是 go-code 的一个工作树就超过 40 GB，这意味着仅仅搭建一个干净的环境就要花相当长的时间。任务本身也颇具规模：在我们测量的 go-code 任务中，超过一半改动了 100 行以上的代码。

![图表「THE THREE MONOREPOS IN UBERBENCH」（UberBench 中的三个单体仓库），图注「Figure 2: The 3 Uber monorepos in UberBench. Tracked files and content on the main branch on October 4, 2026.」（图 2：UberBench 中的 3 个 Uber 单体仓库。2026 年 10 月 4 日主分支上追踪的文件与内容）。追踪文件数：go-code（Go）1,721,947，java-code（Java）640,596，uber-one（Python）387,812。追踪内容：12.0 GB、6.0 GB、6.9 GB。基准任务数：363、416、296](../../assets/images/uber-swe-benchmark/04-body-2133333056484503552.jpg)

## 我们如何构建基准

每道任务都始于一位 Uber 工程师合并的一次变更。图 3 展示了把它变成一道评分任务的六个步骤。

![流程图「A MERGED PULL REQUEST BECOMES A GRADED TASK IN SIX STEPS」（一个已合并的拉取请求经过六步成为一道评分任务），图注「Figure 3: The task authoring pipeline.」（图 3：任务制作流水线）。01 筛选：已合并且经过人工评审的 PR 给出基线提交和标准答案 diff（输入：合并的 PR；输出：基线提交、标准答案 diff）。02 改写：PR 描述被改写为只说明目标、绝不透露实现方式的指令（输入：PR 描述；输出：指令）。03 隔离：每次运行使用干净、固定的沙箱，包含基线提交时的仓库、工具链和缓存（输入：基线提交；输出：沙箱）。04 提取测试：标准答案 diff 拆分为保留的修复和作为判定依据的测试，另加范围限制（输入：标准答案 diff；输出：测试、范围限制）。05 验证：没有修复时测试必须失败；标准答案补丁必须通过构建、测试和 lint（输入：判定依据；输出：有效任务）。06 评分：对模型补丁运行构建和测试关卡，再做质量评审（输入：模型补丁；输出：0 到 1 的得分）](../../assets/images/uber-swe-benchmark/05-body-2133333487482777600.jpg)

**筛选拉取请求**

一个已合并的拉取请求会给出一个基线提交和一个标准答案 diff（gold diff）。在 go-code 上，筛选从约 50,000 次编程 Agent 会话开始，从中产生了约 1,075 个候选拉取请求。我们只保留已合并的拉取请求，并剔除没有任何人工评审评论的拉取请求，因此每道任务此前都已经通过了一次人工评审。go-code 语料库共有 363 道任务：243 道来自编程 Agent 会话，120 道从拉取请求历史中挖掘而来。java-code 有 416 道任务，uber-one 有 296 道，两者的构建方法都与 go-code 相同。

**改写指令**

拉取请求的描述通常说明的是解决方案，因此我们把它改写成队友在开工前会得到的交代：只讲目标，不讲方法。例如，一段写明了新实体、其字段以及要添加的方法的描述，会被改写成只说明要实现何种行为的指令。不过，当某个隐藏测试会调用一个新的导出名称时，指令不能透露这个名称，因此 Agent 必须自己选择一个兼容的名称。

**隔离环境**

每道任务都有一个固定的环境：基线提交时的仓库、工具链和依赖缓存。我们最初的运行使用共享开发者机器上的 git worktree，结果同一台机器上的四个分片遇到了残留的 git 索引锁。现在，每次运行都有自己干净的环境，下文会介绍。

**提取测试并验证任务**

标准答案 diff 被拆成两部分：修复部分被保留起来，测试部分则成为判定依据（oracle）。文件和行数的范围限制会被记录下来，每个被改动的包对应一个 Bazel 测试目标。

一道任务在进入语料库之前，必须在基线提交的干净检出上通过有效性检查。仅运行标准答案测试时必须失败，否则判定依据就无法证明任何问题；这项检查曾发现一个拉取请求，其测试只是重命名了测试夹具。随后，完整的标准答案补丁必须干净地通过构建、测试和 lint。每项检查都要经历一次 Bazel 往返，在冷目标上需要 5 到 20 分钟，因此验证成了构建任务的主要成本。

**防范泄漏**

有两类泄漏会抬高得分。第一类是答案本身。标准答案测试对 Agent 是隐藏的，任何修改测试的补丁都会在关卡 B3 失败。代码检出停留在基线提交，但解决方案提交仍可在 git 历史中找到，因此运行时会屏蔽那些能暴露它的 git 命令：log、reflog、rev-list、blame、列出其他分支，以及显示 HEAD 以外的任何提交。我们是在一次早期运行中发现某个模型通过这种方式读取了解决方案提交之后，才加上这一屏蔽的。在方案评估中，编码模型既拿不到标准答案补丁，也看不到 git 历史。

第二类是训练数据。这些任务来自私有仓库，且不会公开发布，因此不在公开数据集中。我们无法查看厂商的模型在训练中见过什么，所以我们并不声称每个模型都是第一次见到这些任务。

## 评判与计分

模型的补丁分两个阶段评判。由机器检查的关卡判定补丁是否正确，质量评审则为正确补丁的优劣打分。图 4 展示了两者如何合并为一个得分。

![示意图「HOW A PATCH IS SCORED」（补丁如何评分），图注「Figure 4: Gates and quality review combine into the composite score S.」（图 4：关卡与质量评审合并为综合得分 S）。左侧「Gates」（关卡）：由机器检查，任何一道未通过，补丁得 0 分；包括 B1 构建和 lint、B2 隐藏测试通过、B3 无回归、B5 留在范围内、B6 测试覆盖 80% 的改动行（go-code），下方标注「Gate pass rate」（关卡通过率）。中间乘号。右侧「Quality」（质量）：仅针对通过的补丁；包括 uReview 清单（与代码评审相同的检查）和 LLM 评审（对照标准答案补丁），下方标注「Mean quality」（平均质量）。等号右侧为「Composite score」（综合得分）S，范围 0 到 1](../../assets/images/uber-swe-benchmark/06-body-2133254554976497665.jpg)

**关卡**

表 4 列出了各个关卡。其中四道会对每个模型补丁运行，未通过任何一道的补丁都得零分，无论代码多么干净。第五道 B4 只在任何模型运行之前，对任务本身检查一次，如上文验证步骤所述。

![表格，图注「Table 3: The benchmark gates.」（表 3：基准关卡），列为关卡、检查内容和运行对象。B1：补丁能构建并通过 lint；每个模型补丁。B2：已合并拉取请求中原本失败、修复后通过的隐藏测试现在通过；每个模型补丁。B3：现有测试仍然通过，且补丁没有编辑测试；每个模型补丁。B4：没有修复时标准答案测试失败，且标准答案补丁能干净地通过构建、测试和 lint；每道任务一次。B5：补丁保持在原始变更的文件和行数范围之内；每个模型补丁。B6：补丁的测试至少执行了它所改动的 Go 代码行的 80%（用 bazel coverage 测量）；每个 go-code 模型补丁](../../assets/images/uber-swe-benchmark/07-body-2133064167263461376.png)

**质量评审**

通过关卡的补丁会以两种方式接受质量评分。uReview 清单评审会应用我们的代码评审 Agent 对工程师拉取请求所做的同一套检查。LLM 评审则把补丁与标准答案补丁进行比较。第一版评分细则有四项，见表 5。每项按 1 到 5 分打分并归一化，最终结果取三次评审投票的中位数。

![表格，图注「Table 4: Quality rubric items and weights.」（表 4：质量评分细则的项目与权重）。评分项与权重：符合惯用写法的代码 0.30，错误处理 0.20，测试质量 0.25，最小改动范围 0.25](../../assets/images/uber-swe-benchmark/08-body-2133063911549399040.png)

评审会阅读任务指令、标准答案补丁和候选补丁，判断候选补丁是否解决了同一个根本问题，即使实现方式有所不同。它会返回四种判定之一，以及一个 0 到 1 之间的分数：

- <strong>等价</strong>：补丁与标准答案补丁完全等价
- <strong>部分解决</strong>：补丁只解决了问题的一部分
- <strong>方法不同但有效</strong>：补丁以不同的方式解决了问题，但结果仍然正确
- <strong>不正确</strong>：补丁没有解决问题

每个补丁的质量是其 uReview 得分与评审得分的几何平均数，因此补丁必须在两方面都表现出色。评审给出的分数按原样使用，只有一个例外：方法不同但有效的补丁按 1.0 计，这样补丁不会因为与人工解决方案不同而被扣分。被评审判为不正确的补丁，质量得分会很低，但不会被归零，因为只有关卡才能把补丁归零。

**综合得分**

排行榜指标是综合得分 S，即关卡通过率乘以通过补丁的平均质量：

S = P̂ × Q̄

关卡通过率 × 通过补丁的平均质量

一个模型可能通过更多任务，但补丁质量较低；另一个模型通过的任务较少，但补丁质量更高，两者可能得到相同的得分，因此我们会在 S 旁边同时列出关卡通过率和平均质量。表 6 展示了试点中的三道任务。

![表格，图注「Table 5: Pilot tasks and how the gates scored them.」（表 5：试点任务及关卡如何为它们打分），列为试点任务、模型做了什么、关卡和得分。部署配置协调器：正确且符合惯用写法，三次评审投票都给了 4/5；全部通过；0.75。多文件变更：功能正确，但改动了 15 个文件，而限制是 10 个；未通过 B5（范围）；0.00。新测试目标：在 BUILD.bazel 中列出了一个它从未创建的测试文件；未通过 B1（构建）；0.00](../../assets/images/uber-swe-benchmark/09-body-2133065455036432384.png)

**置信区间与排名**

我们为每个得分计算 95% 自助法（bootstrap）置信区间。在 go-code 上，S 的置信区间约为 ±0.035，因此两个得分需要相差约 0.07，它们的区间才会分开；更小的差距不应被解读为差异。排名遵循 Chatbot Arena 和 Scale 采用的规则：只有当一个模型置信区间的下界高于另一个模型的上界时，它的排名才高于对方。置信区间重叠的模型并列同一名次。

每个得分都有两个局限。评审本身是一个 Claude 模型，可能偏爱 Claude 模型的输出；不过在 go-code 上，通过补丁平均质量最高的是 GPT-6.2 Astra（0.850，Gemini 4 Neon 为 0.849），领先于 Opus 5.5（0.802），而在 uber-one 上领先的是 GPT-5.6 Sol。多次运行之间的波动约为 3.8%。

## 大规模运行基准

我们基于 Uber 的开源机器学习平台 [Michelangelo](https://michelangelo-ai.org/) 进行构建，用 [Uniflow](https://michelangelo-ai.org/docs/user-guides/getting-started/) 编排工作流，用 [Michelangelo 作业控制器](https://michelangelo-ai.org/docs/operator-guides/jobs/)启动和跟踪运行。图 5 展示了运行时。作业控制器把每次运行作为临时的 Agent 作业提交到 Uber 的 Kubernetes® 集群。每个作业运行 AES（Agent Execution Service）运行时，由它提供运行框架（Claude Code、Codex 或 OpenCode）、沙箱、凭据隔离、会话和追踪。模型调用经过我们的模型网关，工具调用则经过 MCP 和内部服务。

一个模型完整跑一遍整个基准，就是 1,075 次 Agent 会话，每次都需要自己的沙箱。基准必须能随任务数 × 模型数 × 运行框架数 × 重复次数扩展，为每次运行提供干净且可复现的环境，在模型、运行框架、skill 和 MCP 服务器不断变化的情况下公平地比较模型，并且安全地运行 Agent 编写的代码，因为这些代码是不可信的。

图 5 展示了运行时。作业控制器把运行提交到 Uber 的 Kubernetes® 集群。每次运行都是一个临时的 Agent 作业，运行 AES（Agent Execution Service）运行时，由它提供运行框架（Claude Code、Codex 或 OpenCode）、沙箱、凭据隔离、会话和追踪。模型调用经过我们的模型网关，工具调用则经过 MCP 和内部服务。

![架构图，图注「Figure 5: Benchmark runtime on Uber batch infrastructure with the Agent Execution Service.」（图 5：基于 Uber 批处理基础设施和 Agent Execution Service 的基准运行时）。作业控制器按任务、模型和运行框架各提交一个作业，下发到 Uber Kubernetes（1,000 多个并发作业），分派给多个 Agent 作业；每个 Agent 作业运行 Agent Execution Service 运行时，包含运行框架（Claude Code、Codex、OpenCode）和沙箱（干净检出）。Agent 作业向下调用模型网关（Claude、GPT、Kimi、GLM、Qwen）以及 MCP 和内部服务（Agent 调用的工具）](../../assets/images/uber-swe-benchmark/10-body-2133333741045202944.jpg)

在这套运行时之前，运行是在开发者机器上用 git worktree 重放的，一个模型大约需要 3 天。现在，一个模型完整跑一遍不到 2 小时。批处理基础设施的错误率低于 2%，一致性检查显示，关卡判定与此前已发布的运行结果一致率达到 95% 或以上。

## 结果显示了什么

推理强度扫描目前只在 go-code 上做过。在全部三个仓库上，每个模型只有一种设置：该模型在各仓库上运行时所用的强度级别，大多为 medium 或 high。图 6 以每道任务的成本为横轴、以全部 1,075 道任务的综合得分为纵轴绘图，按各仓库的任务数加权，并标出了处于前沿上的模型。

![散点图「ALL THREE REPOSITORIES, 1,075 TASKS: COST PER TASK AGAINST COMBINED SCORE S」（全部三个仓库，1,075 道任务：每道任务成本与综合得分 S），图注「Figure 6: Cost per task against combined score over go-code, java-code and uber-one.」（图 6：go-code、java-code 和 uber-one 上每道任务成本与综合得分的关系）。横轴为每道任务成本（对数刻度，按各仓库任务数加权），纵轴为 S。图例按厂商着色：Anthropic、OpenAI、Moonshot、Zhipu、Google。虚线阶梯连接前沿上的实心点：GPT-6 Luna、Sonnet 5.5、GPT-6.1 Sol、GPT-6.2 Sol、GPT-6.2 Astra、Gemini 4 Hydrogen、GPT-6.3 Astra。其余模型包括 Gemini 4 Carbon、Fable 5.2、Fable 5.1、Opus 5.5、Opus 5、Opus 4.8、Kimi K3、GLM 5.3-flash、GPT-5.6 Terra、Sonnet 5、Sonnet 4.6 等](../../assets/images/uber-swe-benchmark/11-body-2133333905948426240.jpg)

**排名因仓库而异**

图 7 展示了在全部三个仓库上测量的 19 个模型，以及 GPT-6.3 Astra，后者在 java-code 和 uber-one 上的得分是推算出来的。go-code 以外的得分更低：在模型能力不变的情况下，java-code 的得分为 go-code 水平的 0.62 倍，uber-one 为 0.65 倍。

![点图「COMPOSITE SCORE S BY REPOSITORY, 20 MODELS」（20 个模型按仓库划分的综合得分 S），图注「Figure 7: Composite score on go-code, java-code and uber-one, ordered by combined score over all 1,075 tasks.」（图 7：go-code、java-code 和 uber-one 上的综合得分，按全部 1,075 道任务的综合得分排序）。每个模型一行，三个点分别代表 go-code（Go）、java-code（Java）和 uber-one（Python），空心圆表示推算值。模型从上到下依次为 GPT-6.3 Astra、Fable 5.2、Gemini 4 Hydrogen、GPT-6.2 Astra、GPT-6.2 Sol、Gemini 4 Carbon、Opus 5.5、GPT-5.6 Sol、GPT-6 Astra、GPT-6.1 Sol、Fable 5.1、Opus 5、Sonnet 5.5、Opus 4.8、Kimi K3、GLM 5.3-flash、GPT-6 Luna、Sonnet 5、GPT-5.6 Terra、Sonnet 4.6。go-code 的得分明显高于另外两个仓库](../../assets/images/uber-swe-benchmark/12-body-2133334024848539649.jpg)

**token 价格无法预测每道任务的成本**

图 8 按每道任务的成本列出 go-code 上的模型，并在旁边列出它们的标价。按 token 价格排序和按每道任务成本排序，大体顺序是一致的（Spearman 等级相关系数为 0.73），但 token 价格相同的模型，成本却相去甚远。

![图表，图注「Figure 8: go-code models ordered by cost per task. Prices per million tokens. Input tokens include cache reads.」（图 8：按每道任务成本排序的 go-code 模型。价格为每百万 token。输入 token 包含缓存读取）。从左到右依次为 token 价格（每百万 token 的输入/输出价，首价为最低推理强度）、每道 go-code 任务的成本（首次运行，最低强度）、go-code 得分 S（平均质量取自 0.50）和每道任务耗时（平均分钟数，柱条上限为 35）。左侧价格与右侧成本之间用连线相连，突出几组对比。下方三组对比：1.40 美元对 0.20 美元，Sonnet 5 对 Sonnet 5.5，价格同为每百万 2 美元/10 美元，Sonnet 5.5 得分 0.625 对 0.538，耗时 2.5 分钟对 7.7 分钟；3.10 美元对 1.62 美元，GPT-6.3 Astra 对 Fable 5.2，价格同为每百万 8 美元/40 美元，得分 0.751 对 0.745，在区间内持平，耗时 14.6 分钟对 12.2 分钟；2.54 美元对 0.71 美元，Kimi K3 对 Opus 5.5，价格相近，Kimi K3 得分 0.654 对 0.716，耗时 22.6 分钟对 5.1 分钟](../../assets/images/uber-swe-benchmark/13-body-2133334127726514176.jpg)

**推理强度**

图 6 中的前沿混合了不同的模型和强度级别。图 9 固定模型，展示来自三家厂商的三个模型在不同强度级别下的得分、成本和耗时。

![三幅折线图「REASONING EFFORT ON GO-CODE: SCORE, COST AND TIME BY LEVEL」（go-code 上的推理强度：各级别的得分、成本和耗时），图注「Figure 9: Score, cost, and minutes per task by reasoning effort for Opus 5.5, GPT-6.3 Astra, and GLM 5.3-flash on go-code.」（图 9：Opus 5.5、GPT-6.3 Astra 和 GLM 5.3-flash 在 go-code 上按推理强度划分的得分、成本和每道任务分钟数）。横轴为 low、medium、high、xhigh、max。左图综合得分 S：三个模型从 low 到 medium 都明显上升，之后 Opus 5.5 和 GPT-6.3 Astra 继续缓慢上升。中图每道任务成本（对数）：随强度升高而上升，Opus 5.5 在 max 时急剧上升。右图每道任务分钟数：Opus 5.5 在 max 时升至约 23 分钟，GLM 5.3-flash 在 medium 达到峰值约 21 分钟后在 high 回落](../../assets/images/uber-swe-benchmark/14-body-2133334220298977280.jpg)

- **Opus 5.5.** 从 low 到 medium，得分提高 0.059，每道任务多花 0.33 美元，耗时增加不到一分钟。从 medium 到 max，得分提高 0.037，成本却是原来的 6.8 倍，耗时 4.5 倍，输出 token 8.4 倍。
- **GPT-6.3 Astra.** max 得分最高，为 0.764。它的成本是 high 的 2.1 倍，而 high 的得分为 0.751。
- **GLM 5.3-flash.** 从 low 到 medium，得分提高 0.047，成本增加 0.04 美元。high 的得分与 medium 相同，成本也相同。

在 ±0.035 的置信区间下，GPT-6.3 Astra 和 GLM 5.3-flash 在 medium 强度以上的差异可能只是噪声。Opus 5.5 在 medium 强度下的得分比其最佳设置低 0.037，两者都在彼此的置信区间之内，而成本只有后者的七分之一。

## 我们今天如何使用这个基准

目前，我们把这个基准用于：

- <strong>模型指导。</strong>我们内部的模型指导页面借助 UberBench，为不同使用场景推荐最合适的模型。
- <strong>访问权限决策。</strong>在为不同工具制定访问策略时，会考虑成本等因素。
- <strong>成本评审。</strong>基准测得的每道任务成本，会纳入我们定期的 AI 成本评审。

## 下一步

接下来，我们计划开展：

- <strong>托管 Agent 任务。</strong>我们正在把 Minion 的拉取请求加入任务集，这样就可以在与 Minion 和其他托管 Agent 相似的任务上，为它们做出模型选择，作为它们目前所做 A/B 测试的补充。
- <strong>方案加代码。</strong>我们正在为方案评估加入更多的方案撰写模型和编码模型。
- <strong>评判。</strong>我们正在根据每个拉取请求的评审讨论串，为每道任务构建专属评分细则，以取代四项通用评分项；并用评审团取代单一的 Claude 评审。
- <strong>新入围者。</strong>我们正在测试四款产品是否适合我们的软件工厂，每款都用同样的方式打分。

## 结论

在 Uber，模型选择如今是一项按任务类型分别做出的、有据可依的工程决策。随着托管 Agent 承担软件生命周期中越来越多的环节，每个 Agent 都会获得一个由其自身工作单元构建的基准，并运行处于该工作前沿上的模型。UberBench 为代码生成任务提供了这样一个基准，它由我们自己合并的拉取请求构建，并按照工程师在评审中采用的标准来评判。我们会把同样的方法推广到生命周期的其他阶段。

## 致谢

<em>Anthropic® 是 Anthropic PBC 的注册商标。Claude Code™ 和 Claude® 是 Anthropic, PBC 的商标。</em>

<em>Cursor® 是 Anysphere, Inc. 的注册商标。</em>

<em>Google Gemini® 是 Google LLC 的注册商标。</em>

<em>Kubernetes® 及其标志是 The Linux Foundation® 在美国和其他国家的注册商标。使用这些标志并不意味着获得 The Linux Foundation 的认可。</em>

<em>Moderne.ai™ 是 Moderne, Inc. 的商标。所有其他产品名称、标志和品牌均为其各自所有者的财产。</em>

<em>Microsoft 是 Microsoft 集团公司的注册商标。</em>

<em>OpenCode™ 是 Anomaly Innovations, Inc. 的商标。</em>

<em>OpenAI®、OpenAI Codex™ 及其标志是 OpenAI® 的注册商标。</em>

<em>xAI™ 是 SpaceXAI LLC 的商标。</em>
