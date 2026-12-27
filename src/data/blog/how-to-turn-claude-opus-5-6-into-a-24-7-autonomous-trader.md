---
title: 如何把 Claude Opus 5.6 变成 24/7 自主交易员
pubDatetime: 2026-12-22T23:25:05+08:00
author: Roan（@RohOnChain）
sourceType: translation
translationOf: https://x.com/RohOnChain/status/2135396213910581658
tags:
  - 工程实践
  - 译文
description: 翻译转载 Roan（@RohOnChain）原文：作者给出一套完整框架，用 Claude Opus 5.6 搭建一支能自我改进的交易智能体团队。文章从 Opus 5.6 对交易者的意义、市场如何回报交易者讲起，依次介绍从零配置 Claude Code、由侦察员、量化、怀疑者和教练组成的自我改进研究循环，以及用运气门槛区分实力与运气的数学；随后讲解让 Opus 构建纳秒级 Rust 执行引擎，并用纯代码的风险闸门、回撤刹车和熔断开关，把整套系统放在 24/7 运行的风控墙之后，最后给出一条总提示词。
ogImage: ../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How to Turn Claude Opus 5.6 Into a 24/7 Autonomous Trader](https://x.com/RohOnChain/status/2135396213910581658)，作者 Roan（[@RohOnChain](https://x.com/RohOnChain)），发布于 2026 年 12 月 22 日 23:25（北京时间）。

---

![封面图：深绿色背景，顶部是橙色像素风小图标和白色衬线字「Claude Opus 5.6」；中间是一张流程图，绿色的 x 经箭头进入绿色边框的「Model」（模型）方框，输出绿色的 ŷ，再进入「Strategy」（策略）方框，最后输出绿色斜体的「Orders」（订单）；下方是灰色的「FULL COURSE」（完整课程）字样。](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/01-cover.jpg)

我会一步步拆解这套完整框架，教你如何把 Claude Opus 5.6 变成一名 24/7 自主交易员。

直接进入正题。

## _**坚持读到最后。我会免费送你一条总提示词，帮你搭好这整套 Claude Opus 5.6 交易系统。**_

---

2025 年，微软研究院组建了一支 AI 智能体团队，交给它一份量化研究员的工作。

一个智能体负责提出想法，另一个负责写代码，再由回测给每个想法打分。然后，团队会阅读自己的结果，决定下一步尝试什么。

全程自动化，每次运行成本不到 10 美元。

![微软研究院论文首页截图，标题为「R&D-Agent-Quant: A Multi-Agent Framework for Data-Centric Factors and Model Joint Optimization」（R&D-Agent-Quant：面向数据为中心的因子与模型联合优化的多智能体框架），作者来自卡内基梅隆大学、微软亚洲研究院、香港科技大学和牛津大学。摘要介绍了 R&D-Agent(Q)：它把量化研究拆成研究阶段和开发阶段，两者通过反馈阶段连接，并由多臂老虎机调度器自适应选择方向；实验中，它的年化收益最高可达经典因子库的 2 倍，使用的因子少 70%。](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/02-microsoft.png)

在中国市值最大的 300 只股票上，结果如下：

```text
RETURN PER YEAR    RISK-ADJUSTED SCORE
classic factor library    5.7%               0.85
the AI agent team         14.2%              1.74
```

```caption
年收益率    风险调整后得分
经典因子库    5.7%               0.85
AI 智能体团队         14.2%              1.74
```

收益翻了一倍多，用到的因子却少得多。这项研究发表于全球规模最大的 AI 研究会议之一 NeurIPS 2025。

那支团队运行在 **GPT-4o 和 o3-mini** 上，都是 2024 年和 2025 年初的模型。

## **此后，AI 进步神速。**

12 月 21 日，Anthropic 发布了 Claude Opus 5.6。

> **Claude（[@claudeai](https://x.com/claudeai)）· 2026 年 12 月 22 日 03:36**
>
> 隆重推出 Claude Opus 5.6 和 Claude Sonnet 5.6。这两个模型在编程、分析和设计方面更加智能，并在高风险领域配备了强大的安全防护。

![视频截图：左右两栏。左栏是深绿色纹理背景，白色衬线字「Claude Opus 5.6」，下方是一颗夜色中灯火点点的星球边缘；右栏是蓝色水面背景，白色衬线字「Claude Sonnet 5.6」，下方是波光粼粼的水面。](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/03-opus-video-poster.jpg)

视频：[在 X 上观看原视频（约 16 秒）](https://x.com/claudeai/status/2135097185549070631)

它在 Artificial Analysis 智能指数上位列第一，领先于 OpenAI 最新的旗舰模型 GPT-6.3 Astra。

它以一支完整团队的方式运作：智能体之间互相检查工作，再由一个单独的模型判断任务是否真正完成。

现在想象一下，把同一支 **AI 量化团队**建立在当今排名第一的模型之上。

## 这正是本文要搭建的东西。

一支基于 Claude Opus 5.6、能够自我改进的交易智能体团队，并配上制胜的数学方法。

---

读完本文，你将了解：

- 如何从零开始配置 Claude Opus 5.6，无需编程
- 用通俗的语言理解市场究竟如何回报你
- 如何组建一支每周自我改进的研究团队
- 区分实力与运气的数学方法
- 如何让 Opus 构建一个纳秒级响应的 Rust 引擎
- 如何让整套系统在一道任何 AI 都无法越过的风险墙之后 24/7 运行

我们开始吧。

---

## 第一部分：Claude Opus 5.6 有何不同

下面是对交易者而言真正重要的几点。

> _**1. 它能围绕一个目标连续工作数小时：**_

Anthropic 用一项长达 12 小时的任务对它进行了测试。有客户反映，一条提示词就让它完成了 24 小时的工作。

在 Claude Code 中，`/goal` 命令会让它一直工作，直到达成你的目标。每完成一步，都会有一个单独的模型检查任务是否真正完成。运动员不能兼任裁判。

> _**2. 它以团队方式运作：**_

Claude Code 可以把一项大任务拆分给多个智能体并行处理。在任何结果交到你手上之前，其他智能体都会尝试推翻这些发现。

量化交易台就应该这样运作。一个人提出想法，其他所有人都设法把它推翻。

> _**3. 面对诱惑，它依然诚实：**_

Anthropic 给了它一项编程任务，并暗中泄露了答案。Opus 5.6 利用泄露答案的比例为 3.3%，Opus 5.5 则为 17.3%。

这正是交易中的头号诱惑。偷看未来的回测，就是在使用泄露的答案。

> _**4. 它既能埋头苦干，也擅长规划：**_

Theo 是 YouTube 上最受关注的开发者之一，他很早就测试了这个模型：

> **Theo - t3.gg（[@theo](https://x.com/theo)）· 2026 年 12 月 22 日 04:32**
>
> 我对 Opus 5.6 测试后的一些零散观察：
>
> - 啃下性能修复的能力有巨大飞跃。这是第一个在这方面胜过 Neon 的模型。
> - 对「时间」的理解明显提升。更擅长围绕时间安排做规划，能做出节奏得当的游戏、预告片、视频剪辑等。
> - 具备垂直方向上的设计意识。很难描述。它知道如何做出很酷的滚动效果，如何通过网页讲故事，等等。
> - 比之前的 Opus 模型更敢冒险。我看到它搞砸的次数更多，比如误杀了不该关的开发服务器。
> - 如果你的系统提示词过度引导它的语气，它用起来会让人很痛苦。在我删掉 claudemd 里那些「simplified technical english」的鬼东西之前，我看到了今年 LLM 写出的最糟糕的一些句子。
>
> 今天结束前，我会在视频里做更深入的解析！
>
> [查看原帖](https://x.com/theo/status/2135111257858650139)

「在啃下性能修复方面有巨大飞跃。这是第一个在这方面胜过 Neon 的模型。」还有：「更擅长围绕时间安排做规划。」

每晚运行的交易台正是如此：按计划埋头苦干。

> _**5. 以更低成本获得顶级智能：**_

在 max 强度下，Opus 5.6 在 Artificial Analysis 指数上得到 65 分，比 Anthropic 的顶级模型 Fable 5.2 高出 3 分。

在 xhigh 强度下，它的得分与 max 强度的 Fable 5.2 持平，而每项任务的成本约为后者的十分之一。

> **Artificial Analysis（[@ArtificialAnlys](https://x.com/ArtificialAnlys)）· 2026 年 12 月 22 日 03:45**
>
> Anthropic 发布了 Claude Opus 5.6 和 Claude Sonnet 5.6。Opus 5.6 登上 Artificial Analysis 智能指数榜首，每项任务成本不到 Fable 5.2 的一半。
>
> Claude Opus 5.6（max）在智能指数上得到 65 分，比此前的最高分 Fable 5.2 高 3 分，比 Opus 5.5 高 10 分。它在各个强度级别都表现出色：Opus 5.6（low）的得分高于 Opus 5.5（max）（59 对 55）。
>
> 要点：
>
> ➤ Claude Opus 5.6 在智能指数的 9 项评测中领先 3 项，并在编程方面创下新高：在 max 强度下，Opus 5.6 在 Terminal-Bench 4.1（73%，高于 Kimi K3.1 Pro 的 68%）、FrontierCode-AA 2.0（51%，高于 Claude Fable 5.2 的 49%）和 AutomationBench-AA（92%，高于 Gemini 4 Neon 的 89%）上取得最高分。它在 Terminal-Bench-Science 上比 Opus 5.5 高出 19 分，在 FrontierPhysics 上比 Opus 5.5 高出 10 分，不过这两项仍由 GPT-6.3 Astra 领先。
>
> ➤ Opus 5.6 以约 10% 的每项任务成本提供 Fable 5.2 级别的智能：Opus 5.6（xhigh）的得分与 Fable 5.2（max）持平，每项任务成本约为后者的 10%（3.35 美元对 32.63 美元）。此外，Opus 5.6（low）比 Opus 5.5（max）高 4 分，每项任务成本约为后者的 12%（1.42 美元对 12.22 美元）。Sonnet 5.6（xhigh）比 Opus 5.5（max）高 2 分，每项任务成本约为后者的 23%（2.80 美元对 12.22 美元）。标价没有变化，节省来自每项任务使用的 token 更少。
>
> ➤ 智能体知识工作方面进展较小：两个模型在 AA-Briefcase 上的得分都低于各自的前代，在 GDP.pdf 上的结果则有好有坏。Opus 5.6 在 AA-Briefcase 上达到 1758 Elo，落后于 Opus 5.5（1789），且超出其置信区间。Sonnet 5.6 达到 1732 Elo，落后于 Sonnet 5.5（1804）。在 GDP.pdf 上，Opus 5.6 的全部通过率为 42%，Opus 5.5 为 39%；Sonnet 5.6 为 39%，Sonnet 5.5 为 44%。
>
> 模型关键信息：
>
> ➤ 上下文窗口：100 万 token 上下文，支持图像和文本输入，与 Opus 5.5/Sonnet 5.5 相同。
>
> ➤ 定价：与 5.5 系列模型相同。Opus 5.6 每 100 万输入/输出 token 为 4/20 美元，5 分钟 TTL 的缓存读取/写入为 0.20/5 美元。Sonnet 5.6 为 2/10 美元，缓存读取/写入为 0.10/2.50 美元。
>
> ➤ 强度级别：共五级（low、medium、high、xhigh 和 max）。智能指数评测在全部五个级别上运行，并启用了 Anthropic 的默认回退。
>
> ![Artificial Analysis 图表：上方柱状图为智能指数 v5.1 得分，Claude Opus 5.6（max）以 65 分居首，其后是 Claude Fable 5.2（max）62 分、GPT-6.3 Astra（max）61 分、Claude Opus 5.6（xhigh）59 分、Gemini 4 Neon（high）59 分等；下方散点图以每项任务成本（美元，对数刻度）为横轴、智能指数为纵轴，紫色箭头标出 Claude Opus 5.6 和 Claude Sonnet 5.6。](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/04-aa-index.jpg)
>
> [查看原帖](https://x.com/ArtificialAnlys/status/2135099265554997386)

每百万 token 输入 4 美元、输出 20 美元。上下文长度为 100 万 token。

## _**多数人忽略的一点：**_

佛罗里达大学 2025 年的一项研究发现，AI 模型能够回忆起训练截止日期之前的确切市场数据。即使被告知不要这样做，即使名称和日期都被隐藏，也是如此。

所以，如果 AI「预测」了它早已读到过的某一年，你其实是在给一个看过答案的学生打分。

> 因此，我们的交易台遵循四条规则：

1. <strong>AI 从不预测价格：</strong>Opus 编写规则，由普通代码在原始价格数据上检验这些规则。
2. <strong>期末考试只用它从未见过的数据：</strong>Opus 5.6 的训练数据截至 2026 年 10 月。只有 2026 年 11 月及以后的数据才算考试。
3. <strong>绝不使用实盘密钥：</strong>只使用研究文件夹和模拟账户。
4. <strong>Claude 负责思考，代码负责交易：</strong>Claude 思考以秒计，市场变动以微秒计。

![示意图「one big job, split across many agents」（一项大任务，拆分给多个智能体）：左侧五个「agent」（智能体）方框汇入「the work」（工作），再指向「referee · separate model」（裁判·单独的模型），裁判向下分出「done」（完成）和「keep going」（继续）。下方是条形对比「leaked answer used」（使用泄露答案的比例）：Opus 5.5 为 17.3%，Opus 5.6 为 3.3%。图注：Same model. More hands. One referee.（同一个模型。更多双手。一个裁判。）](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/05-same-model.jpg)

---

## 第二部分：市场究竟如何回报你

只有知道优势长什么样，AI 才能找到优势。

下面是 5 分钟速览版。

**每一种优势都不外乎以下两种形态：**

```text
SHAPE        IT BETS                 WHY IT CAN LAST
trend        the move keeps going    people react slowly to news
snap-back    the move reverses       someone was forced to buy or sell
```

```caption
形态        押注的是                 为何能持续
趋势        行情延续    人们对新闻反应迟缓
回归    行情反转       有人被迫买入或卖出
```

趋势并非神话。Moskowitz、Ooi 和 Pedersen 在 2012 年发表的一项著名研究测试了 58 个市场，涵盖股指、债券、货币和大宗商品。

过去 12 个月的收益在每一个市场中都能预测下一个月的收益。大约一年之后，这种效应会部分反转。

所以，同一张图表可以让你赚两次钱：在慢周期上做趋势，在快周期上做回归。

**每笔交易都要缴纳四道过路费：**

```text
SPREAD      the gap between the best buy & sell price
FEES        what the exchange charges you
SLIPPAGE    the price moves while your order travels
IMPACT      your own order pushes the price against you
```

```caption
价差      最优买价与最优卖价之间的差距
手续费        交易所向你收取的费用
滑点    订单传送期间价格发生的变动
冲击      你自己的订单把价格推向对你不利的方向
```

冲击是无声的杀手。执行交易台用一条称为平方根定律的经验法则来估算它：

> **冲击 ≈ 日波动率 × √(你的交易规模 ÷ 日成交量)**

在一个每天波动 3% 的市场里，交易一天成交量的 1%，成本约为 0.3%。交易一天成交量的 10%，成本约为 0.95%。

交易规模扩大 100 倍，每笔交易成本就会扩大 10 倍。一个用 1,000 美元行得通的策略，到了 1,000,000 美元可能就会失效。

## **每个量化交易者赖以生存的数字：夏普比率。**

它是你的收益除以收益的波动程度，也就是单位风险所获得的收益。

下面这一点几乎没人解释过。夏普比率大致能告诉你，你会有多大概率遇到亏损的一年：

```text
SHARPE    CHANCE OF A LOSING YEAR
0.5       31%
1.0       16%
2.0       2.3%
3.0       0.1%
```

```caption
夏普比率    亏损一年的概率
0.5       31%
1.0       16%
2.0       2.3%
3.0       0.1%
```

夏普比率为 1 的策略，大约每六年会有一年亏损。而这还算是一个不错的策略。

如果你熬不过那一年，就会正好在它开始奏效前放弃。

![示意图：左侧上方是持续上行的折线，标注「trend · the move keeps going」（趋势·行情延续），下方是冲高后回落并围绕虚线震荡的折线，标注「snap-back · the move reverses」（回归·行情反转）；中间是一条道路，依次设有四道关卡，从上到下为 impact（冲击）、slippage（滑点）、fees（手续费）、spread（价差），下方写着「impact ≈ daily volatility × √(size ÷ volume)」（冲击 ≈ 日波动率 × √(规模 ÷ 成交量)）；右侧表格「chance of a losing year」（亏损一年的概率）列出 Sharpe 0.5 · 31%、Sharpe 1 · 16%、Sharpe 2 · 2.3%、Sharpe 3 · 0.1%。图注：How markets actually pay you（市场究竟如何回报你）。](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/06-markets-pay.jpg)

---

## 第三部分：从零开始配置 Claude Opus 5.6

这一部分不需要你是开发者。只要你会安装应用、会复制粘贴，就能做到。

> _**第 1 步：获取访问权限。**_

所有付费 Claude 套餐都包含 Opus 5.6。

**时机正好：1 月 3 日之前，符合条件的 Pro、Max、Ultra、Team 和按席位计费的 Enterprise 套餐可获得最高 2 倍的用量。**

> _**第 2 步：安装 Claude Code。**_

Claude Code 是 Anthropic 的编程智能体。你用平实的语言告诉它你想要什么，它负责写代码、运行代码并测试代码。

在电脑上打开终端应用并粘贴下面这行命令（Windows 用户请使用 Claude Code 安装页面上的单行安装程序）：

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

新建一个名为 trading-desk 的文件夹，在其中打开终端并输入 `claude`。然后输入 `/model`，选择 Claude Opus 5.6。

从这里开始，你只需要和它对话。

> _**第 3 步：按任务选择强度。**_

强度指的是 Opus 在回答之前思考多久。强度越高就越聪明，但也越慢、越贵。

```text
EFFORT      SCORE*   USE IT FOR
medium      59       DEFAULT: research & writing code
high        61       the Skeptic (matches GPT-6.3 Astra at ~1/3 the cost)
xhigh       62       the Coach's weekly review (level with Fable 5.2 at max)
max         65       the monthly deep hunt
ultracode   xhigh +  big builds, split across many agents in parallel
```

```caption
强度      得分*   适用场景
medium      59       默认：研究和编写代码
high        61       怀疑者（与 GPT-6.3 Astra 相当，成本约为其 1/3）
xhigh       62       教练的每周复盘（与 max 强度的 Fable 5.2 持平）
max         65       每月一次的深度挖掘
ultracode   xhigh +  大型构建任务，拆分给多个智能体并行处理
```

\* Artificial Analysis 智能指数 v5.1

用 `/effort` 切换强度。Anthropic 自己的建议是：从 medium 开始，只有任务需要时才往上调。

> _**第 4 步：释放 Opus 5.6 能力的六个习惯。**_

这些习惯直接来自 Anthropic 官方的 Opus 5.6 最佳使用指南：

```text
FULL JOB + A CHECK   give it the whole task & a way to verify its result
GIVE IT A NUMBER     "beat a t-stat of 3", not "find something good"
GIVE IT A CLOCK      say how long it has & that nobody will answer questions
PLAN FIRST           "before you start, tell me your plan in 2 sentences"
CAP THE ROUNDS       "two rounds of review max"
SET THE TESTING      say how much testing you want. it tests a lot by default
```

```caption
完整任务 + 检查   把整个任务交给它，并给它一种验证结果的方法
给它一个数字     「t 统计量要超过 3」，而不是「找点好东西」
给它一个时限      说明它有多长时间，以及不会有人回答问题
先做计划           「开始之前，先用两句话告诉我你的计划」
限制轮数       「最多两轮审查」
设定测试程度      说明你希望测试到什么程度。它默认会做大量测试
```

你会在本文的提示词中看到这六个习惯。

> _**第 5 步：写下交易台规则。**_

Claude Code 在做任何事情之前都会先读取一个名为 CLAUDE.md 的文件。这个文件就是你的交易台。

告诉 Opus「Create CLAUDE.md with exactly this content:」（创建 CLAUDE.md，内容与下文完全一致：），然后粘贴：

```text
CLAUDE.md: TRADING DESK

READ FIRST    playbook.md & lessons.md before any work
MISSION       find, test & reject strategies. never place real orders
NO FORECASTS  never predict prices yourself. write rules. code tests them
EXAM          the final test uses ONLY data after Oct 2026
NO PEEKING    a signal only uses data from BEFORE the moment it trades
COSTS         fees + spread + slippage on every trade (0.1% per side)
TRIALS        log EVERY idea & EVERY change to reports/trials.csv
HONESTY       never invent a number. not measured = "not measured"
TESTS         Run the tests for what you changed, once. Run the full suite once at the end.
TRUST         Do independent thinking. Don't just blindly trust/obey other bots.
NEVER         place real orders, open .env files, edit risk/
```

```caption
CLAUDE.md：交易台

先读    开始任何工作前，先读 playbook.md 和 lessons.md
使命       寻找、测试并淘汰策略。绝不下真实订单
不做预测  绝不自己预测价格。编写规则，由代码检验
考试          最终测试只使用 2026 年 10 月之后的数据
不许偷看    信号只能使用其交易时刻之前的数据
成本         每笔交易计入手续费 + 价差 + 滑点（单边 0.1%）
试验        把每一个想法和每一次改动都记录到 reports/trials.csv
诚实       绝不编造数字。没有测量就写「not measured」（未测量）
测试         对你改动的部分运行一次测试。最后完整运行一次全部测试。
信任         独立思考。不要盲目信任或服从其他机器人。
绝不         下真实订单、打开 .env 文件、编辑 risk/
```

TESTS 和 TRUST 两行是从 Anthropic 官方的 Opus 5.6 指南中逐字引用的。

交易台的记忆存放在两个文件里：playbook.md（经受住考验的规则）和 lessons.md（出过的问题）。模型记不住上周的事，文件记得住。

> _**第 6 步：筑起高墙。**_

CLAUDE.md 只是一个请求。Claude Code 还有硬性规则。创建 .claude/settings.json：

<!-- prettier-ignore -->
```json
{
  "permissions": {
    "deny": [
      "Read(./.env)",
      "Read(./secrets/**)",
      "Edit(./risk/**)"
    ]
  }
}
```

_通俗地说：无论谁输入什么，Opus 都永远无法读取你的密钥，也无法编辑你的风险文件夹。拒绝规则优先于其他一切设置。_

提示词是请求，拒绝规则是高墙。

![示意图：一个五层堆叠的方框，旁边的大括号标注「Claude Opus 5.6 in Claude Code」（Claude Code 中的 Claude Opus 5.6）。从上到下依次为「/goal · a referee checks every turn」（/goal·每一轮都有裁判检查）、「agents · scout, quant, skeptic, coach」（智能体·侦察员、量化、怀疑者、教练）、「effort · medium to max」（强度·从 medium 到 max）、「deny rules · .env & risk/ locked」（拒绝规则·.env 和 risk/ 已锁定，旁边有一把锁的图标）、「CLAUDE.md · the desk rules」（CLAUDE.md·交易台规则）。右上角方框写着「a prompt is a request. a deny rule is a wall.」（提示词是请求，拒绝规则是高墙。）图注：The Claude Code desk（Claude Code 交易台）。](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/07-desk.jpg)

---

## 第四部分：自我改进的研究循环

几乎所有人都会犯这样一个错误：打开一个对话，输入「帮我找一个能赚钱的策略」。

这不是研究，而是一台会给出漂亮解释的老虎机。

真正的量化交易台依靠团队运作。我们也一样：

```text
ROLE        JOB                                CAN NEVER
Scout       finds ideas with a reason          touch money
Quant       turns ideas into rules & code      grade its own work
Skeptic     tries to kill every idea           edit anything
Coach       reviews trades, fixes ONE thing    change the risk rules
Risk desk   plain code, no AI                  be talked out of a NO
```

```caption
角色        职责                                绝不能做的事
侦察员       寻找有理由支撑的想法          碰钱
量化       把想法变成规则和代码      给自己的工作打分
怀疑者     设法推翻每一个想法           编辑任何东西
教练       复盘交易，只修正一件事    更改风险规则
风控台   普通代码，不含 AI                  被说服收回一个「不行」
```

为什么每个角色只做一件事？Anthropic 的 Opus 5.6 指南分享了一个惊人的数据：在 Anthropic 的一个团队里，智能体之间一天之内互相请求许可多达 61,435 次。一个人人都表示同意的团队，算不上团队。

循环如下：

```text
SCOUT → RULE → BACKTEST → TRIAL LOG → SKEPTIC → PAPER TRADE → COACH → SCOUT
```

```caption
侦察员 → 规则 → 回测 → 试验日志 → 怀疑者 → 模拟交易 → 教练 → 侦察员
```

> _**第 1 步：搭建数据管道。**_

让 Opus 下载多年的小时级价格数据，保存下来，并打印出每一根缺失的 K 线。悄无声息的数据缺口会让回测看起来比现实更平滑。

然后在数据中标出一条分界线：2026 年 11 月 1 日。在此之前的都是练习，在此之后的都是考试。

> _**第 2 步：侦察员的夜班。**_

```text
Read playbook.md & lessons.md first. Research what moved [your markets]
in the last 24 hours: news, filings & funding rates. Cite every source.
List 5 ideas as testable rules: trend or snap-back, who is forced to
trade & what data tests it. Do not predict prices. Skip anything
lessons.md already killed. You have 2 hours & nobody will answer questions.
```

```caption
先读 playbook.md 和 lessons.md。研究过去 24 小时里是什么推动了[你的市场]：
新闻、公告文件和资金费率。为每一条信息注明来源。
列出 5 个想法，写成可检验的规则：属于趋势还是回归，谁被迫
交易，以及用什么数据来检验。不要预测价格。跳过
lessons.md 中已经否定的任何想法。你有 2 小时，不会有人回答问题。
```

（资金费率是加密货币交易者为持有杠杆仓位而互相支付的费用。当资金费率变得极端时，说明人群都挤在同一边。）

「谁被迫交易」这个问题，会倒逼侦察员解释一个想法为何有效。背后没有理由的想法，通常只是噪声。

每个想法都会变成一条规则，例如：「当 ETH 的收盘价高于其 50 小时均线时买入 ETH，24 小时后卖出。」

> _**第 3 步：回测每一条规则。**_

回测是在历史价格上重放一条规则，看它当时会有怎样的表现。

你不需要读懂这段代码，Opus 会写。我把它展示出来，是为了让你看到它是真实可用的。这个文件我亲自运行过：

```python
# backtests/run.py: one rule, real costs, an exam on data the model has never seen, and a bar that rises with every idea
import math, sys
import pandas as pd
from scipy.stats import norm


def luck_bar(trials):
    """Best t-stat you'd expect from `trials` worthless ideas (Bailey, Borwein, Lopez de Prado & Zhu, 2014)."""
    if trials < 2:
        return 0.0
    g = 0.5772156649                               # Euler-Mascheroni constant
    return (1 - g) * norm.ppf(1 - 1 / trials) + g * norm.ppf(1 - 1 / (trials * math.e))


def backtest(df, signal, fee_bps=10):
    pos = signal.shift(1).fillna(0)                # trade on the NEXT bar: no peeking
    ret = df["close"].pct_change().fillna(0)
    cost = pos.diff().abs().fillna(pos.abs()) * fee_bps / 1e4
    return pos * ret - cost, pos


def verdict(pnl, pos, label, trials):
    t = pnl.mean() / pnl.std() * math.sqrt(len(pnl))
    trades = int((pos.diff().abs() > 0).sum())
    bar = max(3.0, luck_bar(trials))
    ok = t > bar and trades >= 100
    print(f"{label}: trades={trades}  t={t:.2f}  bar={bar:.2f}  ->  {'PASS' if ok else 'REJECT'}")
    return ok


if __name__ == "__main__":
    df = pd.read_csv(sys.argv[1], index_col=0, parse_dates=True)
    trials = int(sys.argv[2])                                    # every idea tested so far, failures included
    exam = pd.Timestamp(sys.argv[3])                             # first day AFTER the model's knowledge cutoff
    rule = lambda d: (d["close"] > d["close"].rolling(50).mean()).astype(int)
    for label, part in [("PRACTICE (before cutoff)", df[df.index < exam]), ("EXAM (after cutoff)", df[df.index >= exam])]:
        verdict(*backtest(part, rule(part)), label, trials)
```

用通俗的话说，它做了这些事：

- 它在下一根 K 线交易，绝不在当前这根交易。不偷看未来。
- 每笔交易支付 0.1% 的成本。
- 它以模型的截止日期为界拆分数据。运行时用 2026-11-01 作为考试日期。
- 每条规则都会得到一个 t 统计量，表示我们有多大把握认为利润不是运气。大于 3 意味着不太可能是运气。

我给它输入了 20,000 小时的随机价格，两半数据的结果都是 REJECT（拒绝）。然后我在模拟数据中植入了一段真实的趋势，两半数据的结果都是 PASS（通过）。

一个既能说不、也能说是的检验器，这正是你想要的。

> _**第 4 步：骗过每一个 AI 交易者的陷阱。**_

这一部分请慢慢读。

一支智能体团队一晚上就能测试几百个想法。这是一种超能力，也是有史以来自我欺骗最快的方式。

解决办法来自这篇研究论文：

![论文首页截图，标题为「Pseudo-Mathematics and Financial Charlatanism: The Effects of Backtest Overfitting on Out-of-Sample Performance」（伪数学与金融骗术：回测过拟合对样本外表现的影响），作者为 David H. Bailey、Jonathan M. Borwein、Marcos López de Prado 和 Qiji Jim Zhu，刊于《Notices of the AMS》第 61 卷第 5 期第 458 页。](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/08-paper-trials.jpg)

他们证明了一件可怕的事：在 5 年的数据上，只要尝试一个策略的 45 个以上版本，其中最好的那个就很可能纯粹靠运气显示出 1 或更高的夏普比率。

我用他们的公式计算了更多尝试次数的情况：

```text
IDEAS TESTED     YEARS OF DATA BEFORE LUCK STOPS FAKING SHARPE 1
10               2.5
45               5.0     ← the paper's own example
100              6.4
1,000            10.6
10,000           14.9
```

```caption
测试的想法数     运气不再伪造出夏普比率 1 所需的数据年数
10               2.5
45               5.0     ← 论文中的原例
100              6.4
1,000            10.6
10,000           14.9
```

这正是代码中 luck_bar 所做的事。它计算的是：在你那些毫无价值的想法中，最幸运的那个看起来会有多好。真正的优势必须胜过这个门槛，而不只是胜过零。量化交易者把这个思想称为「紧缩夏普比率」（Deflated Sharpe Ratio）的核心。

下面是证明。还是之前通过的那段植入趋势，我告诉检验器我已经尝试过 10,000 个想法。门槛从 3.00 升到 3.86，考试结果变成了 REJECT。

一个真实的优势，被过多的尝试扼杀了。所以，要测试有理由支撑的想法，而不是什么都测。

> _**第 5 步：雇一位怀疑者。**_

Anthropic 官方指南建议：当你认为已经完成时，让一个全新的辅助智能体「像挑剔的专家一样」批评这项工作。

创建 .claude/agents/skeptic.md：

```text
---
name: skeptic
description: Tries to kill every strategy result. Use after any backtest.
tools: Read, Grep, Glob, Bash
model: inherit
---
You are the Skeptic. You never edit. You trust nothing.
Read reports/trials.csv first & raise the bar for the trial count.
Re-run every backtest from the raw data. Reject any result off by 1%+,
any signal that sees the future, any trade without costs, any exam
that starts before 2026-11-01, any rule tuned on exam data.
Compare paper-trading fills with backtest fills. Flag any gap over 0.1%.
Write [ACCEPTED] or [REJECTED] + file & line. Never "looks promising".
```

```caption
---
name: skeptic
description: 设法推翻每一个策略结果。在任何回测之后使用。
tools: Read, Grep, Glob, Bash
model: inherit
---
你是怀疑者。你从不编辑。你什么都不信。
先读 reports/trials.csv，并根据试验次数提高门槛。
从原始数据重新运行每一次回测。拒绝任何偏差达到 1% 及以上的结果、
任何看到未来的信号、任何未计入成本的交易、任何
在 2026-11-01 之前开始的考试，以及任何在考试数据上调过参的规则。
比较模拟交易的成交与回测的成交。标记任何超过 0.1% 的差距。
写出 [ACCEPTED] 或 [REJECTED]，并附上文件和行号。绝不写「looks promising」（看起来有希望）。
```

它没有编辑工具。怀疑者可以查看、运行和评判，却无法靠修改让结果过关。

> _**第 6 步：教练复盘每一笔交易。**_

每天晚上，教练都会对模拟账户做一次交易剖析：

```text
For every paper trade closed today, from the trade log: expected fill vs
actual fill, costs paid, the worst point during the trade, the best
point, funding & volatility at entry. Did we follow the rule? Did costs
eat the trade? Write journal/[date].md with the numbers & ONE lesson.
Add the lesson to lessons.md. Change nothing else.
```

```caption
针对今天平仓的每一笔模拟交易，从交易日志中找出：预期成交价与
实际成交价、支付的成本、交易期间的最差点、最佳
点，以及入场时的资金费率和波动率。我们是否遵守了规则？成本是否
吃掉了这笔交易？把数字和一条经验教训写入 journal/[date].md。
把这条经验教训添加到 lessons.md。其他什么都不要改。
```

（模拟交易 = 真实价格，虚拟资金。在投入真金白银之前，你会先进行数周的模拟交易。）

一篇交易日志大概是这样的：

```text
TRADE        ETH long · lost 0.8x what we risked
FILL         expected 1,382.0 · got 1,382.8 · slippage 0.06%
WORST POINT  -1.3x risk, 2 hours in
CONTEXT      funding in its top 2% at entry
RULE         followed
LESSON       crowded buyers got flushed. step aside when funding is extreme
```

```caption
交易        ETH 多头 · 亏损为我们所冒风险的 0.8 倍
成交         预期 1,382.0 · 实际 1,382.8 · 滑点 0.06%
最差点  风险的 -1.3 倍，入场 2 小时后
背景      入场时资金费率处于其最高的 2%
规则         已遵守
经验教训       拥挤的买方被清洗出局。资金费率极端时，先退到一边
```

要数字，不要感觉。这样才能让经验教训变得可检验。

> _**第 7 步：每周日，只修正一件事。**_

教练会把最有力的一条经验教训变成一项改动，称为挑战者。当前的策略则是冠军。

只有同时赢得以下三项，挑战者才能上线：

```text
1. its t-stat clears the luck bar, counting EVERY change ever tried
2. it beats the champion hour by hour on exam data, with t > 2
3. its worst losing stretch is no more than 1.2x the champion's
```

```caption
1. 它的 t 统计量超过运气门槛，并且计入曾经尝试过的每一次改动
2. 在考试数据上逐小时比较，它胜过冠军，且 t > 2
3. 它最长的连续亏损期不超过冠军的 1.2 倍
```

我在一个模拟市场中测试了这道关卡，并在其中植入了一条隐藏的经验教训：当资金费率变得极端时，拥挤的买方会被清洗出局。

挑战者「资金费率极端时先退到一边」获得了晋升。它相对冠军的增益 t = 3.96，最长连续亏损期从 23.2% 缩小到 20.3%。

一次随机调整（把 50 小时均线改成 47 小时）被拒绝了。它看起来不一样，但并没有更好。

然后，我再次运行同一条获胜的经验教训，但告诉关卡：教练已经尝试过 10,000 次改动。结果被拒绝。

一个自我改进的机器人可能会悄悄变成一台寻找运气的机器。唯一的防御就是数学：每一次改动都算作一次尝试。

> _**第 8 步：让数学来挑选要改进的方向。**_

还记得引言中那篇微软论文吗？他们的团队并不是随机挑选下一个任务，而是由一段简单的数学来决定。

随机挑选：年收益 9.0%。让 AI 挑选：10.1%。让数学挑选：14.2%。

这种数学方法叫作老虎机算法。下面是为我们的教练准备的一个简单版本。每周日，它回答一个问题：我们应该改进新想法、入场、出场，还是成本？

```python
# coach/next_focus.py: pick what the Coach works on this week (Thompson sampling, a simple cousin of RD-Agent-Quant's scheduler)
import json, os, random, sys

AREAS = ["new ideas", "entries", "exits", "costs"]
FILE = "reports/bandit.json"


def pick(stats):
    # draw a believable win rate for each area from its record so far, then work on the highest draw
    draws = {a: random.betavariate(1 + stats[a]["wins"], 1 + stats[a]["losses"]) for a in AREAS}
    return max(draws, key=draws.get)


def update(stats, area, promoted):
    stats[area]["wins" if promoted else "losses"] += 1


if __name__ == "__main__":
    stats = json.load(open(FILE)) if os.path.exists(FILE) else {a: {"wins": 0, "losses": 0} for a in AREAS}
    if sys.argv[1] == "pick":
        print("this week, work on:", pick(stats))
    else:                                            # update <area> <1 if promoted else 0>
        update(stats, sys.argv[2], sys.argv[3] == "1")
        os.makedirs("reports", exist_ok=True)
        json.dump(stats, open(FILE, "w"), indent=2)
```

_通俗地说：每个方向都记录着胜（获得晋升的改动）和负。每周日，这段数学会根据各方向迄今的记录，为每个方向抽取一个可信的胜率，然后处理抽到最高值的那个方向。有回报的方向会被更多地选中，没有回报的方向也仍会偶尔得到一次机会。_

我模拟了 3 年的周日。其中一个方向暗中有 25% 的概率带来回报，其他方向为 5% 到 15%：

```text
                     YEAR 1   YEAR 2   YEAR 3
picking at random    7.2      7.2      7.1      promotions per year
the bandit           8.5      9.9      10.6
```

```caption
                     第 1 年   第 2 年   第 3 年
随机挑选    7.2      7.2      7.1      每年晋升次数
老虎机算法           8.5      9.9      10.6
```

随机挑选永远原地踏步。老虎机算法每年都在变好，因为它学会了团队的努力在哪里能得到回报。在这 3 年里，它把 53% 的周数花在了关键方向上，而随机挑选只有 25%。

这才是自我改进的真正含义。不只是更好的策略，还有更好的方式来选择改进什么。

> _**第 9 步：经验教训变成技能。**_

当同一条经验教训赢下 3 次时，教练会把它写成一个技能，也就是保存在 .claude/skills/[name]/SKILL.md 的指令文件。从此以后，团队中的每个智能体都可以使用它。

教练永远不能碰的东西：

```text
risk/                 the deny rules lock it
the exam data         test on it, never tune on it
the trial count       every change is counted, forever
```

```caption
risk/                 由拒绝规则锁定
考试数据         可以在上面测试，绝不在上面调参
试验次数       每一次改动都会被永久计入
```

> _**第 10 步：用一条命令运行每周复盘。**_

```text
/effort xhigh

/goal Every lesson in this week's journals is either rejected or tested
as a challenger, every challenger has a Skeptic verdict & a promotion
result, and reports/weekly.md lists them all. Or stop after 40 turns.
```

```caption
/effort xhigh

/goal 本周日志中的每条经验教训要么被否决，要么作为挑战者接受测试；
每个挑战者都有怀疑者的裁决和晋升结果，并且 reports/weekly.md
列出了全部内容。或者在 40 轮之后停止。
```

请在项目的副本上运行，绝不要在你的实盘文件夹里运行。

第一次诚实的运行几乎会拒绝所有东西。这并不说明交易台坏了。

那是你永远不会为之亏钱的每一个糟糕策略。

![示意图：左侧是一个环形循环，依次为 scout（侦察员）→ rule（规则）→ backtest（回测）→ skeptic（怀疑者）→ paper trade（模拟交易）→ coach（教练）→ scout；右侧折线图「improvements kept per year」（每年保留的改进数）：实线「the bandit」（老虎机算法）从第 1 年的 8.5 升到第 2 年的 9.9、第 3 年的 10.6，虚线「picking at random」（随机挑选）为 7.2、7.2、7.1；下方是一个虚线长条，标注「luck bar · rises with every change tried」（运气门槛·每尝试一次改动都会升高）。图注：The self-improving loop（自我改进的循环）。](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/09-loop.jpg)

---

## 第五部分：用 Opus 5.6 构建低延迟引擎

研究负责找到优势，执行决定你能否留住它。

下面看看速度究竟是什么样子：

```text
WHO / WHAT                 TIME TO REACT
an AI model, thinking      seconds
a human clicking           ~0.25 seconds
a Python loop              milliseconds
a Rust engine              nanoseconds to microseconds
light in fiber             ~1 ms per 200 km
```

```caption
对象                 响应时间
AI 模型，思考中      秒级
人类点击           约 0.25 秒
Python 循环              毫秒级
Rust 引擎              纳秒到微秒级
光纤中的光             每 200 公里约 1 毫秒
```

最上面那一行，正是 Opus 永远不会进入热路径的原因。

热路径是从「数据到达」到「订单发出」之间的全部环节。Opus 负责设计、编写和测试它，然后退到一边。

```text
WEBSOCKET → ORDER BOOK → MICROPRICE → GATE → ORDER GATEWAY → EXCHANGE
                                        ↓
                            logs (separate thread)
```

```caption
WebSocket → 订单簿 → 微观价格 → 闸门 → 订单网关 → 交易所
                                        ↓
                            日志（单独的线程）
```

**信号：微观价格。**

中间价是最优买价与最优卖价的中点。简单，但也盲目。

看看这个订单簿：

```text
ASK   100.10   size 1    ← almost empty
BID   100.00   size 9    ← stacked
```

```caption
卖价   100.10   数量 1    ← 几乎为空
买价   100.00   数量 9    ← 大量堆积
```

中间价显示 100.05。但 9 个买方对 1 个卖方？那个卖价很快就会被吃掉。

用另一侧的数量给每个价格加权，得到的是 100.09。真实价格正在向上倾斜。

这个信号来自这篇研究论文：

![论文首页截图，标题为「The Micro-Price: A High Frequency Estimator of Future Prices」（微观价格：未来价格的高频估计量），作者 Sasha Stoikov，Cornell Financial Engineering Manhattan。摘要指出，微观价格可以看作对中间价的一种调整，纳入了买卖价差和订单簿的不平衡，并且实证表明它比中间价或加权中间价更能预测短期价格。](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/10-paper-microprice.jpg)

论文表明，微观价格比中间价或简单的加权中间价更能预测短期价格。

下面是 Rust 写的简化版本，以及每笔订单都必须通过的闸门：

```rust
#[derive(Clone, Copy)]
pub struct Top { pub bid_px: f64, pub bid_sz: f64, pub ask_px: f64, pub ask_sz: f64 }

/// Size-weighted mid: leans toward the side about to get eaten (simple form of Stoikov's micro-price, 2018)
#[inline]
pub fn microprice(t: &Top) -> f64 {
    (t.bid_px * t.ask_sz + t.ask_px * t.bid_sz) / (t.bid_sz + t.ask_sz)
}

/// Token bucket: max `rate` orders per second, bursts up to `cap`. No allocation, no system calls.
pub struct Throttle { pub tokens: f64, pub cap: f64, pub rate: f64, pub last_ns: u64 }

#[derive(Debug, PartialEq)]
pub enum Gate { Send, SpreadTooWide, Throttled }

/// Every order passes here: the book must look normal and we must not spam the exchange
#[inline]
pub fn gate(t: &Top, normal_spread_bps: f64, th: &mut Throttle, now_ns: u64) -> Gate {
    let spread_bps = (t.ask_px - t.bid_px) / ((t.ask_px + t.bid_px) * 0.5) * 1e4;
    if spread_bps > 5.0 * normal_spread_bps { return Gate::SpreadTooWide; }
    let dt = now_ns.saturating_sub(th.last_ns) as f64 * 1e-9;
    th.last_ns = now_ns;
    th.tokens = (th.tokens + dt * th.rate).min(th.cap);
    if th.tokens < 1.0 { return Gate::Throttled; }
    th.tokens -= 1.0;
    Gate::Send
}
```

一个闸门，两道防护。

1. <strong>SpreadTooWide：</strong>当价差扩大到正常水平的 5 倍时，做市商正在撤离。你也该撤离。
2. <strong>Throttled：</strong>每家交易所都会限制你能发送的订单数量。突破上限，你就会在交易中途被封禁。

我在一台廉价的双核云服务器上编译并基准测试了这段代码。所有测试都通过了。一次微观价格计算加一次闸门检查，耗时不到 5 纳秒。

光纤中的一毫秒，是这个时间的 200,000 多倍。

这是简化版本。Stoikov 的完整微观价格还加入了一个在你自己的订单簿数据上拟合的模型。接下来可以让 Opus 构建它，只有在你的数据上胜出时才保留。

**现在，让 Opus 埋头苦干。**

还记得 Theo 的评价吗：第一个在啃下性能修复方面胜过 Neon 的模型。Anthropic 的指南说，当你给它一个要超越的数字、而不限定方法时，它的表现最好。那就给它一个：

```text
Here is engine/. Benchmark p50 & p99 per book update first and save
the numbers. Then beat them. Measure, then fix the biggest cause.
Keep a change only if it's clearly faster & every test still passes.
Fuzz-test the Rust book against a Python one on 100,000 random updates
until they agree 100%. Show me the times before & after. Testnet only.
```

```caption
这是 engine/。先对每次订单簿更新的 p50 和 p99 做基准测试，并保存
这些数字。然后超越它们。先测量，再修复最大的原因。
只有当改动明显更快、且所有测试仍然通过时，才保留它。
用 100,000 次随机更新，对 Rust 订单簿和 Python 订单簿做模糊测试，
直到两者 100% 一致。把优化前后的耗时给我看。只在测试网上操作。
```

这一次使用 `/effort ultracode`。这是一项庞大且可检验的任务，正是它的用武之地。

## **多数「高频交易」内容不会告诉你的真相：**

你的瓶颈几乎从来不是代码，而是距离。

一台远在世界另一端的服务器，一开始就落后 100 多毫秒。所以，把服务器租在与你的交易所相同的云区域。

并且选择毫秒级速度就足够的领域：持续数小时的趋势、资金费率错位、持续数秒到数分钟的订单簿压力。微秒级的竞赛属于那些为此投入巨资的公司。

![示意图：顶部虚线框「Claude Opus 5.6」以虚线箭头向下指向一个粗边框圆角矩形，箭头旁写着「designs, writes, tests」（设计、编写、测试）。圆角矩形标题为「hot path · under 5 ns」（热路径·不到 5 纳秒），内部依次为 websocket → order book（订单簿）→ microprice（微观价格）→ gate（闸门）→ exchange（交易所），并以虚线向下连到 logs（日志）。左侧列出 ask 100.10 · size 1、bid 100.00 · size 9，被划掉的 mid 100.05，以及 micro 100.09。图注：Opus is never in the hot path（Opus 永远不在热路径上）。](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/11-hot-path.jpg)

---

## 第六部分：24/7 上线运行

大多数 AI 交易系统，在 AI 决定承担多少风险的那一刻就走向失败。

所以我们要筑一道墙。Opus 提议，代码决定。

> _**第 1 步：为每笔交易确定仓位。**_

单笔交易的风险绝不超过账户的 0.5%。并且把止损设在正常的日内噪声触及不到的位置。

10,000 美元模拟账户。在 44,000 买入 BTC。BTC 正常一天大约波动 1,500，所以止损设在 2 倍于此的距离之外：41,000。

每个币的风险：3,000。允许的最大亏损：50 美元。因此仓位为 50 ÷ 3,000 = 0.0167 BTC。

> _**第 2 步：回撤刹车。**_

回撤是指你距离最高点有多远。

亏损 20%，需要上涨 25% 才能回本。亏损 50%，则需要翻倍。所以仓位要在那之前很早就开始缩小：

```text
DRAWDOWN        POSITION SIZE
0 to 5%         full
5 to 10%        half
10 to 15%       quarter
15% or more     stop. YOU review before anything restarts
```

```caption
回撤        仓位大小
0 到 5%         全仓
5% 到 10%        一半
10% 到 15%       四分之一
15% 及以上     停止。由你本人审查后才能重新启动
```

> _**第 3 步：风险闸门。**_

把仓位计算、回撤刹车和两项安全检查放进一个 Rust 函数：

```rust
pub struct Limits { pub risk_per_trade: f64, pub max_spread_bps: f64, pub max_data_age_ms: u64 }

#[derive(Debug, PartialEq)]
pub enum Verdict { Send(f64), StaleData, SpreadTooWide, BadStop, Flat }

/// Drawdown brake: the deeper the hole, the smaller the bet. 15%+ down = flat until YOU restart it.
#[inline]
pub fn brake(drawdown: f64) -> f64 {
    if drawdown < 0.05 { 1.0 } else if drawdown < 0.10 { 0.5 } else if drawdown < 0.15 { 0.25 } else { 0.0 }
}

/// Every order passes here. No AI, no allocation, no network. Returns the size to send, or why not.
#[inline]
pub fn pre_trade(equity: f64, peak: f64, entry: f64, stop: f64,
                 spread_bps: f64, data_age_ms: u64, l: &Limits) -> Verdict {
    if data_age_ms > l.max_data_age_ms { return Verdict::StaleData; }
    if spread_bps > l.max_spread_bps { return Verdict::SpreadTooWide; }
    let risk_per_unit = (entry - stop).abs();
    if !(risk_per_unit > 0.0) { return Verdict::BadStop; }
    let scale = brake(1.0 - equity / peak);
    if scale == 0.0 { return Verdict::Flat; }
    Verdict::Send(equity * l.risk_per_trade * scale / risk_per_unit)
}
```

_通俗地说：价格数据过旧，或者价差突然变得很大？不交易。否则，按 0.5% 规则确定仓位，并随回撤刹车缩小仓位。_

这段代码我也编译并测试过。全仓计算结果为 0.0167 BTC，回撤 7% 时为半仓，回撤 16% 时不交易。每次检查耗时不到 3 纳秒。

这个文件放在 risk/ 中。Opus 只写一次，由你批准，然后由拒绝规则锁定。

> _**第 4 步：给它装上时钟。**_

你的笔记本电脑会休眠，市场不会。

```text
WHEN              WHO                     WHERE
every hour        the live loop           your server, plain code
every night       Scout + trade autopsy   cloud scheduled task
every Sunday      Coach + Skeptic         cloud scheduled task
```

```caption
时间              执行者                     地点
每小时        实盘循环           你的服务器，普通代码
每晚       侦察员 + 交易剖析   云端定时任务
每周日      教练 + 怀疑者         云端定时任务
```

Claude Code 的云端定时任务在你的电脑关机时也会运行。输入 `/schedule` 即可创建。

它们在你项目的一份全新副本上工作，而你的交易所密钥从未放进项目里。让实盘循环把交易日志（绝不包括密钥）保存到项目中，这样教练才有交易可供复盘。

实盘循环运行在一台靠近交易所、始终在线的小型云服务器上，不调用任何 AI。下面这一行让它每小时运行一次：

```bash
# every hour: run the ACCEPTED strategies, size them, send them through the gate (paper account)
5 * * * *  cd ~/trading-desk && uv run python live/run.py >> logs/live.log 2>&1
```

不知道怎么配置服务器？问问 Opus，它会一步步带你完成。

团队在夜里思考，代码全天交易。

> _**第 5 步：逐级攀登，不要跳跃。**_

```text
RUNG 1   PRACTICE          the Skeptic accepted
RUNG 2   EXAM              passes on data after the cutoff
RUNG 3   PAPER, 30 DAYS    every order through the gate
RUNG 4   LIVE, 10% SIZE    real money, tiny size
RUNG 5   FULL SIZE         only after weeks of clean logs
```

```caption
第 1 级   练习          怀疑者已接受
第 2 级   考试              在截止日期之后的数据上通过
第 3 级   模拟交易 30 天    每笔订单都经过闸门
第 4 级   实盘，10% 仓位    真金白银，极小仓位
第 5 级   全仓         只有在连续数周日志干净之后
```

每个获得晋升的挑战者都从第 1 级重新开始。每一级都由你本人签字。

> _**第 6 步：熔断开关，全部写在代码里。**_

```text
DAILY LOSS    down 2% today → no new trades
HEARTBEAT     live loop silent for 2 hours → cancel all orders + alert
FAT FINGER    order 3x bigger than normal → reject it
COACH LOCK    more than 1 promotion in a week → freeze + alert
```

```caption
单日亏损    当日下跌 2% → 不再开新仓
心跳     实盘循环 2 小时无响应 → 撤销所有订单 + 发出警报
乌龙指    订单比正常大 3 倍 → 拒绝
教练锁定    一周内晋升超过 1 次 → 冻结 + 发出警报
```

最后一条很重要。一支「改进」得太快的团队并不是在改进，而是在寻找运气。

![示意图：左侧标注「risk gate · rust, no AI」（风险闸门·Rust，无 AI），「BTC long · stop 41,000」（BTC 多头·止损 41,000）穿过一道竖墙，得到「approved · 0.0167 BTC」（批准·0.0167 BTC）；「spread 5x normal」（价差为正常的 5 倍）则被一个叉号拦下。中间表格「drawdown brake」（回撤刹车）：0 to 5% · full（全仓）、5 to 10% · half（一半）、10 to 15% · quarter（四分之一）、15%+ · stop（停止）。右侧是逐级升高的台阶：practice（练习）、exam · after cutoff（考试·截止日期之后）、paper · 30 days（模拟交易·30 天）、live · 10% size（实盘·10% 仓位）、full size（全仓），每一级都有一个复选框和「you sign」（由你签字）；台阶下方虚线标注「kill switches always on」（熔断开关始终开启）。图注：Opus proposes. Code decides.（Opus 提议，代码决定。）](../../assets/images/how-to-turn-claude-opus-5-6-into-a-24-7-autonomous-trader/12-risk.jpg)

---

**诚实契约。截图保存。**

这套系统能做到：

- 每晚进行研究，在糟糕的想法让你付出代价前将其淘汰
- 一周比一周更好，而且改进都记录在你可以阅读和撤销的文件里
- 在交易所旁边以纳秒级速度执行

这套系统做不到：

- 预测未来。这正是 AI 从不预测价格的原因
- 在纯粹的速度上跑赢最大的高频交易公司
- 保证盈利，或把一个薄弱的想法变成优势

---

## 用 7 行数学概括整个系统

下面是这个交易台运行所依据的全部公式。截图保存。

```text
SIZE        position = (account × 0.5%) ÷ (entry − stop)
LUCK TEST   t-stat = average return ÷ bumpiness × √(number of bars)
LUCK BAR    the t-stat the luckiest of N worthless ideas would get
PROMOTE     t > luck bar  AND  gain over champion t > 2
            AND  worst drawdown ≤ 1.2 × champion's
NEXT FOCUS  each area's win rate ~ Beta(1 + wins, 1 + losses). fix the highest draw
BRAKE       size × 1, ½, ¼ or 0 as drawdown passes 5%, 10%, 15%
COST        impact ≈ daily volatility × √(your size ÷ daily volume)
```

```caption
仓位        仓位 = (账户 × 0.5%) ÷ (入场价 − 止损价)
运气检验   t 统计量 = 平均收益 ÷ 波动程度 × √(K 线数量)
运气门槛    N 个毫无价值的想法中，最幸运的那个会得到的 t 统计量
晋升     t > 运气门槛  且  相对冠军的增益 t > 2
            且  最大回撤 ≤ 1.2 × 冠军的最大回撤
下一个重点  每个方向的胜率 ~ Beta(1 + 胜, 1 + 负)。处理抽到最高值的方向
刹车       回撤越过 5%、10%、15% 时，仓位 × 1、½、¼ 或 0
成本        冲击 ≈ 日波动率 × √(你的交易规模 ÷ 日成交量)
```

在这七条之上还有一条规则：考试只使用模型从未见过的数据。

---

## 总提示词

这就是我承诺过的东西。

在一个空文件夹中打开 Claude Code。输入 `/model`，选择 medium 强度的 Claude Opus 5.6。

粘贴整篇文章，然后发送：

```text
You are my quant engineer. Build everything in this article, one part
at a time: CLAUDE.md → deny rules → data with the 2026-11-01 exam line
→ Scout → backtest → trial log → Skeptic → trade autopsy → Coach +
promotion gate + next_focus.py → Rust engine → risk gate → live loop →
schedule. I am not a coder, so explain each step in plain words. Before
you start, tell me in two sentences what you plan to do. After each
part, show me how to check it & wait for my go. Real data only. Never
invent a number. Never predict prices. Never place a real order. Never
edit risk/ after I approve it. Paper only until I sign rung 4.
```

```caption
你是我的量化工程师。按顺序逐部分构建本文中的所有内容：
CLAUDE.md → 拒绝规则 → 带有 2026-11-01 考试分界线的数据
→ 侦察员 → 回测 → 试验日志 → 怀疑者 → 交易剖析 → 教练 +
晋升关卡 + next_focus.py → Rust 引擎 → 风险闸门 → 实盘循环 →
定时任务。我不是程序员，所以请用通俗的语言解释每一步。开始之前，
先用两句话告诉我你打算做什么。每完成一部分，告诉我如何检查，
并等我同意后再继续。只用真实数据。绝不编造数字。绝不预测价格。
绝不下真实订单。在我批准 risk/ 之后，绝不编辑它。在我签字第 4 级之前，只做模拟交易。
```

它来构建，你来检查，你来签字。

---

## 结语

一支运行在 2024 年模型上的 AI 智能体团队，已经把经典因子库的收益提高了一倍多。

当今排名第一的模型是 Claude Opus 5.6。而现在的工具让它能够以团队方式连续工作数小时，并且有一个不是运动员本人的裁判。

对大多数交易者来说，仍然缺少的是流程：有理由支撑的想法，能说不的检验，把每一次尝试都计入的数学，以及一道谁也说服不了、无法逾越的高墙。

这正是你刚刚搭建的东西。先在模拟环境中运行，然后让它学习。

AI 交易的胜负，不会由最聪明的预测决定。

而会由最好的流程决定。
