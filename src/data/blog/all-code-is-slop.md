---
title: 所有代码都是 slop，除了我的：如何用 Agent 写代码？
pubDatetime: 2026-11-22T15:40:00+08:00
author: kaize（@0x_kaize）
tags:
  - AI 智能体
  - 工程实践
  - 转载
description: 经授权翻译转载 kaize（@0x_kaize）原文，拆解 Lauren Tan 在 AI Engineer Code Summit 的演讲《All Code Is Slop (Except Mine)》，以及她如何用一套系统让 Agent 写出可被信任的代码。
canonicalURL: https://x.com/0x_kaize/status/2121540306822701393
ogImage: ../../assets/images/all-code-is-slop/01-cover-2121302077687406592.jpg
hideEditPost: true
---

> 本文经授权翻译转载。
>
> 原文作者：kaize（@0x_kaize）。文中的系统与实践，来自 Lauren Tan（@poteto）在 AI Engineer Code Summit 上的演讲《All Code Is Slop (Except Mine)》；以 `[RULE]` 标出的条目，是原文作者认为最重要的要点，其中也包含他本人的补充。
>
> 原文发布时间：2026 年 11 月 14 日 17:46（北京时间）。[原文链接](https://x.com/0x_kaize/status/2121540306822701393) · [X Article](https://x.com/i/article/2121300273461338114)。
>
> 交叉核对参考：[AI Will（@FinanceYF5）中文拆解](https://x.com/FinanceYF5/status/2121066937522536683)，[薛定谔的猫（@schrodin9er）全场中文纪要](https://x.com/schrodin9er/status/2120757329679581551)。译文以英文原文为准，没有照搬其他中文译本的表述。文中另补入了若干原文未收录的演讲幻灯，取自上述参考里的现场截图，并在相应段落标明。

---

![Lauren Tan 在 AI Engineer Code Summit 演讲现场，身后幻灯标题为 all code is slop (except mine)](../../assets/images/all-code-is-slop/01-cover-2121302077687406592.jpg)

Lauren Tan，在 X 上叫 @poteto，向生产环境提交了 3,000 多个 pull request（PR）；过去一个月，她所在的团队合计提交了约 11,000 个。

不寻常的地方，并不在于 PR 数量本身增加了，而在于被拒的 PR 反而变少了。

事情是这样的：几天前，在旧金山的 AI Engineer Code Summit 台上，她详细讲了自己和团队究竟是怎么做到的，演讲题目就叫《All Code Is Slop (Except Mine)》。

下面是这场演讲的完整拆解，再加上一份关于如何用 Agent **正确**写代码的实践指南。

我还会把一些自认为最重要的内容标成 `[RULE]`，请务必记住。

先收藏起来，因为你会想回头再看：

![演讲开场幻灯：all code is slop，署名 poteto (aka lauren tan)，Grok Bot @ SpaceXSI](../../assets/images/all-code-is-slop/21-body-2121310379519414272.jpg)

## 每个人的代码都是 slop

Lauren 用一个几乎每个开发者都懂的笑话开场。

我们自己写代码时，称之为「手艺」（craft）。换作别人做了完全一样的事，我们却称之为「SLOP」，也就是粗制滥造的代码。

她想说的是：slop 其实算不上一个定义。它只是我们用来称呼那些并非自己所写、也没有完全理解的代码的词，但很多人给它附上了另一种不正确的含义。

早在 Agent 出现之前，代码库里就早已塞满了人写的 slop。所以真正的问题并不是 AI 写的代码算不算 slop。

真正的问题是：你有没有建立起一套系统，能把这些代码变成你真正可以信任的东西。

![对比漫画幻灯：左边是 OUR BLESSED CRAFT，右边是 THEIR BARBAROUS SLOP](../../assets/images/all-code-is-slop/05-body-2121313488908034048.jpg)

## 演讲背后的数字

为了说明这并非纸上谈兵，Lauren 在屏幕上放出了自己的数字。3 月，她提交了 68 个 PR（pull request）。

- 7 月：1,113 个 PR
- 8 月：2,401 个 PR
- 10 月：3,127 个 PR
- 合计：10,732 个 PR（自 3 月起）

算一笔账：

3,000 个 PR / 月 = 100 个 PR / 天

这不是单凭一个人就能做完的。

但最有意思的，是她究竟如何做到这一点：

她并不是简单地延长工时、再多开一些 Agent。她花了大约半年，围绕他们的工作建起一套系统；正是这套系统，让她能以如此高的速度提交 PR，同时不牺牲质量。

![柱状图幻灯：标题 i shipped 3,000 PRs to prod last month，自 3 月累计 10,732 个](../../assets/images/all-code-is-slop/15-body-2121314245854085120.jpg)

这就说到了她这场演讲的主旨：

在 Agent 出现之前，只有少数出色的工程师能以这样的规模交付产品，他们被称为「编程机器」。现在，谁都可以成为那样的人。

眼下的关键技能，不再是打字更快，而是能在不牺牲质量的前提下，迅速把产品推向市场。

![幻灯：everyone can be a coding machine，并写着 the new meta is shipping fast without compromising on quality](../../assets/images/all-code-is-slop/23-body-2121314366901641217.jpg)

## 归根结底是信任

在 Lauren 看来，这一切可以收束成一条曲线。

你越信任自己的 Agent，就能同时跑得越多：

> 信任低时，只跑 **一个** Agent，并盯着它。
>
> 信任高时，可以同时跑 **数百 / 数千** 个 Agent。

但只有当你信任它们——信任到不必去读每一行代码——才跑得起这么多。

![信任曲线幻灯：横轴是同时使用的 Agent 数量，从 1 个到数百、数千，右端标着 frontier](../../assets/images/all-code-is-slop/16-body-2121314474284179456.jpg)

问题在于，大多数人卡在这条曲线的底部：

Agent 写出 SLOP 代码，人来审查，找出错误，退回去，循环就这样无限重复。

在这个循环里，人始终是「瓶颈」。

而主要目标，是进入另一种循环：由 Agent 写出高质量代码并检查自己的工作，你只在真正需要判断力时才介入。

![对照幻灯：左侧低信任循环是 Agent 写 slop、人来验证；右侧高信任循环是 Agent 写好代码并自己验证](../../assets/images/all-code-is-slop/06-body-2121314555255230464.jpg)

## Poteto 金字塔

那么，怎样从一层走到下一层？

Lauren 用一座倒金字塔来说明：

1. 最上面是代码库本身：设计良好的 API、清晰的架构，以及经常性的重构。
2. 静态分析：lint 规则、类型、编译器、测试和 CI。
3. 验证，包括形式化验证和运行时验证。
4. 文档：规则、最佳实践，以及 AGENTS.md 文件。
5. 人工审查

道理很简单：越靠上的层，越值得投入力气；越往下，每一次修复就越贵。

大多数人恰好做反了。他们不断加长 AGENTS.md，又靠人工把关一切——这是用最昂贵的办法，去换最低的信心。

![幻灯 the poteto pyramid：自上而下为代码库、静态分析、验证、prose（规则、skills、AGENTS.md）](../../assets/images/all-code-is-slop/19-body-2121366607067070465.jpg)

## 代码即记忆

正是这个想法，会彻底改变你对整个项目的看法。

Agent 从你的代码里学到的东西，比你另外提供的任何材料都多。每一个变通办法、每一次「快速修补」、每一笔技术债，都会悄悄变成模板，被下一个 Agent 照着抄。

**RULE 1：你的代码就是 Agent 的记忆。**

![幻灯标题：code is memory](../../assets/images/all-code-is-slop/07-body-2121314913482313728.jpg)

Lauren 把代码库比作一座花园：

代码不再以少数几个整齐的 PR 到来，而是像一股持续的水流涌进来。

2024 年那会儿，她大概一天审三个 PR；现在这个数字已接近三百。

花园以这样的速度生长，你今天放任的一棵杂草，到下个月就会四处蔓延。正因为如此，把代码库保持干净比以往任何时候都更重要，好让 Agent 始终有优秀的样例可以追随。

补入的演讲幻灯「each copy makes the next copy more likely」，把一次变通如何被反复复制、连成一片，画成了杂草在地下蔓延。

![补入的演讲幻灯：each copy makes the next copy more likely，从 one workaround 复制成 the pattern](../../assets/images/all-code-is-slop/supp-copy-pattern-2121057988039380992.jpg)

**RULE 2：你仍然应该时不时读一读代码。**

![插画幻灯：人物说 Walk me through this code，旁注 yes, you should read the code sometimes](../../assets/images/all-code-is-slop/24-body-2121315017568190464.jpg)

## Dune：为 Agent 打造的框架

为了把上面这些落到实处，团队做了 Dune——Grok Bot 所运行的框架，你可以把它理解成 Electron 应用里的 Next.js。

框架本身并无神奇之处，独特的是它内建的约束：

一个功能一个文件夹，对能导入什么、在哪里导入有严格限制，代码里完全不写注释。

![幻灯：dune: a framework for agents，提及 navigation、rendering、IPC](../../assets/images/all-code-is-slop/04-body-2121315102582599680.jpg)

从这些约束里可以学到的一点是：需要拿捏分寸的东西，往往通向疏忽。

凡是必须小心判断才能用对的东西，迟早会被 Agent 用错。

Lauren 最喜欢举的例子，是 React 里的 `useEffect`。

它有用，但太容易误用，以至于人们开玩笑说：

「要用对它，得先拿个博士学位，而开发者还是不断写错。」

于是团队干脆禁止在产品代码里使用它，只把它留给 Dune 的内部机制。

整整一类错误就此消失，代码审查时再也不用去找它们。

与其向开发者解释那些分寸，他们做了一个根本不存在这些分寸的 API。

![幻灯：nuance tends to lead to slop，下方写着 just design better APIs](../../assets/images/all-code-is-slop/22-body-2121370608495947776.jpg)

文件夹也是同样的道理。在 Cursor 那个项目里，团队总是碰到一种低效做法：

Agent 把 Electron 主进程的代码导入到渲染进程，结果任务执行时间变长，界面出现延迟。

在 Grok Bot 里，现在是文件夹结构本身告诉 Agent 它被允许做什么。渲染进程和主进程放在彼此完全不能互相导入的文件夹里——连类型也不行，两者之间唯一的桥梁，是一个存放共用类型的共享文件夹。

Lauren 在自己的副业项目里也用了这一招：任何名为 `tick.hot.ts` 的文件都会在每一拍（tick）运行，因此不允许分配内存。

![幻灯：directory structure is a form of context，展示 electron-renderer 与 electron-main 的隔离，以及副业项目中的 tick.hot.ts](../../assets/images/all-code-is-slop/17-body-2121315480103460864.jpg)

## 当 Agent 开始找借口

最让 Lauren 吃惊的，是 Agent 使用 Markdown 的方式。它们把帮助文件、注释和备忘，当成解释自己为什么没按应有方式做事的地方。或者恰恰相反：你只给了一条很小的指令，它们却把它当成此后再不可破的铁律。

如果不加以约束，就会出现这样的事：

9 月 9 日，有位开发者用一次匆忙的 `setTimeout` 调用修好了界面闪烁，并留下注释说，正经的修复「需要更大的改动」。

10 月 3 日，同样的权宜之计被复制进一个共享模块。

到 10 月 17 日，应用里已经有了 183 个定时器。

这些被飞快创建又销毁的定时器，迫使系统进行密集的垃圾回收，表现为卡顿和掉帧。

一次由一条注释圆过去的 SLOP 修复，大约五周就传遍了整个应用。

**RULE 3：不要让 Agent 在 Markdown 里写那些没人要求它们写的东西。**

![幻灯：stop agents from writing unsolicited markdown](../../assets/images/all-code-is-slop/13-body-2121315564811644928.jpg)

![时间线幻灯 quick fixes considered harmful：9 月 9 日用 setTimeout 修闪烁，10 月 3 日进入共享模块，10 月 17 日达到 183 个定时器](../../assets/images/all-code-is-slop/11-body-2121315749423915009.jpg)

正因如此，Grok Bot 团队删掉了几乎全部注释。

注释会过时，人们很少去读，开发者又用它们为糟糕的代码开脱。

最糟的是，注释方面的规范根本无法强制执行。

7 月 31 日，代码库里有 65,824 条注释；今天只剩 1,227 条。

如果你也想这么做，Lauren 的 pstack 插件里有一条专门为此准备的 `/no-comments` 命令：[github.com/cursor/plugins](https://github.com/cursor/plugins/blob/main/pstack/skills/no-comments/SKILL.md)

**RULE 4：用 Agent 写代码时，永远不要写注释。**

这并不适用于你自己写的代码，也不适用于学习过程。此外，如果你在团队里工作，多半仍 **不得不** 写注释，因为这一直是通行做法。

但随着时间推移，我们很可能会离开这种惯例，再也不写注释。

![柱状图幻灯 comments are liabilities：7 月 31 日 65,824 条，今天 1,227 条](../../assets/images/all-code-is-slop/12-body-2121315826838159360.jpg)

## 那条改变一切的规则

整场演讲最重要的收获是：

**IMPORTANT RULE：每当你修正 Agent 的代码时，不要再往规则文件里加一行。**

把这次修正变成一条 lint 规则，或重构代码，让这种错误再也无法出现。她团队里的自定义 lint 规则，从 7 月的 7 条增加到 11 月的 167 条；每一条都代表一个再也无须靠人去发现的错误。

经常这样做，你会发现需要检查的东西越来越少。到某一刻，你会意识到几乎没什么可查了——也正是在那时，Agent 才能开始把大部分工作自行提交上去。

![阶梯图幻灯 whenever you correct your agent：规则数量升至 167，下方写着 lint against it or categorically eliminate the problem](../../assets/images/all-code-is-slop/10-body-2121315931452506113.jpg)

## 验证是最重要的一步

第二条重要的教训，关乎代码审查。

在 Grok Bot 团队，代码审查现在主要是分析辅助材料：视频、截图、图表，以及形式化证明。

而绝不是去读每一行代码。

![幻灯：verification is the most important step](../../assets/images/all-code-is-slop/20-body-2121316039766257666.jpg)

为了说明这一点为什么重要，Lauren 引用了 Cindy Sridharan（@copyconstruct）相隔六个月的两则帖子。

5 月，Cindy 感到沮丧：团队合并了若干由 AI 生成、却含有细微错误的 PR，修好它们花了数天人工审查。

她的结论是：把后续返工的时间也算进去，「速度」其实并没有提高。

![Cindy Sridharan 2026 年 5 月 15 日帖子截图，讨论 AI 生成的 PR 与所谓 velocity](../../assets/images/all-code-is-slop/02-body-2121316135941615616.jpg)

到了 11 月，她回到那个判断，并写道，那些问题她已不再遇到。

改变的只有一件事：她建立起了恰当的验证流程。

她如今每天大约 70% 的 token 花在验证补丁上，只有 20% 到 30% 用于编写补丁。

Lauren 说，这准确地反映了她自己的经验。

![Cindy Sridharan 2026 年 11 月 5 日帖子截图，称六个月前遇到的问题现在已不再出现](../../assets/images/all-code-is-slop/08-body-2121316283182657536.jpg)

Cindy 所说的「验证」，是一套覆盖各阶段的综合方法：从单元测试、发布前的模糊测试，到「金丝雀」发布，再到发布后的监控。

有意思的是，这些都不是新东西。

清单上的每一项，都是经典的软件开发方法，只是从前实施和维护起来成本太高、太费人力。

Agent 让它们变得可及，因此 Lauren 认为，我们正在进入测试的「黄金时代」。

![Cindy 帖子配图：从发布前测试到发布后监控的方法清单](../../assets/images/all-code-is-slop/09-body-2121316417379479552.jpg)

## 让 Agent 检查自己的工作

在 Grok Bot 团队，测试从运行阶段就开始：Agent 必须能启动真正的应用，并核验自己工作的结果。

这靠两个组件成为可能：

1. Function Map（功能地图）

   它说明有哪些功能、用户如何到达这些功能，以及什么可以证明每一项都能正常工作。

2. 命令行工具

   它通过按名称点击按钮来控制正在运行的应用，截取屏幕，并把截图存为证据。

这些工具可以复用，因而也能节省 token，因为 Agent 不必每次重新造一遍。

在 pstack 里，有一条 `/create-verification-skill` 命令，用来配置这个流程。

![幻灯 runtime verification：功能地图与命令行工具，标题为 agent checks its own work](../../assets/images/all-code-is-slop/03-body-2121316512250388480.jpg)

此外，团队也在试验形式化验证：

他们用 TLA+ 为状态机建模，例如跨设备同步的通知，并检查所有可能的状态都得到了处理。

他们用 Lean 从代码生成证明，例如确保自研的虚拟化库不会引起闪烁或抖动。

Lauren 很谨慎，避免把它称为「万灵药」，因为这只是又一层；不过它已经帮助找出了真正的缺陷。

pstack 里也有 `/create-formal-verification-skill` 命令。

![幻灯 formal verification：左侧 TLA+ 为状态机建模，右侧 Lean 为代码写证明](../../assets/images/all-code-is-slop/18-body-2121316612490088448.jpg)

最后一步，是用 Bombadil 库按界面的性质来测试界面本身：它用随机输入对应用做高负载测试，以找出潜在故障。

链接：[github.com/antithesishq/bombadil](https://github.com/antithesishq/bombadil)。

![Bombadil 演示截图，并标注 github.com/antithesishq/bombadil](../../assets/images/all-code-is-slop/14-body-2121316733692895232.jpg)

## 这一切加起来意味着什么

那么，这些努力给 Grok Bot 团队带来了什么？

上个月，他们向生产环境推送了约 11,000 个 PR，现在大约每天发布一个新的稳定版。

补入的演讲幻灯「grok bot team merged 11k PRs in oct」给出了团队月度合并数：6 月 809 个，7 月 1,784 个，8 月 4,203 个，9 月 5,648 个，10 月 10,926 个，这五个月合计 23,370 个。

![补入的演讲幻灯：grok bot team merged 11k PRs in oct，6 月至 10 月柱状图，合计 23,370 个](../../assets/images/all-code-is-slop/supp-team-prs-2121056324553162753.jpg)

同一组补入的幻灯里，桌面端月度发版为：8 月自发布起 7 次（间隔中位数 44 小时），9 月 19 次（25 小时），10 月 15 次（28 小时），合计 41 次。

![补入的演讲幻灯：desktop app releases a month，并标出各月发版间隔中位数](../../assets/images/all-code-is-slop/supp-releases-2121056241115942912.jpg)

仅 10 月，就有 227 人至少提交过一个 PR。

补入的幻灯「everyone is more productive」显示，提交过 PR 的人数从 6 月 15 人增至 10 月 227 人；10 月其中 1 人提交 1,000 个以上，22 人提交 100–999 个，其余分布在 10–99、2–9 与只提交 1 个。图上还标了「launch, aug 11」。

![补入的演讲幻灯：everyone is more productive，按每月人数与人均 PR 数量分层](../../assets/images/all-code-is-slop/supp-contributors-2121056181057658880.jpg)

幻灯「revert rate」标明的口径是被回滚的提交占比：6 月 0.98%，10 月 0.47%。

![补入的演讲幻灯：revert rate，纵轴为 % of commits reverted](../../assets/images/all-code-is-slop/supp-revert-rate-2121056038849847296.jpg)

应用也确实随着时间变快了：启动、文本输入，以及打开和切换会话，都比项目刚上线时更快。

补入的性能对照幻灯「velocity without compromise」也写出了变快的部分，例如冷启动从 5 月的 2,304 毫秒降到 1,395 毫秒，短聊天打字延迟中位数从 3.8 毫秒降到 2.8 毫秒；但并非所有指标都在变好，空闲内存从 488 MiB 升到 545 MiB，空闲 CPU 从 0.40% 升到 0.80%，启动时加载的 JS+CSS 从 2.0 MB 升到 7.7 MB，调整窗口大小也变慢了。

![补入的演讲幻灯：velocity without compromise，5 月与现在的性能对照，含变快与变慢的指标](../../assets/images/all-code-is-slop/supp-performance-2121055944813457409.jpg)

每次团队发布新版本，Grok Bot 都会自动跑起那个 Cursor 项目——它会像真人一样使用应用，找出缺陷，为每一个缺陷开出修复，并自行提交这些修复。

补入的幻灯「grok bot as your outer loop」把外循环画了出来：X 上的反馈、Linear 工单、Slack 消息、定时任务、Datadog/Sentry 告警等，先进入全队共用的 Team Bot，再进入「Agent 写好代码、Agent 自己验证」的内循环。

![补入的演讲幻灯：grok bot as your outer loop，外循环触发源进入共享 Team Bot，再进入内循环](../../assets/images/all-code-is-slop/supp-outer-loop-2121055684242427905.jpg)

之所以能这样，只是因为代码库现在已经足够好，大多数 PR 默认就是高质量的。

## 这对你意味着什么

请记住这些规则：

RULE 1：你的代码就是 Agent 的记忆。

RULE 2：你仍然应该时不时读一读代码。

RULE 3：不要让 Agent 在 Markdown 里写那些没人要求它们写的东西。

RULE 4：用 Agent 写代码时，永远不要写注释。

**IMPORTANT RULE：每当你修正 Agent 的代码时，不要再往规则文件里加一行。**

## Lauren 的收束

如果你的 Agent 循环产出的是「垃圾」，把它自动化也解决不了任何问题：只会带来更多「垃圾」，外加资源浪费。

补入的幻灯「don't automate a bad loop」把这一点写在了页脚：先改进你的循环，再去自动化。

![补入的演讲幻灯：don't automate a bad loop，页脚写着 improve your loop before automating](../../assets/images/all-code-is-slop/supp-dont-automate-2121055776500260864.jpg)

在动手建造自己的「软件工厂」之前，先把地基打牢：把每一次调整变成检查，而不是一条规则；禁止那些太容易被滥用的写法；让文件夹结构自己传达上下文；去掉注释，并让你的 Agent 证明自己的工作是有效的。

她花了六个月才走到这一步；她保证，你所需的时间会短得多。

演讲结束页把标题改成了「all code is slop (except yours)」。

![补入的演讲结束页：all code is slop (except yours)](../../assets/images/all-code-is-slop/supp-except-yours-2121054983520993280.png)

P.S. 我经常拆解这类关于 AI 与 Agent 的内容。

想在信息流里看到下一篇，请关注我 [@0x_kaize](https://x.com/0x_kaize)。
