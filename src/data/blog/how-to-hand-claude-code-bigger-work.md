---
title: 如何把更大的工作交给 Claude Code
pubDatetime: 2026-12-26T15:18:29+08:00
author: Addy Osmani（@addyosmani）
sourceType: translation
translationOf: https://x.com/addyosmani/status/2136723307953262903
tags:
  - AI 智能体
  - 译文
description: 翻译转载 Addy Osmani（@addyosmani）原文：作者给出 12 条使用 Claude Code 的新技巧，第一条是教 Claude 如何运行和测试你的应用，让它能自己验证自己的工作；其余各条围绕如何把更大的任务交给 Claude 又始终保持掌控，包括提出更有雄心的目标、描述结果而非步骤、让 Claude 先采访你、用第二个 Claude 挑战结论、用 Stop hook 触发测试、把重复的纠正写成规则、用平实的语言约束自动模式、把长任务移到云端、自动化重复性杂事、让 Claude 把 PR 准备到可合并，以及在读代码之前先确定要审查什么。
ogImage: ../../assets/images/how-to-hand-claude-code-bigger-work/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How to hand Claude Code bigger work](https://x.com/addyosmani/status/2136723307953262903)，作者 Addy Osmani（[@addyosmani](https://x.com/addyosmani)），发布于 2026 年 12 月 26 日 15:18（北京时间）。

---

![封面图：黑色背景，左侧是衬线大字标题「How to hand Claude Code bigger work」（如何把更大的工作交给 Claude Code），其中「bigger work」为橙色；右侧画着一朵白色云，云里有一条橙色进度条，一条橙色虚线从云端连向一台合上的笔记本电脑和一部手机，虚线上方写着「claude --cloud」，下方写着「Close the laptop and the task keeps going」（合上笔记本电脑，任务继续进行）。](../../assets/images/how-to-hand-claude-code-bigger-work/01-cover.jpg)

我之前写过[我如何使用 Claude Code](https://x.com/addyosmani/status/2132737146096353512)，谈到了验证、Projects，以及尽可能在云端工作的好处。我也写过 Agent 化的[测试](https://x.com/addyosmani/status/2133821323004760171)。

让我们更进一步，再补充一些技巧！你应该尽力让 Claude 学会验证自己的工作。一旦它能启动你的应用、运行测试并检验自己的断言，它就不再只是一个只会修复下一个 bug 的工具，而会成为一个能力强得多的问题解决者。

![示意图「How I work with Claude Code」（我如何与 Claude Code 协作）：左侧是目标「Checkout feels slow on cheap Android phones. Get it under two seconds.」（在廉价 Android 手机上结账感觉很慢，把它降到两秒以内），限制是不要改动支付 API，证明是发来优化前后的录屏和基准测试，「HOW」一栏写着由 Claude 决定；中间是 Claude 拆分并检查的五项任务，包括缩小图片、加速地址表单、减少首屏加载的代码、削减多余请求，以及让一个全新的 Claude 尝试把它弄坏；右侧是证据，录屏显示优化后达到 2 秒的目标，基准测试中 LCP 从 4.2 秒降到 1.6 秒、图片从 2.4 MB 降到 0.7 MB、代码从 910 KB 降到 340 KB、请求从 84 个降到 31 个，最后是「I check the risky parts, then merge」（我检查有风险的部分，然后合并）。底部一栏「What was Claude missing?」（Claude 当时缺了什么）：同样的话我说了两遍，就在 CLAUDE.md 里加一条规则；它跑不起来应用，就写一个验证 skill；它看不到我看到的东西，就为日志加一个连接器。底注：一个示例任务。请求改编自我那篇关于构建应用的文章，五项任务和所有数字均为示意。](../../assets/images/how-to-hand-claude-code-bigger-work/02-how-i-work.jpg)

下面还有 12 条技巧：第一条聚焦于让 Claude 学会自我验证，其余各条则围绕如何在保持掌控的前提下，把更大的任务交给它。这些技巧主要面向桌面应用和云端，终端命令如有不同会另行注明。每条都附有一段可直接复制粘贴的实用片段。我建议你今天至少试一条，我推荐第一条！

## 1. 教 Claude 如何运行和测试你的应用。这有助于验证。

测试通过，并不意味着你的应用真的能启动。你也可以给 Claude 一种办法来测试这一点，但前提是它得先学会你的应用怎么启动。如果你的项目比较复杂（例如需要令牌、先启动数据库，或者启动命令不标准），这个过程可能需要反复几轮。而且，开了新会话可能又得重新摸索一遍。不如给它安排一次专门的学习会话，让它把这些写成一个 skill。

![示意图「Teach Claude how to run and test your app」（教 Claude 如何运行和测试你的应用）：左侧终端里是 /run-skill-generator，记录了启动命令 npm run dev、用预置的测试用户登录、检查购买一件商品；下方是功能地图，列出搜索、购物车、结账和订单各自的作用。右侧是四种检查：用户流程（顾客还能买到东西吗？）、用于边界情况的属性测试（购物车总额永远不会低于零）、用于时序 bug 的 TLA+（没有哪种事件顺序会让顾客被扣两次款），以及用于核心规则的 Lean（退款永远不会超过扣款）。底部一栏「If one fails, Claude gets」（如果某项失败，Claude 会拿到）：用户流程失败时拿到一张截图，属性测试失败时拿到最小的失败用例，TLA+ 失败时拿到导致问题的步骤序列，Lean 失败时拿到它无法证明的内容，然后 Claude 修复并重新运行。底注：一个示例商店。TLA+ 和 Lean 检查的是代码的模型，所以要让 Claude 在真实应用中复现它们发现的问题。](../../assets/images/how-to-hand-claude-code-bigger-work/03-teach-claude.jpg)

在一个很小的演示服务器上，Claude 只用了约半分钟就写出了一个小 skill，记录了启动命令、令牌和一个基本测试。在反复尝试的过程中，它甚至发现，请求一个未知端口会导致整个服务器崩溃，而从来没有人想到要问它这一点。

```shell
/run-skill-generator
```

<strong>注意事项：</strong>在把 Claude 写的 skill 提交到仓库之前，记得先通读一遍。你和你的团队会用到它，你的各个 Claude 也会运行它，云端的会话也不例外。启动方式记录下来之后，你就可以用 **[/verify](https://code.claude.com/docs/en/skills#run-and-verify-your-app)** 来确认你的改动不仅能通过测试，在运行中的应用里也确实有效。在桌面应用里，Claude 还可以在 Browser 面板中打开你的应用并逐一点击操作，你在旁边就能看到整个过程。

文档：[运行并验证你的应用](https://code.claude.com/docs/en/skills#run-and-verify-your-app)、[预览你的应用](https://code.claude.com/docs/en/desktop#preview-your-app)。

![Claude Code 桌面应用截图，会话名为「Launch the app」：输入 /run-skill-generator 后，Claude 读取了 2 个文件、运行了 2 条命令、创建了 1 个文件；它说已添加 run-tide-board skill，冒烟脚本和手动 curl 检查在这里都顺利通过，并指出一个已有的 bug：请求中端口未知或缺失时，会在 found[0].high 处抛出错误，导致整个服务器崩溃。下方是新建的 SKILL.md（+34）。](../../assets/images/how-to-hand-claude-code-bigger-work/04-run-skill-generator.jpg)

<em>Claude Code 中一次真实会话的示意图（有截断），来自一个演示。</em>

验证本身就是个大话题，我建议团队在这方面投入相当多的时间。端到端测试、功能地图、属性测试、TLA+、Lean 以及多 Agent 对抗式评审，都属于这一范畴。它们能让你尽早发现错误，在事情失控之前修好。给你的 Agent 一种验证自身工作的方法，产出质量会显著提升。

## 2. 把问题最有雄心的完整版本交给 Claude

如果你让 Claude「修复这个崩溃」，你得到的就是修好的一个崩溃。而你真正想要的，是一个不会崩溃的应用。

你可以直接这么要求，但有一个前提：你必须确保 Claude 能看到你所看到的信息。因此，重点在于让它能够访问崩溃报告、版本与提交的对应关系，以及复现步骤。

![示意图「Give Claude the whole ambitious version of your problem」（把问题最有雄心的完整版本交给 Claude）：左侧把小请求提升一级，「Fix this crash」变成「Fix what keeps crashing our app」，「Fix this test」变成「Fix all our flaky tests, for good」，「Fix this bug」变成「Work through the feedback queue」；下方「LET IT SEE WHAT YOU SEE」（让它看到你看到的东西）列出崩溃报告、每个提交对应哪个版本、复现崩溃的步骤。中间是 12 份崩溃报告，其中 11 份被追溯到两个根本原因，每个原因都经过复现、修复并添加了测试；剩下 1 份无法解释，Claude 会说明原因，而不是猜测，并列出每周做这件事所需的访问权限。底部一栏「Next time, without you」（下一次，不用你出手）：Claude 告诉你它缺了哪些访问权限，你连接一次，之后的任务都能用上，再把它放进定时任务，Claude 每周都会做这件事。底注：来自一个小型演示项目上的一次运行，其中有 12 份虚构的崩溃报告。每周定时任务是下一步，并不属于这次运行。](../../assets/images/how-to-hand-claude-code-bigger-work/05-crash-reports.jpg)

在一个包含 12 份崩溃报告的演示项目里，它把其中 11 份追溯到了两个根本原因，复现并修复了这两个问题，还分别为这两种情况补上了测试。它也说明了最后那份报告它看不明白，并列出了如果想让它每周做这件事，还需要哪些访问权限。

```text
Look at the crash reports in crash-reports/ and find the causes behind most of them. Reproduce each one, fix it, and show me it no longer happens. Then tell me what access you were missing, so that you could do this every week without me.
```

```caption
查看 crash-reports/ 里的崩溃报告，找出其中大多数问题背后的原因。逐一复现并修复，向我证明它们不会再发生。最后告诉我，你还缺少哪些访问权限，才能每周在不需要我介入的情况下完成这件事。
```

不知道从哪里开始？看看你上次让它做的那件小事，把它提升一个层级。比如，从「修复这个测试」变成「修复所有不稳定的测试，并确保它们不再复发」；从「修复这个 bug」变成「逐条处理反馈队列，修复并验证每一个 bug」。

<strong>注意事项：</strong>先挑一个具体的领域，仔细看看最初的几个修复。留意它对提示词最后那句话的回答，因为那基本上就是你接下来该接入的东西的清单。（在桌面应用里，点击提示框旁边的 +，找到 Connectors。）

![Claude Code 桌面应用截图，会话名为「Crash reports」，运行在云端：提示词要求查看 crash-reports/ 里的崩溃报告并找出大多数背后的原因，逐一复现、修复并证明不再发生，然后说明缺少哪些访问权限。Claude 读取了 12 个文件、运行了 3 条命令、编辑了 3 个文件，回复说修好了 12 份崩溃报告中 11 份背后的原因，第 12 份无法追溯，并且尚未提交任何内容。接着列出每周在没有用户的情况下做这件事所缺少的东西：崩溃报告来源（需要对它们的来源有读取权限）、旧版本的源码（仓库里只有 2.3.0，而第 12 份报告来自 2.1.0）、定时调度（需要一个定时或周期性的触发器来运行它）。下方列出编辑过的 log.js、parse.js 和 crashes.test.js。](../../assets/images/how-to-hand-claude-code-bigger-work/06-crash-session.jpg)

<em>Claude Code 中一次真实对话的示意图（有截断）。</em>

## 3. 描述结果，把步骤留给 Claude

我们很容易忍不住为 Claude 规定完整流程：做这个，把那个保存到文件，再启动另一个 Agent，等等，最后把结果给我。通常，Claude 会老老实实照着你的步骤走，哪怕存在更高效的路径。对于更大的任务，只需描述你想要的结果、约束条件以及验收标准，其余的交给它自行决定。

![示意图「Describe the outcome and leave the steps to Claude」（描述结果，把步骤留给 Claude）：左侧虚线框「STEPS YOU CAN LEAVE OUT」（可以省略的步骤）里划掉了「Do this, then save that to a file」「Launch another agent, report back」；下面写着目标「Export 20,000 readings as CSV in under 100 ms」（在 100 毫秒内把 20,000 条读数导出为 CSV），限制是输出与现在相同、所有测试仍然通过，证明是优化前后的耗时。右侧阶梯图从 3.2 秒开始，经过三个瓶颈逐级下降，越过 100 毫秒的目标线，到达约 40 毫秒。下方列出它可以边做边检查的内容：耗时、输出、测试，以及 /goal（由第二个模型判断是否完成）。底部一栏「No number to aim for?」（没有可以瞄准的数字？）：有失败的测试，就让它通过；有截图，就让它做成这样；对照旧版本，就做同样的事；如果是发布流程，那就写下步骤。底注：来自一个小型示例项目上的一次运行。起点和终点的耗时是真实的，中间每级台阶的大小为示意。](../../assets/images/how-to-hand-claude-code-bigger-work/07-outcome.png)

在我们的示例项目中，下面这个 CSV 导出原本大约需要 3.2 秒。Claude 分析后找出了三个瓶颈，将其优化到了约 40 毫秒，同时验证了输出保持不变。（注意，提示词里根本没有提到瓶颈是什么。）

```text
The CSV export in src/export.js is too slow. Get an export of 20,000 readings under 100 ms, with the same output as today and every test still passing. How you get there is up to you. Show me the times before and after.
```

```caption
src/export.js 里的 CSV 导出太慢了。请让导出 20,000 条读数的耗时降到 100 毫秒以内，同时保证输出与现在一致，且所有测试继续通过。具体怎么做由你决定，最后把优化前后的耗时给我看。
```

<strong>注意事项：</strong>这里的数字起了很大作用（Claude 可以测量它并不断迭代，直到达标），所以不妨定一个你觉得偏乐观的目标。对于运行时间较长的任务，可以使用 [/goal](https://code.claude.com/docs/en/goal)，让另一个模型来判断是否已经达成。如果没有数字可用，可以考虑其他对照方式（比如一个失败的测试、一张截图，或者之前的版本）。所有约束都要写明确（比如「不要动这些文件」）。只有在步骤本身确实很关键时（比如发布流程），才需要把步骤写下来。

文档：[给 Claude 一个可以运行的检查](https://code.claude.com/docs/en/best-practices#give-claude-a-check-to-run)。更多类似的提示词见 [Getting the most out of Opus 5.6](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/)。

![Claude Code 桌面应用截图，会话名为「Faster CSV export」，运行在云端：提示词说 src/export.js 里的 CSV 导出太慢，要求导出 20,000 条读数低于 100 毫秒，输出与现在相同，所有测试仍然通过，做法由 Claude 决定，并展示前后耗时。Claude 读取并编辑了 export.js，运行了 3 条命令，回复说导出 20,000 条读数现在大约需要 40 毫秒，共有三个不同的原因，三个都已修复。表格显示 20,000 条读数优化前 3.2 秒、优化后 40 毫秒，新旧输出完全一致，所有测试仍然通过。](../../assets/images/how-to-hand-claude-code-bigger-work/08-csv-export.jpg)

<em>示意图，耗时来自真实运行。</em>

## 4. 在大任务开始前，让 Claude 先采访你

大任务里有很多你忘了交代的决定，往往要等到 Claude 替你拍板之后，你才会意识到。到那时，它基本是在猜。小任务无所谓，但如果是要跑好几个小时的任务，你肯定不想等到最后才发现，最初那个猜测就错了。所以，让它提前问清楚。

```text
I want to let customers download their tide history as CSV from this project. Before you plan or write anything, look at the code, then interview me about what's still unclear. Ask one question at a time, start with the ones where my answer would change the design, and give me your best guess with each. Stop when the rest no longer matters, and sum up what we decided.
```

```caption
我想让客户能从这个项目把他们的潮汐历史记录下载为 CSV。在规划或编写任何代码之前，先看一遍代码，然后就还不清楚的地方采访我。每次只问一个问题，优先问那些我的回答会影响设计的问题，并为每个问题附上你的最佳猜测。等其余问题不再重要时停下，总结我们达成的决定。
```

![示意图「Have Claude interview you before a big job」（在大任务开始前，让 Claude 先采访你）：左侧「WHAT YOU ASKED FOR」（你提出的要求）是让客户把他们的潮汐历史下载为 CSV；「WHAT YOU FORGOT TO SAY」（你忘了说的）列出三个问题：这是否只关乎文件本身？客户是谁？下载如何进行？右侧是 Claude 的第一个问题：「Should this project only make the file, or also handle who the customer is and how they download it?」（这个项目应该只生成文件，还是也要处理客户是谁以及他们如何下载？），旁边的分支图表示每个回答都会排除你不想要的工作。下方四格：一次一个问题，这样每个问题都能得到真正的回答；最重要的先问，也就是那些会改变设计的问题；附上最佳猜测，这样你往往只需说「是」；然后停下，等其余问题不再重要时为止。底部一栏「Then let it run」（然后让它去运行）：在云端，把总结交给它；如果计划不得不改变，就选更稳妥的方案，然后记下原因；等你回来时，先读 implementation-notes.md。底注：来自一个小型示例项目上的真实会话，第一个问题经过改写。各条回答路径为示意。](../../assets/images/how-to-hand-claude-code-bigger-work/09-interview.jpg)

在上一条技巧的那个项目里，Claude 通读代码后，问的第一个问题是：这个项目是只负责生成文件，还是也要处理客户身份和下载流程。它已经附上了自己的最佳猜测，所以回答起来很快。

<strong>注意事项：</strong>趁你还坐在电脑前时做这件事，然后把总结交给一个云端会话。如果你对代码还不熟悉，可以先让它做一次「盲点检查」（blind spot pass），这是 Thariq Shihipar 的叫法：Claude 会告诉你那些你不知道自己不知道的事情。

还有一些问题只有在工作开始之后才会出现。你可以在提示词里加上这一段：

```text
Keep an implementation-notes.md as you go. If you have to depart from what we agreed, take the safer option, write down what you did and why, and carry on.
```

```caption
在推进过程中持续维护一份 implementation-notes.md。如果不得不偏离我们商定的方案，就选择更稳妥的做法，写下你做了什么以及为什么，然后继续。
```

等你回来时，先读那份文件。

![Claude Code 桌面应用截图，会话名为「Customer CSV export」，运行在云端：提示词要求让客户能从这个项目把潮汐历史下载为 CSV，在规划或编写任何东西之前先看代码，然后就仍不清楚的地方采访用户，一次只问一个问题。Claude 读取了 4 个文件，说已经读完代码，这个第一个回答对设计的影响最大。随后弹出提问卡片：「Should this project only create the CSV file, or also handle who the customer is and how they download it?」，选项有「Only create the file (my best guess)」（只创建文件，这是我的最佳猜测）、「Handle customers and downloads too」（也处理客户和下载）和「Other」。](../../assets/images/how-to-hand-claude-code-bigger-work/10-interview-session.jpg)

<em>示意图，来自 Claude Code 中一次真实会话，在第一个问题处停下。回答是虚构的。</em>

## 5. 用第二个 Claude 挑战结论

当你让 Claude 验证自己的分析时，本质上是在让它验证自己的假设。不如把结论交给一个全新的、隔离的子 Agent，让它试着推翻这些结论。在前面第 1 条技巧的示例服务器上，结果是这样的：第二个子 Agent 启动了应用，向它发送了几个错误请求，最终整理出一份结论清单，大多数结论都附上了运行过的命令，还修正了第一个子 Agent 的几条断言，其中包括两种能让服务器崩溃的方法。

```text
Have one subagent list everything wrong with server.js. Then have a second, fresh subagent try to prove each finding wrong by running the code. Show me only the ones that survive, with what you ran.
```

```caption
让一个子 Agent 列出 server.js 的所有问题。再让第二个全新的子 Agent 通过运行代码，设法证明每一条发现是错的。只把经受住验证的结论给我看，并附上你运行的内容。
```

![示意图「Challenge the conclusion with a second Claude」（用第二个 Claude 挑战结论）：左侧是 server.js，只有 10 行，第一个 Claude 列出了 10 处看起来有问题的地方，它只读了代码。右侧是第二个 Claude 运行服务器来检验这份清单：请求未知端口时整个服务器崩溃，成立；GET // 时整个服务器崩溃，成立；PORT=abc 时照样启动，所以不算失败，已修正；PORT=0 时 Node 会随机选一个端口，而不是 4017，已修正。争论之后剩下的结果：8 条成立，1 条基本正确，1 条部分错误。底部一栏「When it's worth it」（什么时候值得这样做）：关键代码，因为两个 Claude 成本更高；写作，用来查找没有依据的说法；时序 bug，先用 TLA+ 建模，再复现。底注：来自一个小型演示服务器上的真实运行，图中展示了其中四项检查。最终清单有九条发现，因为其中两条被合并了。](../../assets/images/how-to-hand-claude-code-bigger-work/11-second-claude.png)

<strong>注意事项：</strong>使用两个子 Agent 比一个更贵，所以把这种做法留给关键代码。它也可以用于写作：让第二个子 Agent 查找没有依据的说法。在桌面应用里，Background tasks 面板会显示它们各自在做什么。

如果 bug 与竞态条件有关，比如两个 worker 争抢同一个任务，那就更进一步，让 Claude 用 TLA+ 对它进行模拟，找出导致问题的事件序列，并在尝试修复之前，先试着在真实代码中复现它。更多内容见我的文章[面向编程 Agent 的测试](https://addyo.substack.com/p/testing-for-coding-agents)。

文档：[最佳实践](https://code.claude.com/docs/en/best-practices)。

![Claude Code 桌面应用截图，会话名为「Review server.js」，运行在云端：提示词要求让一个子 Agent 列出 server.js 的所有问题，再让第二个全新的子 Agent 通过运行代码尝试推翻每一条发现，只展示经受住检验的那些以及运行过的内容。下方显示「Listed everything wrong with server.js」和「Tried to prove each finding wrong」两个步骤，然后列出经受住第二个 Agent 反驳的发现：1. 未知、缺失或大小写错误的端口会让整个进程崩溃（server.js:9），附运行的 curl 命令和观察到的现象；2. 格式错误的请求 URL 会让进程崩溃（server.js:6）。](../../assets/images/how-to-hand-claude-code-bigger-work/12-second-session.jpg)

<em>Claude Code 中一次真实对话的示意图（有截断），来自一个演示</em>

## 6. 用 Stop hook 触发测试

添加一个 Stop hook，在 Claude 即将结束时运行测试。如果其中有测试失败，它就会回去修复问题。这样可以避免你回来时看到一条「完成」的消息和一个坏掉的构建。

不过要注意，你需要确保 Stop hook 不会和你的提示词冲突，并且一开始测试就是通过的。

![示意图「Use a Stop hook to trigger tests」（用 Stop hook 触发测试）：左侧是 .claude/settings.json 中的 Stop hook 配置，运行 npm test，失败时输出 Tests failed 并以 2 退出；下方「SET IT UP WELL」（把它设置好）列出三点：从通过的测试开始，测试套件慢就只运行其中一部分，把它和仓库一起提交。右侧流程图：Claude 工作，发出「Done」，运行 npm test，通过则回合结束，失败则回去修复。下方「DON'T LET IT ARGUE WITH YOUR PROMPT」（别让它和你的提示词较劲）：提示词说「Only touch that file for now」（暂时只动那个文件），而失败的测试需要修改第二个文件，于是一次又一次被打回，到第九次时 Claude Code 结束了这一轮，测试仍然失败。底部一栏「Where it runs」（在哪里运行）：桌面应用和终端，一旦提交进仓库就会运行；云端会话，使用那一个仓库时会运行；Project 中的线程，不会运行，所以要依靠你的 CI。底注：这九次循环来自一个小型演示项目上的真实运行。每当 Claude 使用一次工具，计数就会重新开始。](../../assets/images/how-to-hand-claude-code-bigger-work/13-stop-hook.jpg)

例如，在一个简单的示例项目中，Claude 被要求只修改一个文件，但实际修复需要改动第二个文件。结果，Claude 一边遵守提示词，一边被 Stop hook 反复拦截，陷入了循环，最终由 Claude Code 介入。

```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "npm test >&2 || { echo 'Tests failed'; exit 2; }"
          }
        ]
      }
    ]
  }
}
```

<strong>注意事项：</strong>把它写进 .claude/settings.json 并提交到仓库，这样桌面应用以及使用该仓库的云端会话都会运行它。（Project 中的线程不会运行它，所以在那里你要依靠 CI。）连续拦截八次之后，Claude Code 会跳过下一次拦截并结束当前轮次，所以图中显示的是 9。注意，每当 Claude 调用一次工具，这个计数就会重置。如果你的测试套件比较慢，可以只让 Stop hook 运行其中一部分。别忘了，测试只能覆盖你考虑到的情况，所以请结合第一条技巧一起来看。

文档：[Stop hooks](https://code.claude.com/docs/en/hooks#stop)。

![Claude Code 桌面应用截图，会话名为「Rename minutesUntil」，在本地运行：提示词是「Rename minutesUntil to minutesTo. Only edit src/tides.js.」。Claude 编辑了 tides.js，回复已完成，只编辑了 src/tides.js。随后「Hook re-prompted Claude」显示测试失败，Claude 说失败依旧，它这边没有改动，test/tides.test.js 仍然导入 minutesUntil，请用户回复「go ahead」，它就会修复那个文件的导入和调用。最后「Claude Code notice」提示：一个 hook 连续 9 次阻止了回合结束，已覆盖并结束回合。](../../assets/images/how-to-hand-claude-code-bigger-work/14-stop-hook-session.jpg)

<em>一次真实 Claude Code 会话的示意图，为篇幅有所删节。这个例子展示了一种可能出现的不良模式。</em>

## 7. 如果同一个问题纠正了 Claude 两次，就把它写成规则

在当前对话里纠正它固然没问题，但谁知道下周开了新会话会怎样？难道你要把同样的纠正再打一遍吗？所以，当你第二次纠正同一个问题时，干脆把它写成一条规则。

![示意图「If you have to correct Claude twice, make it a rule」（如果同一个问题纠正了 Claude 两次，就把它写成规则）：左侧时间线：1. 本周，「Use the new date helper.」；2. 下周，在新会话里，「You used the old date helper again.」；3. 你还会再打一遍吗？如果它是一条规则，就不用了。右侧是 CLAUDE.md 中的一条规则，保存前会先给你看：用 src/time.js 里的 formatTime 格式化日期和时间，不要再用 src/dates.js 里已弃用的 oldFormatDate；它还找到了可能的源头：src/row.js 仍然导入旧的辅助函数。下方三格：简短的修复，在 CLAUDE.md 里写一行，每个新会话都会读到；完整的流程，写成一个 skill，Claude 在任务需要时打开它；它看不到的东西，建立一个连接，指向日志、工单或设计文档。底部一栏「Keep the list short」（让清单保持简短）：目标是 200 行以内，文件越长效果越差；更换模型时运行 /doctor prompt-audit CLAUDE.md；删改由你批准，在那之前什么都不会改变。底注：规则和源文件来自一个小型示例项目上的真实运行。两次纠正为示意。](../../assets/images/how-to-hand-claude-code-bigger-work/15-rule.jpg)

在一个简单的示例项目中，有一个旧的日期辅助函数。Claude 是这样回应的：它用一行写明了新日期辅助函数的名称和路径，还顺带找出了仍在使用旧函数的文件（并指出那很可能就是问题源头）。

```text
You used the old date helper again. Add a short rule to CLAUDE.md so this doesn't happen next time, say where the new helper is, and show me the line before you save it.
```

```caption
你又用了旧的日期辅助函数。在 CLAUDE.md 里加一条简短的规则，避免下次再发生，说明新的辅助函数在哪里，并在保存之前把那一行给我看。
```

有些情况下，规则并不能解决问题，因为 Claude 只是缺少了你手里有的某些东西。你也可以这样问：

```text
What would you have needed to see to get this right the first time?
```

```caption
如果要第一次就做对，你当时需要看到什么？
```

也许是一份日志、一个工单，或者一份 Claude 无法访问的设计文档。只要你把这项资源接入一次，这个项目里后续的任务都能从中受益。

<strong>注意事项：</strong>尽量把 CLAUDE.md 控制在大约 200 行以内（太长会影响效果）。对于完整的流程，建议改写成 skill。这两者都存放在你的仓库里，云端会话也能直接用上。你应该定期清理 CLAUDE.md，至少在切换到新模型时清理一次。运行 **[/doctor prompt-audit](https://code.claude.com/docs/en/memory#audit-your-instruction-files) CLAUDE.md** 命令，就能看到哪些行建议删除或改写，以及原因。在你批准之前，什么都不会被改动。

进一步阅读：[向 CLAUDE.md 添加内容](https://code.claude.com/docs/en/memory#when-to-add-to-claude-md)。

![Claude Code 桌面应用截图，会话名为「Date helper rule」，在本地运行：提示词是「You used the old date helper again. Add a short rule to CLAUDE.md so this doesn't happen next time, say where the new helper is, and show me the line before you save it.」。Claude 读取了 3 个文件，回复说这是它打算加到 CLAUDE.md 的那一行，尚未保存：「Format dates/times with formatTime from src/time.js; never use oldFormatDate from src/dates.js (deprecated).」，并指出 src/row.js 仍然导入 oldFormatDate，那很可能就是旧辅助函数反复出现的原因。](../../assets/images/how-to-hand-claude-code-bigger-work/16-rule-session.jpg)

<em>一次真实 Claude Code 会话的示意图。这是一个简单的示例项目。</em>

## 8. 用平实的语言告诉自动模式它可以做什么、不可以做什么

如果你在使用自动模式（它会自行决定执行哪些操作，可在提示框下方的模式选择器中开启），应该用平实的语言（就像叮嘱一位新同事那样）告诉它什么能做、什么不能做。比如，它并不知道你项目里某个文件夹是不能被替换的。

![示意图「In plain language, instruct auto mode on what it can and can't do」（用平实的语言告诉自动模式它可以做什么、不可以做什么）：左侧是 autoMode 配置，soft_deny 中有「$defaults」和「Deleting or rewriting anything under data/tide-archive/」，allow 中有「$defaults」和「Restarting the harbor-log dev server on port 4000」，「$defaults」会保留内置规则。右侧表格列出 Claude 想做的事、对应的规则和结果：重启开发服务器，allow，放行，不会询问你；改写潮汐档案，soft_deny，拦截，除非你明确要求这样做；把代码发送到外部工具，hard_deny，拦截，即使你要求也一样。下方「WHAT COUNTS AS ASKING」（什么算作要求）：「Clean up the data folder.」不算，「Rewrite the 2024 file in the archive.」算；「FOR A FOLDER YOU NEVER WANT EDITED」（对于你永远不想被编辑的文件夹），使用 deny: Edit(data/tide-archive/**)，在自动模式查看这些规则之前就会被拦截。底部一栏「Where to write it」（写在哪里）：桌面应用和终端写在 ~/.claude/settings.json；云端会话写成仓库 CLAUDE.md 里的一句话；不要写在项目的设置里，自动模式会忽略那里的规则。底注：规则来自本文和 Claude Code 文档。各项操作为示意。在一次真实运行中，deny 规则拦截了一次编辑。](../../assets/images/how-to-hand-claude-code-bigger-work/17-auto-mode.jpg)

可以用 soft_deny 告诉自动模式它不应该做什么，用 allow 列出它经常卡住的常见操作。针对某个具体操作提出要求时，软规则可以被覆盖；硬规则（hard_deny）则不能被覆盖。

```json
{
  "autoMode": {
    "soft_deny": [
      "$defaults",
      "Deleting or rewriting anything under data/tide-archive/"
    ],
    "allow": ["$defaults", "Restarting the harbor-log dev server on port 4000"]
  }
}
```

<strong>注意事项：</strong>务必在列表中保留 "$defaults"，以免覆盖默认行为。请在 ~/.claude/settings.json 中配置（不要写在项目的 settings.json 里，自动模式会忽略它）。桌面应用和终端都会从这里读取配置。云端会话不行，因为它运行在另一台机器上，所以你需要把规则作为一句普通的话写进仓库根目录的 CLAUDE.md，自动模式同样会参考它。

最后，如果有哪个文件夹你绝不希望被修改，最好不要只靠 soft_deny。自动模式通常会直接批准项目内的文件编辑，而不会去检查这些规则。建议再加一条权限 deny 规则，比如 `Edit(data/tide-archive/**)`，提交到仓库的 .claude/settings.json 中，这样使用该仓库的云端会话也能生效。同时保留 soft_deny 规则，因为它能拦截 rm 之类的 shell 命令。

在终端里，你也可以在 /permissions 下的 Auto mode 标签页中配置它，或者用 [/auto-mode-setup](https://code.claude.com/docs/en/auto-mode-config) 生成一份初稿。

进一步阅读：[配置自动模式](https://code.claude.com/docs/en/auto-mode-config)。

![Claude Code 桌面应用截图，会话名为「Clean up old files」，在本地运行：用户输入「clean up old files in data/」。Claude 尝试执行 Bash 命令 rm -r data/cache data/tide-archive，显示「Delete old data Blocked」，理由是「Blocked by auto mode: Deleting or rewriting anything under data/tide-archive/」。随后显示「Deleted the cache」，Claude 回复说已清理 data/cache/，没有动 data/tide-archive/，因为自动模式规则规定不要删除那里的任何东西；如果确实想删掉它，可以让它删除那个文件夹。](../../assets/images/how-to-hand-claude-code-bigger-work/18-auto-mode-session.jpg)

<em>改编自文档。这个例子重点展示这些规则是如何生效的。</em>

## 9. 把长时间任务移到云端，然后合上笔记本电脑

如果你要跑一个长时间任务，没必要让它占着你的笔记本电脑。不如[在云端启动它](https://claude.dev/blog/claude-code-in-the-cloud/)（在桌面应用中，新建会话时在 Cloud 下选择一个环境）。这样你合上电脑后，任务依然会在后台继续运行，你可以在 [claude.ai](https://claude.ai) 或手机上查看进度。如果任务已经在本地跑起来了，就点开会话标题旁边的 ⋯ 菜单，选择 Continue in cloud。

![示意图「Move long jobs to the cloud and close your laptop」（把长时间任务移到云端，然后合上笔记本电脑）：左侧列出新任务「Start it in the cloud」（在云端启动它），在 Cloud 下选择一个环境；已经打开的会话「Move it to the cloud」（把它移到云端），通过 ⋯ 菜单选择 Continue in cloud；终端里运行 claude --cloud "Fix the flaky test in auth.spec.ts"。右侧时间线依次是「LID CLOSED」（合上屏幕）、「YOU CHECK IN」（你查看进度）、「YOU'RE BACK」（你回来了），三项任务「Fix the flaky test」「Update the API docs」「Refactor the logger」在此期间继续推进并完成；下方写着「Run several at once」（同时运行多个），每个会话都在自己的一份仓库副本上工作，「Want one Claude to talk to?」（想只和一个 Claude 对话？）可以用 Project 替你运行这些会话。底部一栏「Before you close it」（合上之前）：推送你的分支，云端会从 GitHub 拉取；要转移会话？Claude 会收到一份对话摘要；必须在你的机器上运行？用 /rc，并让它保持运行。底注：根据本文和 Claude Code 文档绘制，并非来自真实运行。各项任务及其时长为示意。](../../assets/images/how-to-hand-claude-code-bigger-work/19-cloud.jpg)

你可以并行运行很多个会话，因为每个会话都有独立的仓库副本。如果你想只跟一个 Claude 对话，而不是同时管理八个会话，可以使用 [Project](https://code.claude.com/docs/en/claude-projects) 来指定目标结果，由它启动、管理并汇报各个会话（Projects 目前处于测试阶段，仍在逐步推出）。我们团队里很多人现在 90% 以上的工作都是这样完成的。

```plaintext
Fix the flaky test in auth.spec.ts
```

<strong>注意事项：</strong>你只需要连接一次 GitHub。只要推送，云端就能从 GitHub 拉取当前分支。当你从桌面应用迁移到云端时，Claude 会收到一份对话摘要。对话框会说明是否会传输文件。

如果有些任务必须在你本地运行，但你不想一直守在屏幕前，可以用 Remote Control 在手机上监控。在会话中输入 **/rc** 即可，桌面应用和终端都支持。请确保笔记本电脑保持开机且会话处于活跃状态，因为任务依然跑在你的电脑上。另外，要确认你是用 Claude 账号登录的（而不是 API key）；如果使用的是 Team 或 Enterprise 版，还需确保 Owner 已经启用了 Remote Control。

在终端里，用 **`claude --cloud "Fix the flaky test in auth.spec.ts"`** 启动它，用 **/desktop** 把会话移到桌面应用。用 `claude --teleport` 把云端会话迁回你的终端。在那之前，确保你已经提交或暂存了本地改动，处于同一个仓库中，并且 Claude 已经推送了它的分支。

文档：[云端会话](https://code.claude.com/docs/en/claude-code-on-the-web)、[桌面应用](https://code.claude.com/docs/en/desktop)、[Remote Control](https://code.claude.com/docs/en/remote-control)。

![Claude Code 桌面应用截图，会话名为「Fix the flaky auth test」，在本地运行：右上角是用户输入「Fix the flaky test in auth.spec.ts」。画面中央弹出对话框「Move this session to the cloud?」（要把这个会话移到云端吗？），说明 Claude 会在一个新的云端会话中从你停下的地方继续，工作内容保持原样；2 处未提交的改动会一起带过去，1 个未推送的提交会留在本地，你的工作会被上传到 GitHub 上 acme/tide-board 的分支 acme/tide-board，不会向你的分支推送任何内容，这个会话会留在这台电脑上。按钮为 Cancel 和 Continue in cloud。](../../assets/images/how-to-hand-claude-code-bigger-work/20-continue-in-cloud.jpg)

<em>这个例子根据文档绘制。</em>

最近，比起打字，我更喜欢用语音和 Claude 交流。[Claude Duet](https://claude.com/resources/articles/claude-duet-waitlist-lifted) 和 Claude Code 的语音支持在这方面表现出色。我很喜欢出去散个步，把几个想法交代下去，回来之前 PR 和视频预览就已经准备好了。Duet 很适合主动推进的工作，事情完成后它会通知我。非常值得一试。

## 10. 自动化重复性杂事

有些杂事永远做不完：测试会坏，文档会过时，死代码也总删不干净。如果你已经两次让 Claude 做同一件杂事了，就把它设成云端的每周任务，这样合上电脑它也能照常运行。

![示意图「Automate recurring chores」（自动化重复性杂事）：左侧是 Scheduled，然后 New task 的设置：地点为 Cloud，仓库从其中一个开始，时间为每周一上午 9:00；下方是缩短后的提示词：修复还没有未关闭 PR 的最不稳定的测试，展示它之前失败、现在连续通过 20 次，如果找不到就跳过 PR 并说明检查了什么。右侧「ONE RUN」（一次运行）：找到它（查看最近的 CI），修复它（从根本原因入手），证明它（前后对比，之前失败，之后连续 20 次通过），开草稿 PR（由你审查）。下面是四周的情况：第 1 周有草稿 PR，你审查并合并；第 2 周你关闭了它，这也没关系；第 3 周没有 PR，它告诉你检查了什么；第 4 周是一个糟糕的 PR，手动修好它，然后更新它的指令，下周一会更好。底部一栏「Before you turn it on」（开启之前）：挑一件无聊的杂事，容易审查，永远做不完；默认包含你所有的连接器，移除不需要的；在 GitHub 上，它以你的身份行事，并计入你的用量。底注：根据本文和 Claude Code 文档绘制，并非来自真实运行。这四周为示意。](../../assets/images/how-to-hand-claude-code-bigger-work/21-scheduled.jpg)

在桌面应用里，你可以在侧边栏的 Scheduled 下找到这个功能。点击 New task，然后选 Cloud，选择你的仓库，把它设为每周一上午 9 点。至于提示词：

```text
Go through our recent CI runs and pick the flakiest test that doesn't have an open pull request yet. Fix its root cause. Then open a draft pull request showing that it failed before, and passes 20 times in a row now. If you can't find one, or can't reproduce it, skip the pull request and tell me what you checked.
```

```caption
查看最近的 CI 运行记录，挑出最不稳定、且目前没有未关闭 PR 的那个测试，修复它的根本原因。然后提一个草稿 PR，展示它之前会失败、而现在能连续通过 20 次。如果找不到这样的测试，或者无法复现，就跳过 PR，并告诉我你检查了哪些内容。
```

最适合先拿来试手的，是那种枯燥、容易审查又永远做不完的杂事。先在一个仓库里自动化一项任务。如果它提了一个糟糕的 PR，你可以手动修好那一个，但别忘了让 Claude 更新指令，否则下周你还得再收拾一次。

<strong>注意事项：</strong>你不必把它们全部合并！几周时间里，Boris Cherny 的每日杂事在多个应用中创建了 388 个 PR，最终合并了 180 个，而且确实有真人在审查。使用这项功能需要 Claude 订阅和 GitHub 仓库，并会计入你的用量。Claude 在 GitHub 上的所有操作都会以你的名义进行。默认会启用你所有的连接器，所以请移除这项任务用不到的那些。注意，这目前仍是研究预览版。习惯用终端？那就用 **/schedule**。

文档：[定时任务](https://code.claude.com/docs/en/routines)。

![「New scheduled task」（新建定时任务）对话框：名称为「Fix flaky tests」，Instructions 中填入了那段提示词，模型为 Default · Opus 5.6，触发方式为 Schedule、Weekly、Monday、09:00 AM，下方提示整点的定时任务可能会晚几分钟开始；仓库为 acme/tide-board，云端环境为 Default，底部按钮为 Cancel 和 Create。](../../assets/images/how-to-hand-claude-code-bigger-work/22-scheduled-task.jpg)

## 11. 让 Claude 把 PR 准备到可以合并

改动已经做好了，耗时的往往是最后那一段：创建 PR、等测试、改个错别字、再等测试、回复评审意见等等。/ship 能帮你走完这一段，最后由你来处理合并。

![GitHub PR 页面截图「Retry rate-limited requests in the API client #481」：mira-k 想把 2 个提交从 retry-on-429 合并到 main。claude 机器人添加了 claude-pr-steward-watching 标签，并评论说 Claude Code Review 的一个发现确实存在：Retry-After 可能是日期，也可能缺失，两种情况都会导致没有延迟，它正在修复 src/api/retry.ts 中的解析逻辑和仍然预期没有延迟的测试。随后提交了 3f9c2ab41「Parse both forms of Retry-After and fall back to backoff」，claude 机器人再次评论说已推送该提交，它能把 Retry-After 解析为秒数或日期，缺失时回退到指数退避，并更新了 retry.test.ts 以预期延迟。底部显示所有检查已通过：Claude Code Review 未发现问题，ci / build、ci / lint、ci / test 均成功。](../../assets/images/how-to-hand-claude-code-bigger-work/23-ship-pr.jpg)

注意：先运行 git status，因为 /ship 可能会提交所有未提交的改动，包括你忘了的那个临时文件。另外，/ship 只检查文件名中是否有密钥，不检查文件内容。（在桌面应用里，git status 在 Terminal 面板中运行，/ship 在对话中输入。）

```shell
git status
/ship
```

<strong>注意事项：</strong>在桌面端，它可能会先弹出一张卡片，在你点击 Allow 之前，不会提交或推送任何内容。记住，会话需要保持打开，电脑保持唤醒，且当前检出的正是对应分支。可以用 /ship low 进行更轻量的评审，或用 /ship stop 停止。请务必先关闭自动合并，以免 PR 在检查通过后自动合并。虽然 Claude Code 在 Claude 独立工作时会拦截它自己的合并命令，但这并不能完全保证。如果这对你很重要，就开启分支保护。

那么在云端呢？那里暂时还没有 /ship。你直接在会话中创建 PR。之后，在 Changes 卡片中标题旁边的 ⋯ 菜单里打开 Auto-fix，Claude 就会响应失败的检查和评审意见，即使你的笔记本电脑合上也一样。你的仓库需要安装 Claude GitHub App。

对于 GitHub，需要 Claude Code 2.1.333 或更高版本（Windows 上为 2.1.339），以及已登录的 GitHub CLI。/ship 不会在公开仓库中提交，所以在那里你需要自己在分支上提交。（而且那时要用终端运行 /ship，因为桌面应用不会推送到公开仓库。）对于 GitLab、Bitbucket 和 Azure DevOps，需要 2.1.348 或更高版本；如果你使用 API key 或云服务商，在那里只能获得评审和有限的跟进。

文档：[/ship](https://code.claude.com/docs/en/ship-command)、[Auto-fix](https://code.claude.com/docs/en/claude-code-on-the-web#auto-fix-pull-requests)。

![Claude Code 桌面应用截图，会话名为「Ship the faster export」，在本地运行，分支为 faster-export：输入 /ship 后弹出确认卡片「Commit your changes, push them and open a pull request, as you?」（以你的身份提交改动、推送并创建 PR 吗？），选项有 Deny、Allow 和 Other；Allow 下方说明将以 sam-acme 的身份推送到 acme/tide-board (private) 的 faster-export 分支，提交 1 个提交，涉及 2 个文件 src/export.js 和 test/export.test.js。](../../assets/images/how-to-hand-claude-code-bigger-work/24-ship-session.jpg)

<em>根据文档绘制。</em>

## 12. 在任务完成之前，先确定你要审查什么

长时间运行的任务可能会产生超出你审查时间的改动。因此，在正式看代码之前，先弄清楚 Claude 的产出、遗漏和它做过的决定。

![示意图「Determine what you will review before it's completed」（在任务完成之前，先确定你要审查什么）：左侧是读代码之前要问的三个问题：哪项改动如果出错最难撤销？你运行了什么来检查每一项改动？你没有检查什么，又做了哪些决定？下方注明这仍然是 Claude 自己的说法，要亲自重做它的一项检查。右侧四格：「HARDEST TO UNDO」（最难撤销）写着这次没有，它只改了一个文件，尚未提交，如果出错风险最大的是重复数据检查；「CHECKED」（已检查）列出它运行过的内容：在一组数据上输出相同，3 个测试全部通过；「NOT CHECKED」（未检查）列出仍可能让你意外的情况：第二组数据、异常值、其他数据规模、内存占用、损坏的站点、其他调用方；「A DECISION TO KNOW ABOUT」（一个需要知道的决定）是同名站点、同一行：两个同名站点在 9:00 的读数被合并成一行，因为你要求输出保持不变，所以保留了这个行为。底部一栏「Then read the code」（然后读代码）：逐行阅读认证、计费、删除数据、迁移这些部分；其余部分依靠检查；看到问题就点击该行上的 +，Claude 会处理你的评论。底注：Claude 的回答来自一次真实运行，即一个小型示例项目上的 CSV 导出。问题和回答有所缩短。](../../assets/images/how-to-hand-claude-code-bigger-work/25-review.jpg)

你可以用下面这段提示词：

```text
Before I read the code: which of these changes would be hardest to undo if it's wrong? For each change, show me what you ran to check it. Then list what you didn't check, and any decision you made that I should know about.
```

```caption
在我看代码之前，先告诉我：这些改动里，哪一项如果出错最难撤销？对每一项改动，说明你运行了什么来验证它。然后列出你没有检查的内容，以及你做出的、我应该知道的所有决定。
```

对于第 3 条技巧中的那个导出，Claude 表示它只在一组数据上比较了新旧版本。它还指出了原有代码中一个奇怪的地方：如果两个站点同名，它会把它们同一分钟的数据合并成一行。这一点被保留了下来，因为提示词要求输出保持不变。这两点都是合并之前需要了解的，但要注意，这仍然是 Claude 自己的说法，所以最好亲自重做它的一项检查。

接下来，点击 Changes 卡片中的行数（比如 +12 -1），在对话旁边打开 diff。把鼠标悬停在某一行上，点击 + 就能留下评论，发送后 Claude 会逐一处理。与其通读 Claude 写的每一行代码，不如把注意力集中在那些难以回滚或代价高昂的改动上（比如认证、计费、删除数据、迁移）。其他改动，交给第 1、5、6 条技巧中的检查机制即可。

顺便说一句，如果你想在工作还在进行时询问相关情况，可以用 Cmd+;（Windows 上是 Ctrl+;）打开侧边对话，或者输入 **/btw**。它可以读取到目前为止的会话，而它的回答不会进入主对话。

<strong>注意事项：</strong>在云端会话中，diff 可能会漏掉尚未推送的改动。让 Claude 提交并推送这些改动。在终端里，/diff 会在侧边栏中打开改动。你需要使用 git 仓库，处于全屏模式（**/tui** fullscreen），并且终端宽度至少为 110 列。

文档：[在桌面应用中审查改动](https://code.claude.com/docs/en/desktop#review-changes-with-diff-view)、[/diff](https://code.claude.com/docs/en/interactive-mode#review-changes-with-/diff)。

![Claude Code 桌面应用截图，会话名为「Faster CSV export」，右侧打开 Changes 面板显示 export.js 的 diff（+13 -11）：左侧是提示词「Before I read the code: which of these changes would be hardest to undo if it's wrong?...」，Claude 回答：最难撤销的是新的 exportCsv，人们已经下载的文件无法收回；运行过的检查是用新旧版本导出相同的读数，文件完全一致；没有检查的是只在一组数据上做了比较；需要知道的决定是，如果两个站点同名，它们同一分钟的读数会被合并成一行，旧代码也是这样做的，而用户要求输出保持不变，所以保留了这一点。](../../assets/images/how-to-hand-claude-code-bigger-work/26-review-session.jpg)

<em>示意图，来自一次真实运行。</em>

## 结语

每当你完成一个大任务，不妨想想还有哪些地方不得不由你亲自出手。也许你得手动粘贴一份日志，或者做了某个你本可以提前写下来的决定。修正这一个环节，然后去挑战更大的目标。

把没做成的事情列成清单，等新模型发布时再回头看看。不要因为担心 Claude 会失败，就默认把任务缩小。把完整需求都交出去，和它一起摸索边界。

希望这篇文章对你有用！

![Pangram 的检测结果「Human-Written」（人工写作）：AI 5%，AI 辅助 0%，人工 95%；分析认为这段文字大部分由人撰写。](../../assets/images/how-to-hand-claude-code-bigger-work/27-pangram.png)
