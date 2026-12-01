---
title: 你可以信任的循环
pubDatetime: 2026-12-01T10:40:00+08:00
author: lauren（@poteto）
sourceType: translation
translationOf: https://x.com/poteto/status/2069824386283319343
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 翻译转载 lauren（@poteto）原文：用 Andy Grove《High Output Management》里煮三分钟鸡蛋的早餐工厂，说明 Agent 循环的限制步骤是验证。作者讲述在 Cursor 为 Agents Window 做性能排查时写出 /control-glass 与 pstack，再把分诊、复现、修复接成可自动跑的循环；每个阶段都要拿出证据，不达标就停线。
ogImage: ../../assets/images/loops-you-can-trust/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[Loops You Can Trust](https://x.com/poteto/status/2069824386283319343)，作者 lauren（[@poteto](https://x.com/poteto)），发布于 2026 年 6 月 25 日 00:46（北京时间）。

---

![封面「Loops You Can Trust」（你可以信任的循环）。日落时分的发射场，左侧一位戴眼镜、黑发盘起的女性坐在躺椅上，端着印有 CISCO SYSTEMS GOOD BOY 的杯子，身旁是打开的笔记本电脑和几本书，书脊上写着 BUILD. ITEIGINATE. SHIP. 与 MAKE IT BETTER；身后木牌也写着 MAKE IT BETTER。远处是火箭、吊车和「STARSHIP BUILD PROGRAM」塔架。前景有许多小型机器人，以及几块屏幕：一块显示 BUILD LOOP ACTIVE 与 design / prototype / test / iterate / refine / verify / ship 清单，一块显示 pstack poteto-mode 的 playbook 进度，一块是 Starship 的蓝色线框全息图。右侧霓虹牌写着 FOCUS BUILD REPEAT，角落还有 Progress > Perfection 与 Ship > Perfect 的标语。](../../assets/images/loops-you-can-trust/01-cover.jpg)

管理 Agent 的最好办法，要从一颗煮三分钟的鸡蛋说起。

假设你经营着几家餐厅，早上会迎来一波波早餐高峰。每位顾客点的都是同一份套餐：鸡蛋、吐司加咖啡。他们希望这三样一起上桌，还是热的，时间可预期，品质也稳定。其中鸡蛋最耗时。等鸡蛋的时候，吐司可能会烤糊，咖啡会变凉。只要一个步骤耽搁了，整盘都得跟着等。当然，我们还得赚钱。

你会从哪里下手？要衡量什么？会让多少工作同时进行？又会在哪里检查品质？

Andy Grove 在《High Output Management》开篇提出的正是这个问题。他用这座虚构的早餐工厂，来解释限制步骤、吞吐量、品质管控以及管理杠杆。而这些概念，用在管理 Agent 和打造**你可以信任的循环**上，出奇地管用。

加入 Cursor 之前，我已经做过几次从 IC 到 manager 的转型。我一直在做的这些 skill 和 Agent，都源于把 Agent 当成才华出众、却会失忆的新同事来对待。让我吃惊的是，管理一队 Agent 和管理人竟然如此相似。我反复回到同样的问题：瓶颈在哪里？哪些工作可以并行？验证应该发生在哪里？哪些 bug 可能到达用户？我的注意力在哪里杠杆最大？

> **sysls（[@systematicls](https://x.com/systematicls)）· 2026 年 6 月 22 日 01:14**
>
> 成为一名出色的 Agent 工程师，其实就是当好一名管理者：你管的是在某些领域比你更聪明、但商业感觉远不如你的人。
>
> 你的首要工作，是在业务的方法和语境中辅导、指导这位下属，并帮助把一颗天才头脑里无穷的可能性，收窄成一条对业务最好的最优路径。你是在引导一位天才的生产力。
>
> 然后，你必须放手，把技术实现的责任交给下属。
>
> 你对他们的错误保持耐心，对什么算可接受保持高标准，并最终对最终产品的结果负责。
>
> 你设计系统、制定政策，并注入记忆，把你对业务的出色感觉、你在这个领域几十年的智慧给予他。你是天才年轻人的导师。
>
> 你明白，几乎所有美好的事物都是迭代的产物，你会与这位天才下属一起参与反馈和迭代的循环，让他改进、走得更远。
>
> 要成为出色的 Agent 工程师，首先得成为出色的管理者。
>
> 让我觉得有趣的是这个认识：那些被自己的 Agent 搞得很烦、又似乎从他们那儿得不到什么有用东西的人，其实只是糟糕的管理者。
>
> [查看原帖](https://x.com/systematicls/status/2068744484259827902)

在我的[上一篇文章](https://x.com/poteto/status/2058975157503570132)里，我写过，和 Agent 共事时，瓶颈在于验证。从那以后，这些系统我几乎一直开着，也更清楚怎样的循环才可靠到可以放手离开。

## 限制步骤

我加入 Cursor 的第二天，manager 突然给我发来一条私信：

> 「我们需要你帮忙。glass（也就是 Agents Window）性能不太好，你对 React 多少懂一点，愿意来搭把手吗？」
>
> 「对了，glass 过几天就要上线。祝你好运」

靠。我对这个代码库一无所知，这怎么搞得定？难道我要创下最快被开除的速通纪录了？

我打开 Chrome DevTools，立刻开始看。Cursor 是个 Electron 应用，所以我能用上自己已经熟悉的工具。但内存占用已经够高，应用有时会撞上 Electron 的 4GB 上限，还没等我跑完一次 trace 就崩溃了。崩溃越积越多，我的恐慌也一样。去问 Agent 也没帮忙。它们只会很有把握地陈述各种说法，而我的扯淡探测器一直在响。

摆在我面前的只有两条路：继续亲手硬刚，并接受自己将永远待在底层；或者想办法有效地把 Agent 带进这个过程。

2025 年 4 月，大家还在手写代码的时候，我就开始做一个玩具式的 [React Compiler MCP](https://github.com/react/react/pull/32859)。后来证明 MCP 并不是合适的载体，但我当时的想法是：Agent 应该拿到人类工程师写好代码时所用的同一批信号，比如编译器诊断、lint、静态分析，诸如此类。Agent 得能看见我看见的东西，也能使用我使用的工具。

当时困扰 Cursor Agents Window 的性能问题，成了验证这个假设的新机会。我需要让 Agent 用上我手头那套工具，而且动作要快。

于是我很快为 Cursor 拼出了一个 `/control-glass` skill。它能让 Agent 启动一份开启了 Chrome DevTools Protocol 的开发构建。这样，Agent 就可以点击和输入，检查无障碍树，截图，录视频，限制 CPU 或网络，抓取 CPU profile，以及生成 heap snapshot。

我自己修性能问题的经验，告诉我 Agent 需要访问什么、可能出什么错、以及怎样才算好结果。而现在，一个 Agent 可以复现问题、做 profile、改一处代码，再跑同一项测量。以后每一个 Agent 都免费获得了这些能力。

在开始考虑循环之前，你必须先教会 Agent 去验证自己的工作是否正确、是否达到品质标准。如果没有办法确信工作做对了，就天真地跑循环，只会制造不断叠加的 slop，给人类添更多活；而人类的带宽本就更少，干扰却比以往任何时候都多。验证已经成了软件开发的*限制步骤*，或者说[最长的那根杆](https://devblogs.microsoft.com/oldnewthing/20080805-00/?p=21373)：正是这个阶段，约束了整个循环的产出。

在早餐工厂的例子里，鸡蛋要煮三分钟，所以出餐节奏必须围着它来排。把吐司和咖啡做得再快，早餐也不会更早端上桌。

在代码里，复现和验证往往最花时间，因为它们常常依赖人类亲自盯着。把这种能力交给 Agent，就能大幅缩短所需时间，并把你（最宝贵的资源）解放出来，同时去搭建和运行多条循环。

## 在循环中建立信任

我们当时的 Cursor 开发构建共用端口、进程和本地用户数据。两个 Agent 想用同一份构建时，会以各种好笑的方式互相干扰，所以我很快加上了 worktree 支持。每个 Agent 从此可以拥有自己的 checkout、构建、端口、浏览器状态，以及隔离的 Cursor 实例。多个 Agent 可以并行排查不同问题，而不会撞车。

现在我可以同时跑一堆 Agent 了。但即便有了 `/control-glass` 让它们的修复能够跑通，写出来的代码质量依然很低。并行化只是让我多了更多要审、审完又得扔掉的代码。吞吐量是上去了，代价却是更多的返工。

衡量管理者，看的是团队做成了什么。Agent 让这个观念变得非常字面。你可以通过招更多人，或让他们做得更快、工作更久，来提高团队产出。但你也可以通过用新的 skill 训练他们、给他们更好的工具，来做到这一点。

《High Output Management》把这个想法叫做「管理杠杆」。用到 Agent 上，意思就是：人类可以通过编写可复用的 skill 和工具，把工作做一次，从而提高整支 Agent 团队的产出。

「给我一根足够长的杠杆，我就能撬动世界」。一支配备了高质量工具、skill，以及验证自身工作方法的 Agent 团队，能完成原本要人类花上几个月的项目。

我从来没打算去做 [pstack](https://cursor.com/marketplace/cursor/pstack)，那只是我个人用来和 Agent 一起做严谨工程的一套 skill。我不过是开始把每一种反复出现的失败模式写成 skill：动代码前先复现 bug；形成若干假设并逐一排除；先写会失败的测试；检查 diff 之外的影响面；在选定方案之前比较多种替代；以及在改动前后捕获真实产品。Agent 变好了，是因为它们的指令里带着先前几次运行留下的伤疤。

[pstack](https://cursor.com/marketplace/cursor/pstack) 是一套可以放进你的循环里跑的 skill，用来让 Agent 以更高的工程严谨度做事。它自带强大的 playbook，Agent 可以连续工作数小时，自主完成大任务，并产出决策日志和测试之类的产物，供你事后审阅。

无论你用 [pstack](https://cursor.com/marketplace/cursor/pstack)，还是自己做一套 skill，观察 Agent 卡在哪里、并搭建能帮它们做成事的系统，如今已经是工程师工作的很大一部分。其中有些会表现为 skill 和规则，有些则会表现为重构，以及选择那些让 Agent 默认就做对事的架构。

> **lauren（[@poteto](https://x.com/poteto)）· 2026 年 6 月 12 日 10:33**
>
> 从一无所有开始。不要下载任何插件或 skill。AGENTS.md 也不要。只去写提示词，观察失败模式。它们重复出现时，再写成 skill。更好的是，写 lint 规则，或调整代码库的结构，让某些错误不可能发生。
>
> 每个厨师都有自己的一套刀，你也应该有
>
> 或者直接用 pstack 也行嘿嘿
>
> [查看原帖](https://x.com/poteto/status/2065261102888575028)

## 如果循环能自己跑起来呢？

如今大部分代码（而且是这么多代码）都由 Agent 来写，维护已经成了噩梦。即便有了 [pstack](https://cursor.com/marketplace/cursor/pstack)，除非我自己把它们发动起来，Agent 仍然什么都不做。我得先注意到问题，启动一个 Agent，跑一个 [pstack](https://cursor.com/marketplace/cursor/pstack) 循环，再盯着结果。熵增加的速度，比你能遏制它的速度还快。

然后，Cursor 在 3 月[发布了 automations](https://x.com/cursor_ai/status/2029604182286856663)。这正是缺的那一块！我终于可以把 [pstack](https://cursor.com/marketplace/cursor/pstack) 和 `/control-glass` 接在一起，变成能自己跑的循环。软件维护看起来是最先拿 Automations 来试的明显地方。报告本来就在通过 Slack 进来，而工作也自然拆成几个阶段：分诊报告、复现 bug、修复，再验证结果。

于是我就做了这个。我先从分诊开始。这套 automation 会下载截图和视频之类的附件，分析它们，并从含糊的用户消息里推断，报告针对的是哪个功能。它还会核对报告者的版本，搜索重复项，并查看代码和近期历史。当它找到一个明确的 bug，就会留下一张工单，以及一份交给复现 automation 的交接。

![Slack 截图：lauren 周五 10:40 AM 报告「queuing a lot of messages causes a ton of lag」，并附上 CleanShot 截图，显示队列托盘里有 93 Queued 条消息。Cursor 应用在 10:48 AM 回复已建工单 GLINT-1512 待分诊（queue tray），暂未指派。回复指出队列列表没有虚拟化，约 93 行都保持挂载，每次击键都会让整个托盘重新渲染，这就是卡顿来源；并建议复现时在大队列下边输入边抓 DevTools 性能 trace，以锁定主要成本。](../../assets/images/loops-you-can-trust/02-triage-queue-lag.png)

复现 automation 等着那份结论，在云端打开一份真正的 Cursor 构建，并沿着报告者走过的同一条路径走。它必须两次到达那个精确的损坏状态，并抓取截图和视频。这些证据会成为修复 automation 的输入。

![Slack 截图：Benny 应用周五 11:29 AM 说已复现该 issue，请审阅。要点包括：队列列表没有虚拟化，全部 90 行都留在 DOM 里；每次在 follow-up 输入框击键都会让整个托盘重新渲染；建议在队列托盘渲染里做虚拟化，并把这些行与输入隔离开。给修复 Agent 的指示是：阅读 issue，先写会失败的测试再修，在真实 Glass 构建上用改前/改后录像证明，症状在没有修复时出现、有修复后明显消失（不只是 Glass 能启动），并用 /blast-radius 检查周围界面以防回归；将 PR 链到 GLINT-1512，以便合入时自动关闭。下方附有一段 0:15 的复现视频和两张界面截图。](../../assets/images/loops-you-can-trust/03-repro-handoff.png)

修复开始之前，这条线程会保持开放，好让人类纠正或否定这次复现。如果没有人反对，且根因已经清楚，修复 automation 就会接过还热着的构建，以及上一步留下的全部证据。它能写测试时就写测试，做出自己能证明的最小修复，跑改前和改后，然后开出一个草稿 PR。

![Slack 截图：lauren 周五 11:30 AM 说暂时还不必做虚拟化，输入时不应让整个托盘重新渲染，问题在于缺少 memoization；请查看编译输出，确认 React Compiler 是否正确优化了这个组件，若没有，再按需加上 useMemo/useCallback。Benny 在 11:36 AM 同意：复现成立，这是缺少 memoization，不是虚拟化问题；每输入一个字符都会让整个队列托盘重新渲染并调和每一行。Benny 将检查 React Compiler 是否在优化该组件，并在没有优化的地方补上 memoization，不做虚拟化，随后会带一份草稿 PR 回来。](../../assets/images/loops-you-can-trust/04-fix-memoization.png)

![Slack 截图：lauren 周五 12:10 PM 指出这里仍在 useEffect 里调用 setState，请再开一个跟进 PR，通过 /react-best-practices 和 /react-composition-patterns 做重构。Benny 在 12:41 PM 回复：两处 setState-in-effect 都已去掉；因为每次运行每个仓库只管理一个 PR，这次清理被折进了 PR #148364，而不是另开一个。](../../assets/images/loops-you-can-trust/05-followup-pr.png)

复现和修复 automation 会贴出截图和视频，以增加信任。人类可以审阅这些产物，很快判断 Agent 到底有没有在修对的东西，以及它是否正确理解并修好了这个 bug。这让 PR 审查简单得多，因为我已经相信它能正确工作，剩下的时间就可以只用来看代码本身。

这些 automation 还能做另一件事：验证已经在进行中的工作。有时一个 PR 已经开了，但还没合入。复现 automation 会找到它，跑改前和改后，检查它是否修好了所报告的 bug。如果修好了，它会予以确认，给作者更多信心：这就是对的修复。

![Slack 截图：Cursor 应用先说明这是已知的 KaTeX 双倍渲染 bug：因为未加载 KaTeX 样式表时 MathML 无障碍副本会漏出来，所以 `\SS` 会显示成两个 SS；问题出在共享的 markdown 渲染器，因此 Glass、IDE 面板等都会同样中招。该问题已记在 GLINT-1284，正在审阅修复。一小时后 Cursor 又发消息：已尝试在 PR #146910 上复现，并确认它修好了这个问题。下方引用 Benny 的云端 Agent 线程：在 main 上能复现，在该 PR 分支上已消失。](../../assets/images/loops-you-can-trust/06-verify-existing-pr.png)

打造可信循环的一个关键，是每个阶段都可以停线。分诊 Agent 可以根据它所做的调研，判定这不是 bug，而是预期行为。复现 Agent 可能复现失败。修复者可以认定改动风险太大。这些都是有用的结果，因为它们阻止了糟糕的工作流入下一阶段；到了下一阶段，纠正的代价会高得多。

现在，一个 automation 可以把上下文交给下一个，而不必等我在中间搬运。Slack 成了控制室，我可以在那里看到整条线的状态，并在看起来不对的时候介入。**pstack** 循环终于可以在没有我的情况下启动了。

![黑白插画，标题「LISTEN. TRIAGE. DISPATCH. SHIP.」，副标题「Turning chaos into clarity.」。左侧一只戴耳机、拿着电话听筒的拉布拉多坐在「CHIEF BARK OFFICER」工位前，气泡里写着「GOT IT. I'LL TAKE IT FROM HERE.」，桌上有 PRIORITY QUEUE 清单、印着 FOCUS CAFFEINE FETCH 的杯子，以及未读消息列表。中间是 TRIAGE BOARD（INBOX / ANALYSIS / ACTION / STATUS）和「DISPATCHING THE RIGHT DOGS TO THE RIGHT JOBS」流程图（REPRODUCER、FIXER、TESTER）。下方一排小狗工位标着 REPRODUCER-1、FIXER-2、TESTER-3、DOCS-4，底部是 LOOP STATUS：LISTEN → TRIAGE → DISPATCH → REPRODUCE → FIX → TEST → VERIFY → SHIP。右下角 TODAY'S WINS 清单旁一只小狗竖着拇指，旁边写着「GOOD BOY. GOOD CODE.」。](../../assets/images/loops-you-can-trust/07-control-room.jpg)

如果你看到了这里，作为奖励，我也开源了一批[示例 skill](https://github.com/cursor/plugins/tree/main/pstack/automations/benny)，你可以拿来当参考，给自己的 Cursor Automations 搭建自己的循环。

只要让你的 Agent 指向那份 [README](https://github.com/cursor/plugins/blob/main/pstack/automations/benny/FOR_AGENTS.md)，它就会帮你把这套东西搭起来。

## 信任，但要验证

我反复回到的那句话是「信任，但要验证」。无论是聊天里的 Agent，还是跑在 Automations 里的 Agent，我都要求同一件事：**把过程拿给我看。**

「我修好了」是不够的。把失败的测试和通过的测试给我看。把改前和改后的视频给我看。把 trace、heap snapshot 或截图给我看。如果修复已经合入，再在 main 上跑一遍，也给我看。我常常会把这些模式再写回 Agent 的 skill，让 Agent 证明自己把工作做对了。

截图或视频这类产物，胜过听起来很像那么回事、却可能是错的解释。一份产物给我的，是我可以亲自检查、亲自质疑的东西。这也意味着，我不必把整次运行再回放一遍，才能判断该不该信任这个结果。

当我处在循环之中，我会特别留意聊天，尤其是思考块。这是找出潜在失败模式的好办法。我也靠这个来决定，某个步骤到底需不需要 Agent。如果一个脚本就能确定性地做完，就用脚本。Agent 适合那些模糊的部分：选择假设、解读证据，以及判断什么时候需要人类来拍板。

对于长时间运行，**pstack** 的 [`/show-me-your-work`](https://github.com/cursor/plugins/blob/main/pstack/skills/show-me-your-work/SKILL.md) skill 会维护一份只追加的决策日志。每一行都会写明 Agent 做了什么决定、为什么、用了哪些证据、以及后来发生了什么。最后，它会拿这份日志对照会话记录来核对，还会再拉起一个来自不同模型家族的 Agent，来审查它自己的工作流程。我可以审阅那些重要决定，而不必读完整场会话。

![Cursor 聊天截图：提示词为「/show-me-your-work catch me up on what you did last night」。Agent 汇报已补齐进度并保存了线索，还通过保留有用的堆快照、丢掉可再生成的数据库，释放了数 GB 空间。下文分三节：「What I did last night」（昨夜做了什么）说明追查了 agent UI 转圈背后的 observer 泄漏，在隔离 checkout 里用浏览器自动化驱动测试构建，复现并测量泄漏，用运行时证据定位根因，并添加了预防性 lint 规则和会失败的回归防护，但架构层修复暂缓，完整决策轨迹保存在 .audit/observer-leak.tsv；「The bottom line」（结论）指出已关闭的会话从未从 loaded-conversation store 移除，长期会话累积到近一百万个 observer，已加规则防止其中一类泄漏，并留下测试证明更大的泄漏仍在，剩余决策是卸载或驱逐策略；「Attention」（注意）由不同模型家族审阅，列出五条质疑，包括「不存在单一过载信号」说得过满、用 shell 管道校验退出码会报告错命令、以及冒烟测试做了类型检查却从未执行等。](../../assets/images/loops-you-can-trust/08-show-me-your-work.png)

产物能成为你时间杠杆的一个经典例子，是把代码从一种语言或框架迁到另一种。你可以用几百个 Agent 去硬迁，但随后你就要验证这几百处由 Agent 写出的改动。

**pstack** 把这叫做 [Build the Lever](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-build-the-lever/SKILL.md)。先亲手做第一个单元，弄清配方，再让 Agent 为机械部分写一个 codemod，以及一个能证明输出的检查器。审阅者可以阅读并重跑这些工具。

Agent 也可以为自己造杠杆。当我看到它反复在用手做同一件事，我就让它写出自己希望拥有的工具或 skill。以后的每一次运行都会继承它。

我就是这样逐渐放心，把更多自主权交给 Agent 的。循环完成工作，检查自己的工作，再把证据交给我。我可以把审阅时间花在那些仍然需要人类判断的部分上。

## 一次真实迁移的教训

最近一次关于验证的教训，来自把我们的共享 UI 库迁到 [StyleX](https://stylexjs.com/)。那个 PR 将近 40 万行，不过其中很大一部分是生成出来的验证证据。我的 Agent 写出了确定性脚本，用来比较旧 SCSS 与新 StyleX 的计算输出。生成的 CSS 从三万多行缩到大约 6000 行，我们捕获的那些状态也达到了视觉一致。

![GitHub PR 页顶栏截图，状态为 Merged。标题为「ui: migrate all @anysphere/ui primitives & components to StyleX #125416」。作者 lauren，仓库 anysphere/everysphere，分支 lauren/ui-stylex-migration 合入 main。显示 Commits 99+、Checks 71/71、Files changed 99+，变更统计为 +384,281 与 -40,442 行，更新于 3 周前。](../../assets/images/loops-you-can-trust/09-stylex-pr.jpg)

然后我们自己先用了起来。

最初的迁移在像素上是完美的，但自己用起来之后，仍然发现了 z-index 的 bug、消费全局 class 的地方，以及藏在那些隔空样式里的 `!important` 优先级打架。这很痛苦，但有必要。StyleX 逼着那些意大利面式的样式走到明处，我终于能把它们解开。而 PR 的体量，让每一次发现都变得昂贵。

于是我把这次经历，变成了对下一轮循环的训练。现在这套 StyleX automation 会一次只迁移 Cursor 里的一个叶子组件。它在选定组件之前会先寻找警示信号，包括权属不清、动态拼装 class、关系选择器、层叠、变换，以及优先级打架。在删除一个 class 之前，它会在仓库里搜索行为、测试、automation 和消费方依赖。

对每个组件，这套 automation 会在浅色、深色和高对比度主题下，捕获改前和改后的计算样式。它覆盖 hover、focus、active、disabled，以及组件特有的状态。它会记录交互，把截图两两配对，并请另一个 Agent 检查这些媒体。构建失败或一致性检查失败，就会结束这次运行。

最近几天，这套 automation 每天迁移一个组件。每个 PR 都很小，并附有大量截图和视频。那次巨型迁移，教会了循环如何安全地完成剩下的迁移。

教训很简单：在价值最低的阶段抓住缺陷。一个小组件上的检查失败，代价很低。一次巨型迁移合入之后才发现回归，代价就很高。

## 打造你的 Agent 团队

如果你想拿米其林星，团队必须非常强。主厨不能亲自做每一盘菜。他们设计菜单，训练厨师，布置工位，在出餐口检查菜品，并在服务崩盘时修好整个系统。

Agent 本该让我们的生活更轻松。可上百个等着提示词、把 slop PR 堆到你腿上的 Agent，却让我们比以往任何时候都更忙。

几个月前，我还在问自己能同时跑多少个 Agent。现在我会问：一条循环能产出什么证据，它能在哪里快速失败，哪些失败会让它更安全，以及我的时间在哪里杠杆最高。我希望让一条循环自己跑着，回来时又能准确知道刚才发生了什么。

1. 先亲手做一遍，这样你才知道什么样算好。
2. 把你使用的同一套工具和信号交给 Agent。
3. 让每个阶段都证明自己的工作，不达标就停。
4. 阅读会话记录，把反复出现的失败写成工具、skill 或 evals。
5. 只有在循环赢得你的信任之后，再让它自主运行。

当你准备好了，可以用 [Cursor Automations](https://cursor.com/docs/cloud-agent/automations) 来搭建这些系统，并以 [pstack](https://github.com/cursor/plugins/tree/main/pstack) 作为起点。

如果你觉得这里有什么有用的东西，我非常推荐你读一读[《High Output Management》](https://www.amazon.com/dp/0679762884)。感谢阅读！
