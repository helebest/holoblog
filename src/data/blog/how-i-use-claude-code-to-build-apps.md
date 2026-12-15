---
title: 我如何用 Claude Code 构建应用
pubDatetime: 2026-12-15T15:18:00+08:00
author: Addy Osmani（@addyosmani）
sourceType: translation
translationOf: https://x.com/addyosmani/status/2132737146096353512
tags:
  - AI 智能体
  - 译文
description: 翻译转载 Addy Osmani（@addyosmani）原文：作者以自己用 Claude Code 做出的圣诞单板滑雪游戏 Shred The Halls 为例，分享 10 条构建应用的技巧：要有雄心、一次交出整个构建；通过项目让协调者指挥多个线程；把应用做成 Claude 能自己玩、自己验证的样子；在 artifact 里做品味决定；按任务类型决定告诉子 Agent 多少；用 TLA+ 检查状态机；把工作交给云端；像收件箱一样管理本地会话；放心让它压缩上下文；让 Claude 搭建你自己的工作环境。
ogImage: ../../assets/images/how-i-use-claude-code-to-build-apps/01-cover.png
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How I use Claude Code to build apps](https://x.com/addyosmani/status/2132737146096353512)，作者 Addy Osmani（[@addyosmani](https://x.com/addyosmani)），发布于 2026 年 12 月 15 日 15:18（北京时间）。

---

![封面图：橙色背景，左侧是黑色衬线字标题「How I use Claude Code to build apps」（我如何用 Claude Code 构建应用），右侧是一座黑色雪山，白色山顶上有一条橙色虚线小路从山脚蜿蜒通向峰顶。](../../assets/images/how-i-use-claude-code-to-build-apps/01-cover.png)

<strong>太长不看：要有雄心。挑一个你觉得 Claude 搞不定的大任务，一次性全交给它。然后给 Claude 一个验证自己工作的办法，比如让它把应用跑起来亲自试一试。Claude 卡住时，问问它当时缺了什么，把缺的东西补上，这样下一次它不用你插手也能走得更远。</strong>

我刚用 Claude Code 做了一款圣诞单板滑雪游戏，名叫 [Shred The Halls](https://claude.ai/artifact/ACwVjAUcdEe4EzqNKdE4YD)。我想借这个机会，带你看看我用 Claude 构建应用的一种做法。希望其中有些建议能帮到你。

![视频截图：Shred The Halls 预告片的片尾画面。夜色中的雪山小镇，极光与烟花映亮天空，中央是一棵挂满彩灯的圣诞树，左侧是白色大字「SHRED」和橙色条幅上的「THE HALLS」。](../../assets/images/how-i-use-claude-code-to-build-apps/02-trailer-screenshot.jpg)

视频：[在 X 上观看原视频（约 47 秒）](https://x.com/addyosmani/status/2132737146096353512)

在游戏里，你扮演 Claude Code 的吉祥物 Clawd，从阳光明媚的山顶一路滑下，飞越一列行驶中的火车，在冰洞里一路滑轨穿过，最后落到极光下的小镇里，这一切都在一个浏览器标签页里完成。

![左侧是 Claude Code 桌面应用的「Christmas snowboarding game」会话，可见开篇提示词和 Claude 的进度汇报：先做山和刻滑手感，再做四名滑手、三种模式和对手，三公里全程滑完没有卡住，开始渲染 17 个镜头的预告片，游戏已可在 localhost:5173 上玩；右侧浏览器里，Clawd 正穿过一个圣诞花环，屏幕显示 48,250 分、第 2 名、55 mph 和「CLAWDCOPTER」字样。](../../assets/images/how-i-use-claude-code-to-build-apps/03-clawdcopter.jpg)

<em>正在施展 Clawdcopter 的 Clawd。屏幕上是真实的 Claude Code，游戏画面也是真实的游戏。</em>

对我来说，这款游戏最酷的地方在于，Claude 给了自己玩这款游戏的能力。这是我[验证](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)闭环的一部分。

为了写这篇文章，它从山上滑了 36 趟，总共只花了大约 10 秒，结果发现四名滑手里有两名只要一直按住向上方向键就能赢下比赛。换作平时，这得由我自己玩出来，然后再发第二条消息。

如果一个会话每五分钟就要你催一次，你能同时跑两三个。如果一天只需要你管一两次，你就能同时跑几十个。所以每当我确实需要介入时，我都会问自己：「Claude 当时缺了什么？」然后尽力在下一次给它补齐。

下面是 10 条技巧，涵盖终端和桌面应用、本地和云端环境。我会用这个业余项目来举例，因为里面的一切都可以公开分享。我们团队里每个人的工作流都略有不同，你挑适合自己的用就行。

## 1. 要有雄心，把整个构建一次交给它

大多数人向 Claude 提的要求，只是它实际能力的一小部分。

我之前写过如何对 Agent [更有雄心](https://x.com/addyosmani/status/2128026328871952420)。以前模型还比较弱，我们摸索出了把工作拆成小块的办法，这个习惯一直留到了现在。Shred The Halls 有四名滑手、三种模式和三公里长的山道。但与其为此来回拉扯 50 次，不如一上来就用这样一段话开头：

```text
Build a 3D Christmas snowboarding game where I can ride as Clawd.
Start on a sunny summit and finish in a village under the northern
lights. Carving should feel fast and big jumps should feel huge. It
has to work on my phone. Play it yourself, then cut me a trailer.

Keep in mind that I need this to have an incredibly high bar for
detail and quality. I want the sound effects and the music to be
amazing.
```

```caption
做一款 3D 圣诞单板滑雪游戏，让我能扮演 Clawd 滑雪。从阳光明媚的山顶出发，终点是北极光下的一座小镇。刻滑要有速度感，大跳台要跳得够高够爽。必须能在我的手机上运行。你自己先玩一遍，然后给我剪一支预告片。
记住，我要求它在细节和品质上达到极高的标准。我希望音效和音乐都非常出色。
```

注意，这里完全没有提到任何框架或物理引擎。

这段提示词只描述了玩起来的感觉，而这种感觉是由许多细微的决定堆出来的。当你从最大的跳台腾空而起时，游戏会放慢到大约一半速度，镜头拉远，音乐也会变得低沉发闷。只要你向 Claude 讲清你最看重什么，它就能自己做出这类判断。哪怕是在一个有十年历史的老代码库里，你也可以用同样的技巧：

```text
Checkout feels slow on cheap Android phones. Find out why and get it
under two seconds without changing the payments API. Send me a
recording of before and after.
```

```caption
结账流程在廉价安卓手机上感觉很慢。找出原因，在不改动支付 API 的前提下把它压到两秒以内。把改动前后的录屏发给我。
```

我喜欢在提示词里要求提供录屏，因为要录屏，Claude 就必须亲自把应用跑起来用一遍。

比如 Shred The Halls 的预告片，用的就是游戏本身的物理系统和渲染器。所以不真的从火车上飞过去，你就录不到飞越火车的镜头。

我还会试着提出超出你想象的要求。做 Shred The Halls 时，我告诉 Claude，等它做完之后，我希望它把游戏再提升 5 到 10 倍。拿一个你觉得已经不错、但还能更进一步的东西试试：

```text
this page is fast, but I think there's a 10x speedup we've missed. Go
find it. Don't change the core functionality of the app and show me
the before/after timings
```

```caption
这个页面已经很快了，但我觉得还有一个 10 倍的提速被我们漏掉了。去把它找出来。不要改变应用的核心功能，并给我看改动前后的耗时。
```

还写不出这第一段话？那就让 Claude 围绕这件事对你做一次访谈，再让它把你的回答整理成文。那些你一时答不上来的问题，恰恰最值得在它动手构建之前先理清楚。

<em>注：真正好玩的游戏需要用心设计，包括角色、世界观和关卡，如果你希望它耐玩到让人反复打开，就更是如此。这里的思路与此并不冲突，只是看你愿意在前期投入多少时间来提升最终效果。</em>

## 2. 跟一个 Claude 对话，让它去指挥其他的

要构建更复杂的东西时，可以把它放进 Claude 的[项目（project）](https://code.claude.com/docs/en/claude-projects)里。项目就是与一个协调者展开的长期对话。协调者会把任务派发给各个线程，每个线程都是一个完整的 Claude Code 会话，默认运行在各自独立的云端机器上。协调者会阅读它们的汇报，同时随时待命回应你。

这样你操作起来就能更随性一些。比如，你可以先把游戏试玩几遍，记下发现的问题（像是雪崩时画面卡顿、极光太暗），顺便决定怎么改（比如要不要加上和自己的幽灵竞速），然后把这些一股脑塞进同一条提示词里。过后再发现烟花掉帧时，协调者会判断该把这个更新交给哪个线程。

![Claude 桌面应用里的「Shred The Halls」项目：用户发了一条消息，说跑了几趟后发现雪崩在手机上卡顿、极光可以更亮、想和自己的幽灵比赛，还要试着把暂停菜单弄坏；Claude 为每件事各开了一个线程。用户又补了一句「村里的烟花也掉帧」，Claude 回复说两者都用粒子系统，已转给正在做性能分析的那个线程。右侧线程面板显示：「Brighten the aurora」待审阅并附上前后对比帧（#14），「Add a ghost rider」在等用户回答（最快一趟，还是最高分？我会选最快），另有两个线程仍在进行中。](../../assets/images/how-i-use-claude-code-to-build-apps/04-project-threads.jpg)

<em>一条消息变成了四个线程，后续的问题被交给了已经掌握相关上下文的那个线程。</em>

在项目的指令里，你可以规定 Claude 什么时候该来打断你：

```text
If it's easy to undo, just make the call and let me know what it was.
If you want to change the save format, or merge, ask me first and say what you'd pick. Anything touching the same files, like board physics, stays in the same thread. Commit and push as you go, and leave me a build I can try.
```

```caption
如果容易撤销，就直接拍板，然后告诉我你做了什么决定。
如果你想改存档格式，或者要合并，先问我，并说说你会怎么选。凡是涉及同一批文件的改动，比如雪板物理，都留在同一个线程里。边做边提交、推送，给我留一个可以试玩的构建版本。
```

[项目](https://x.com/ClaudeDevs/status/2108621476538781878)在桌面端、网页端和移动端都可以使用。在终端里，你可以让单个会话的表现很像一个项目：「你是协调者。把每个任务交给一个后台子 Agent，各自在独立的 git worktree 里进行，并检查交回来的结果。」（英文原文：You’re the orchestrator. Hand each task to a background subagent in its own git worktree, and check what comes back.）

## 3. 把应用做成 Claude 能用的样子

如果整篇文章你只打算采纳一条建议，那就选这一条。Shred The Halls 内置了带种子的随机数、可逐帧步进的时钟，以及直接从对手滑手那里照搬过来的自动驾驶。这意味着 Claude 可以把任意一名滑手放到山上的任意位置，并在任意一帧暂停。

![三张卡片：「Cocoa Express Gap」（从 1,070 米处以 Holly 出发），画面是一列红色火车穿过雪地高架桥；「Crystal Cavern」（从 1,925 米处以 Clawd 出发），画面是 Clawd 在冰洞里滑行；「Santa’s Leap」（从 2,530 米处以 Clawd 出发），画面是 Clawd 在极光下腾空，旁边是圣诞老人的雪橇。](../../assets/images/how-i-use-claude-code-to-build-apps/05-santas-leap.jpg)

<em>为了检查 Santa’s Leap，Claude 直接跳过了前两公里半。</em>

它还能在不渲染画面的情况下直接运行游戏，因此在 10 秒内就滑完了 36 趟，相当于大约一小时的滑雪量。靠着这个能力，它用三种不同的玩法测遍了滑手和模式的每一种组合：

![表格「Claude 是怎么玩的」：完全自动驾驶，赢下 4 场比赛中的 4 场，躲过 4 次雪崩中的 4 次，自由式最高分 621,510；只按住向上方向键，赢下 4 场中的 2 场，躲过 4 次雪崩中的 4 次，自由式最高分 14,597；什么都不碰，赢下 0 场，躲过 0 次雪崩，自由式最高分 17,585。](../../assets/images/how-i-use-claude-code-to-build-apps/06-playtest-table.jpg)

你的应用可能需要一个预置好数据的数据库、一个测试用户，以及能直接跳转到各种冷门状态的链接。在开发下一个功能之前，先让 Claude 把这些搭好，后面所有会话都能跟着受益。在桌面端，Claude 可以在浏览器面板里验证自己的改动；在终端里，可以试试 /verify。

想把启动应用的方式固定下来，可以创建[一个名为 verify 的 skill](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)，放进 .claude/skills/。对这款游戏而言，里面写的就是如何启动游戏、选一名滑手，再直接跳到 Santa’s Leap。Claude 知道在提交改动前要先使用这个 verify skill。

一旦 Claude 能够衡量某件事，你就可以给它设一个目标：

```text
/goal no rider can win the race by only holding the up arrow, and the
autopilot still wins with all four. No edits to board handling or the test. Print the standings each round. Or stop after 25 turns.
```

```caption
/goal 任何滑手都不能只靠按住向上方向键赢得比赛，而自动驾驶操控四名滑手时仍然都能获胜。不要修改雪板操控或测试。每一轮都打印排名。否则在 25 轮后停止。
```

[设定目标](https://code.claude.com/docs/en/goal)之后，每轮结束时都会有另一个模型进行检查，只要目标没达成，就会把 Claude 打回去重做。那个模型只能看到对话内容，所以一定要让 Claude 把证据打印出来。你还得明确规定哪些东西不能改，因为最容易钻的空子，就是把比赛改成谁都赢不了。

另外，千万别让 Claude 动测试。如果一次改动能把评判自己的检查标准也改掉，那这项检查就已经失效了。

![示意图「Claude 能测试这款游戏，是因为游戏允许它玩」：第 1 步，给 Claude 一个入口：带种子的随机数、可以步进的时钟、自动驾驶；第 2 步，玩遍每一种组合：3 种模式，每种用 3 种方式玩，4 名滑手，约 10 秒跑完 36 趟；第 3 步，看谁赢了比赛：自动驾驶 4 场全胜，只按向上键赢 2 场，不按任何键 0 场，结论是「一个键就能赢比赛」；再从这里设一个 /goal，修改游戏，重新再玩。底注：Claude 的 36 趟试玩，以及由此得出的目标。](../../assets/images/how-i-use-claude-code-to-build-apps/07-playtest-diagram.jpg)

## 4. 在 artifact 里做决定

光看计划书，我可判断不出镜头该放在 Clawd 身后 3.4 米还是 7 米。但只要上板滑上五秒钟，我立刻就能感觉到。

所以每当遇到涉及品味的问题，就让它做一个 [artifact](https://code.claude.com/docs/en/artifacts)。这是 Claude 从终端或桌面端发布到私密链接上的实时页面。

```text
Make an artifact with three cameras for Aurora Woods. Add sliders
for anything you had to guess, and a button that copies my choices
as a prompt.
```

```caption
为 Aurora Woods 做一个带三种镜头的 artifact。凡是你不得不靠猜的参数，都加上滑块；再加一个按钮，把我的选择复制成一段提示词。
```

有些 artifact 可以长期保留，让 Claude 随着开发进度自动更新；另一些则是用完即扔的短期工具，专门用来快速拍板。

![Claude 桌面应用里名为「Camera options」的 artifact，标题是「Which camera feels right?」（哪种镜头感觉对？），副标题「Aurora Woods 里的同一时刻。选一个镜头，然后微调」。三张截图并排：Chase（快，而且你仍能看清路线），Wide（容易看到礼物，Clawd 很小），Close（感觉最快，画面里大多是帽子）。下方有距离 3.4 米、高度 1.6 米、基础视野 56° 三个滑块，以及「Copy as prompt」按钮。](../../assets/images/how-i-use-claude-code-to-build-apps/08-camera-artifact.jpg)

<em>一个只为一次决定而做的一次性工具。这是游戏的三种镜头，取自同一趟滑行中的同一时刻。</em>

我的同事 Felix Rieseberg [重新设计他的网站](https://felixrieseberg.com/made-by-mechanical-means/)时，做了大约 25 个原型，又针对自己喜欢的几个各要了五种变体。整个项目大约用了 60 个线程，而且大部分工作都是他在手机上完成的。

不过你还是得亲自玩一玩。Claude 能告诉你，只按一个键就能甩开雪崩。但这到底是太简单了，还是对圣诞节清晨玩游戏的五岁小孩来说刚刚好，得由你来拿主意。

如果是做全新的应用，可以先让它生成一个页面，让你能逐一点击主要界面的交互流程，改到满意为止，再让 Claude 照着它做出真正的应用。

## 5. 让子 Agent 互相辩驳

我不需要一张 Agent 组织架构图。Claude 自己就能把活拆开，而且很多时候单个 Agent 就够用了。这篇文章里的全部试玩测试，就是在一个没开任何子 Agent 的会话里跑完的。当你确实需要用到多个 Agent 时，重点在于想清楚该给每个 Agent 多少信息：

- <strong>如果是支线任务，就给它完整的上下文。</strong>在终端里，/subtask 会启动一个掌握你整段对话的子 Agent，做完后把结果交回来。或者，如果你想试试更陡的 U 型池，可以用 /fork 把当前对话克隆到一个新会话里。

- <strong>如果是评审，就几乎什么都别告诉它。</strong>一个全新的子 Agent 完全不知道你的代码为什么应该能正常工作，所以直接把应用丢给它，让它想办法弄坏。一个从没见过我那段构建对话的 Claude 就发现：按 V 切换到 Wide 镜头后，暂停菜单里显示的依然是「Chase camera」。/code-review 会针对一个 diff 帮你做这种评审。只是别让它没完没了地跑下去。我们自己的一个 PR 曾在一夜之间经历了[五十多轮](https://claude.dev/blog/solving-code-review-at-anthropic/)评审和修复，直到作者主动叫停。如果三轮过后它还在不断发现问题，就退一步，重新考虑你的做法。

- <strong>如果是大范围排查，就只给它一小块。</strong>说一句「Use a workflow」（用一个工作流），Claude 就会[写一个脚本](https://code.claude.com/docs/en/workflows)来运行这些 Agent，好让山脚下的小镇也能得到和山顶一样的关照。（如果你用的是 Pro，需要在 /config 里打开 Dynamic workflows。）

```text
Use a workflow to stress test all nine zones of the mountain: land
upside down, hit rails sideways, pause in midair. Delegate each finding
to a new agent that attempts to disprove it. Output only findings that
can be reproduced.
```

```caption
用一个工作流对这座山的全部九个区域做压力测试：倒着落地、侧着撞上滑轨、在半空中暂停。把每一项发现委派给一个新的 Agent，让它设法证伪。只输出能够复现的发现。
```

最后两句千万别删，否则你整个下午都得耗在逐一核实一堆看似合理的 bug 报告上。

![示意图「每个子 Agent 需要知道多少，取决于它的工作」：支线任务，告诉它一切，/subtask，它从你所在的地方接着做；评审，几乎什么都别告诉它，交给一个全新的子 Agent 一个「待弄坏的应用」，它不能只听你说；大范围排查，给每个 Agent 一小块，九个区域各配一个 Agent，说「Use a workflow」，由其他 Agent 核查每一项发现。底注：针对每种工作该告诉子 Agent 什么。](../../assets/images/how-i-use-claude-code-to-build-apps/09-subagent-context.png)

## 6. 用 TLA+ 检查你的状态机

有些 bug 只会在某种从来没人试过的特定事件顺序下才冒出来。

用 TLA+ 时，你定义系统的各种状态，再由模型检查器去探索所有可能的顺序。我们大多数人都没时间去学 TLA+，但现在你可以让 Claude 替你写。

Claude Code 的创造者 Boris Cherny 就用证明语言 Lean 对 Claude Agent SDK 做过类似的事。短短几条提示词，[产出了 16 个修复 bug 的 PR](https://x.com/bcherny/status/2102543349102338309)。

为了写这篇文章，Claude 用 TLA+ 检查了 Shred The Halls。它留意到滑完一趟和保存成绩之间存在一个空档，于是写了一个 18 行的模型，并在其中定下一条规则：滑完的一趟永远要算数。检查器只用了四步就打破了这条规则。

![Claude Code 终端截图：用户输入「use tla+ to model the game's screens and saves. reproduce what you find」（用 TLA+ 为游戏的界面和存档建模，并复现你发现的问题）。Claude 写出 Run.tla 并运行 TLC，报告不变式 FinishedRunsCount 被违反；运行 node play.mjs --pause-at-finish，得分 496,682，保存的最高分为 0。随后列出丢掉新高分的四步：DropIn 开始一趟；Finish 冲过终点线，开始 3 秒庆祝；Pause 计时停止，成绩仍未保存；Restart 这一趟被重置，成绩消失。它说会让 pause() 在完赛后直接跳到结果页，再次运行模型检查，未发现错误，「有了这个改动，滑完的一趟永远算数」。](../../assets/images/how-i-use-claude-code-to-build-apps/10-tla-terminal.png)

玩家冲过终点后，会有三秒钟的庆祝，之后才保存成绩。如果正好在这段时间里按下暂停，再点「重新开始」，成绩就会被直接删掉。Claude 在浏览器里复现了这个问题：它以 496,682 分赢下比赛，个人最佳成绩却显示为零。

![示意图「庆祝期间重新开始，成绩永远不会被保存」：预期的流程是从起点出发，冲过终点线后进入三秒庆祝，结束时保存，得到 496,682 分；Claude 发现的情况是冲过终点线后，在庆祝期间暂停并重新开始，保存这一步永远不会执行，一趟新的滑行在保存之前就开始了，最高分为 0。底注：TLA+ 发现、并在浏览器中复现的丢失成绩。](../../assets/images/how-i-use-claude-code-to-build-apps/11-lost-score.jpg)

修复它只需要一行代码。这个 bug 在那 36 趟测试里一次都没出现过，因为自动驾驶永远不会不耐烦。如果你正在写自动保存、重试或同步之类的逻辑：

```text
Model the sync logic in TLA+. State the invariants in English.
Reproduce each counterexample in the actual implementation, and only then fix it.
```

```caption
用 TLA+ 为同步逻辑建模。用英文写出各项不变式。
在实际实现中复现每一个反例，然后再去修复。
```

TLA+ 适合查顺序问题，Lean 则用来证明对所有输入都成立的性质（比如连击倍数永远不超过 10，或者退款永远不超过扣款）。不过无论用哪一种，你测的都是代码的一个模型，所以模型本身也可能出错。一定要读懂里面的规则，并且坚持要求先复现。

如果你不想碰 TLA+，[属性测试](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)也是让 Agent 保持诚实的好办法。写下一条你认为不可能失败的陈述（「滑完的一趟永远算数」），再用 fast-check 或 Hypothesis 这样的库生成成千上万个输入，把暂停、重开都算进去，设法证明它不成立。

## 7. 合上笔记本

Shred The Halls 的预告片包含 17 个镜头、1,400 帧画面，是一帧一帧画出来的。这活儿完全不需要有人在旁边盯着，这篇文章里所有的试玩测试也都是在云端跑完的。

[云端会话](https://claude.dev/blog/claude-code-in-the-cloud/)的好处在于，合上笔记本后它们依然会继续运行，而且你在哪里都能回复它们。我很喜欢出了门还能用手机接着改这款游戏。当你还需要对已做出来的东西给出反馈时，就继续亲自参与；一旦你知道「完成」意味着什么，就可以放手交出去。

![Claude 桌面应用里的「Carving feel」会话：会话菜单展开到 More 子菜单，「Continue in cloud」（在云端继续）一项被高亮，下面还有「Keep awake for this session」。对话中用户说「That feels right. What’s left?」（感觉对了，还剩什么？），Claude 回答新的边缘抓地已提交推送，理由写在 NOTES.md 里，剩下的是用新物理重新渲染预告片：17 个镜头、1,400 帧，不需要你的机器。右侧浏览器里，Clawd 正滑过夜晚挂满彩灯的小镇。](../../assets/images/how-i-use-claude-code-to-build-apps/12-continue-in-cloud.jpg)

<em>调好刻滑手感，再把预告片交给云端。</em>

只要电脑保持唤醒，你也可以离开正在本地进行的开发。

![表格：把工作交给云端，终端里先推送，再运行 claude --cloud "render the trailer"，桌面端在会话的 ⋯ 菜单里选 Continue in cloud；从手机启动本地工作，终端里运行 claude remote-control --spawn worktree，桌面端打开 Let your phone and claude.ai start sessions here（在 Settings 的 Code 里；Team 和 Enterprise 版需要组织开通 Projects，并由 Owner 先打开 Remote Control）；让本地工作持续运行（不合盖），终端里在 macOS 上给命令加 caffeinate -i 前缀，桌面端无需设置，Keep computer awake while Claude works 默认开启。](../../assets/images/how-i-use-claude-code-to-build-apps/13-cloud-local-table.jpg)

![Claude 桌面应用 Settings 的 Code 页面：「Let your phone and claude.ai start sessions here」已开启，说明从手机或 claude.ai 发起的会话会在这台电脑上运行；「Sessions with no folder」和「Let cloud sessions run commands here in auto mode」未开启；Folders (1)；Sleep 部分「Keep computer awake while Claude works」（仅限本地）、「Keep awake on battery power」和「Keep this computer awake for Remote Control」均已开启。](../../assets/images/how-i-use-claude-code-to-build-apps/14-settings-remote.jpg)

机器连好之后，你就可以在同一个项目里同时使用两种环境。比如，某个任务需要连你的 VPN，或者要用模拟器验证触控输入，你就可以指定让那个线程在你本机上运行。

离开之前，务必保护好主分支，并设置好 auto mode。云端项目线程不会应用你仓库里的 hooks 或权限规则，所以要把必需的检查放进 CI，并尽量少共享密钥。关于设置的起步做法，可以参考 Claude Code 的[最佳实践](https://code.claude.com/docs/en/best-practices)。

对于本地会话，你还可以更进一步，把任何无法挽回的操作（比如丢弃未提交的改动）加进[拒绝规则](https://code.claude.com/docs/en/permissions)。Claude Code 会在 auto mode 介入之前先检查这些规则。

## 8. 像对待收件箱一样对待本地会话

有时候在本地跑才是最稳妥的。在我那个没有 GPU 的云端会话里，Shred The Halls 渲染一帧就要花一到三秒。拿来截张图还够用，但它没法告诉我雪崩画面到底流不流畅。

在终端里，运行 claude agents 就能查看[你所有后台会话的列表](https://code.claude.com/docs/en/agent-view)。你也可以直接输入一个任务来启动新会话，它会先进入一个全新的 worktree，再开始做改动。

![终端运行 claude agents 的界面：Claude Code v2.1.345，新会话使用 Opus 5.5、medium effort，目录 ~/code/shred-the-halls；1 个等待输入、3 个进行中、2 个已完成。待审阅：aurora，已开 PR 并附上前后对比帧（#14）；需要输入：ghost rider，问「最快一趟，还是最高分？」；进行中：avalanche stutter 在 GPU 上分析雪花粒子，ios touch 在模拟器里测试刻滑和抓板，rival pace 在和一个只按向上键的玩家比赛；已完成：pause menu，复现了 2 个 bug 并加上失败的测试。底部是输入框「describe a task for a new session」。](../../assets/images/how-i-use-claude-code-to-build-apps/15-claude-agents.png)

在[桌面应用](https://code.claude.com/docs/en/desktop)里，Claude 可以读取你本地其他桌面会话的内容并给它们发消息。所以你可以直接问其中一个会话：「我的哪些会话需要我处理？幽灵滑手和对手节奏这两处改动会不会冲突？」然后按住 Option 点击对应的会话（Windows 和 Linux 上是 Alt），就能在分屏视图里打开它。

![桌面应用分屏：左边是 Aurora 会话，Claude 先把极光调亮到山顶看是原来的两倍、仍能透过它看到星星；用户接着问「我的哪些会话需要我？幽灵滑手和对手节奏的改动会冲突吗？」，Claude 回答只有 iOS touch 需要你，它在问手机上转向该从哪里开始；Ghost rider 和 Rival pace 确实会冲突，都改了 src/sim.js 第 22 行，建议先合并已完成的 Ghost rider，再让 Rival pace 变基。右边是 iOS touch 会话：用户说用拇指在 iPhone 上滑时转向会漂移，Claude 找到原因是拇指位置在跟屏幕上的固定点比较，并等待用户在「从拇指落点开始（推荐）」和「左侧固定按键区」之间选择。](../../assets/images/how-i-use-claude-code-to-build-apps/16-split-view.jpg)

<em>Aurora 回答了问题，iOS touch 在旁边打开，它自己的问题正等着回答。</em>

还有一些做法能让本地体验更好：

- 把开发用的 .env 文件列进 .worktreeinclude，这样[新建的 worktree](https://code.claude.com/docs/en/worktrees) 在创建时就会带上它。

- 让 Claude 给每个 worktree 分配各自的端口和数据库，免得一个会话兴冲冲地跑到另一个会话的环境里去验证雪崩。

- 如果你希望新 worktree 基于你尚未推送的提交，而不是远端的默认分支，就把 worktree.baseRef 设为 "head"。

- 如果你所在的仓库是你信任的，可以运行 /ship 来收尾一个前台终端会话。Claude 会[创建一个 PR](https://code.claude.com/docs/en/ship-command)、审查它，并一路处理 CI 失败和评审意见，直到它可以交给你合并。

不过对于任何有风险的改动，以及后续其他代码将会效仿的模式，我仍然希望[由人来阅读](https://claude.dev/blog/solving-code-review-at-anthropic/)，或者（借助 Claude 提供的证据）由人来验证。

![示意图「改动风险越高，越需要人」：菜单里的错别字，容易撤销，Claude 跑完测试、/verify 和 /code-review 后，无需任何人看，绿了就合并；新的刻滑手感，会改变游戏的感觉，检查通过后由你亲自滑一趟，看是否仍然有速度感；新的存档格式，可能抹掉所有人的雪板，检查通过后由你阅读代码，确认旧存档仍能加载。底注：一个改动合并之前，由谁来看什么的示例。](../../assets/images/how-i-use-claude-code-to-build-apps/17-risk-review.jpg)

## 9. 让它压缩上下文

对话变长之后，Claude 会用一份摘要替换它，然后接着工作。在当前的 100 万 token 模型上，这一步默认[在 40 万 token 左右](https://code.claude.com/docs/en/model-config#compaction-near-400k-on-a-1m-model)发生，我建议保持默认就行，别去动它。

摘要的问题在于会丢失一些细节，不过绝大多数情况下这并不碍事。你只需要问自己：一个新会话能否仅凭磁盘上的内容接着干下去？我无意中测过这一点。给 Shred The Halls 做试玩测试的那个会话，拥有全部游戏文件，却完全没有我们之前的对话，结果它几分钟内就顺畅滑起来了。

它它没能找回的，是背后的原因。游戏的存档名叫 clawdmus，却没人记下这是为什么。可如果你把它清理成和游戏标题一致的名字，所有玩家都会丢掉已经解锁的雪板。每次压缩过后，根目录下的 CLAUDE.md 都会被重新加载，所以我会在里面留一条笔记：

```text
On long tasks, keep a NOTES.md with the goal, what we decided and why, what didn't work, and what's next. Go read it after you compact.
Don't rename the clawdmus save key. Existing saves depend on it.
```

```caption
执行长任务时，维护一份 NOTES.md，写下目标、我们做了什么决定及其原因、哪些做法行不通，以及下一步做什么。每次压缩之后去读一遍。
不要重命名 clawdmus 这个存档键。现有存档依赖它。
```

当你转到云端，或者周一回来接着干时，这些笔记同样能帮到你。如果想从源头上避免弄得一团糟，可以用 /btw 问些旁枝问题，发现走偏了直接用 /rewind 撤销一段弯路，别跟它硬掰。你还可以告诉 Claude 你接下来打算做什么：/compact keep the carving and camera decisions, the trailer is next（保留关于刻滑和镜头的决定，下一步做预告片）。

有时候弯路走得太远，已经没法撤销了。这时候我会把这版构建直接扔掉，让 Claude 把学到的东西写下来，然后带着一段写得更好的开篇话，重开一个新会话。

## 10. 让 Claude 搭建你的工作环境

当你发现自己希望 Claude Code 能多做点什么时，直接把需求描述出来，让它[给你写一个 mod](https://claude.dev/blog/getting-started-with-claude-code-mods/)。mod 在终端和桌面端都能用。

比如，我让 Claude 做了 Blast Radius，它会在执行危险命令前先暂停，告诉我这条命令会改动什么；还做了 Token Weather，用来给我的上下文窗口做天气预报。（没错，我知道我说过让它自己压缩就好，但我就是喜欢在出发滑雪前先看一眼天气。）

![Claude Code 终端截图：用户输入「have fresh subagents try to break avalanche mode. only report what reproduces」（让全新的子 Agent 试着弄坏雪崩模式，只汇报能复现的问题）。Claude 启动了 3 个后台 Agent：雪崩在身后时暂停、完全不碰操作、一路按住一个键滑到底；三个 Agent 分别在 27 到 39 秒内完成。结论是只有一项发现能复现：四名滑手只要按住向上方向键，不转向也不加速，就都能甩开雪崩，「它本来就该这么简单吗？」底部状态栏是 Token Weather：Cloudy，上下文已用 27%（271.3k / 1M），附最近几轮的柱状图和「▲ +3.1k last turn」。](../../assets/images/how-i-use-claude-code-to-build-apps/18-token-weather.png)

<em>Token Weather 显示在提示符上方。三个子 Agent 接手雪崩测试，它们的工作不会进入主上下文。</em>

如果你发现自己在反复做同一件事，就把它自动化。同一个问题纠正过两次？直接写一条 lint 规则。有 bug 从你眼皮底下溜过去了？问问哪项检查本该抓住它，然后让 Claude 在修复的同时把这项检查加上。老是反反复复发同一条提示词？用定时任务，连第一条提示词都省了。下面是 Shred The Halls 的一支滑雪巡逻队：

```text
/schedule every night, ride Shred The Halls with every rider in every
mode. If anyone gets stuck or a high score doesn't save, open a PR
with a repro and a fix. Otherwise stop.
```

```caption
/schedule 每天晚上，用每一名滑手、在每一种模式下把 Shred The Halls 滑一遍。如果有人卡住，或者最高分没有保存下来，就开一个附带复现步骤和修复的 PR。否则就停止。
```

Claude 并不总能把每个问题都修对。如果你早上醒来，看到一个你不想合并的 PR，就把 Claude 当时缺的东西补进上面那条提示词里，好让它第二天晚上知道。等有新模型发布时，运行 /doctor prompt-audit，找出你工作环境中可以删掉的旧指令。

## 今晚就试试

要有雄心！挑一个你一直拖着没做的更大的任务。

给它写一段一整段的说明，要一段演示视频，然后去睡觉。到了早上，想清楚你想发的第二条消息是什么，再问问 Claude：如果靠它自己做到那一步，它原本需要什么。

![Pangram 的检测结果「Human-Written」（人工写作）：AI 3%，AI 辅助 0%，人工 97%；分析认为这段文字大部分由人撰写。](../../assets/images/how-i-use-claude-code-to-build-apps/19-pangram.png)
