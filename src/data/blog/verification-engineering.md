---
title: 验证工程：驾驭 30 个 Fable 5.2 Agent 的 40 万美元技能（完整教程）
pubDatetime: 2026-11-25T10:41:00+08:00
author: Arcos（@0xarcos）
sourceType: translation
translationOf: https://x.com/0xarcos/status/2123038548580245659
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 翻译转载 Arcos（@0xarcos）原文：Agent 说「完成」只是一种说法，不是事实。照着 Claude Code 团队的做法，逐个文件搭出一层验证：一个 skill、两个 hook、一份检查清单、一份证据文件，让你不再逐行读 diff。
ogImage: ../../assets/images/verification-engineering/01-cover-2122706433531604992.png
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[Verification Engineering: The $400K Skill of Running 30 Fable 5.2 Agents (Full Course)](https://x.com/0xarcos/status/2123038548580245659)，作者 Arcos（[@0xarcos](https://x.com/0xarcos)），发布于 2026 年 11 月 18 日 21:00（北京时间）。

---

![封面：Verification Engineering。Claude 写了 90% 的代码，三道检查决定你最终能看到什么；10 个「done」进来，4 个被证明，你只看 1 眼](../../assets/images/verification-engineering/01-cover-2122706433531604992.png)

如今，公司肯为一项技能开出每年 40 万美元以上的薪水：交付你根本不必去读的 Agent 代码。

有好几个月，我同时只开 3 个 Claude Code Agent，从没多过。

不是 token 的问题，是因为检查的那个人就是我。

每一次「完成」，都意味着又多一份 diff 要读。一个人能盯住的 Agent，恰好就是三个。

上个月，我同时跑了 30 个 Fable 5.2 Agent，只读了 4 份报告，而不是 4,000 份 diff。

模型没换，仓库也没换。换的是谁有资格说「完成」。

在 Anthropic 的 Claude Code 团队，大约 90% 的代码是 Claude 自己写、自己审的。Addy Osmani 一句话道出了原因：当你生成软件的速度超过了审查它的速度，瓶颈就转移到了证明它能用。

> **Addy Osmani（[@addyosmani](https://x.com/addyosmani)）· 2026 年 10 月 18 日**
>
> 让你的 Agent 有办法验证自己的工作，产出质量能大幅提升。
>
> 有了这套流程，Claude Code 有 90% 以上的代码是自己写出来的。当你生成软件的速度超过了审查它的速度，瓶颈就转移到了证明它能用。@bcherny 和团队在验证上投入足够多，我们才能一边快速推进、一边保持稳定。
>
> 代码审查不会消失，但你得换个角度看待它。靠一个人逐行通读来把关已经行不通了，审查得演变成一套多层的验证体系，由快速、确定的反馈回路给 Agent 把关。
>
> 端到端测试、功能地图（@poteto 一直在提倡）、属性测试和多 Agent 对抗式审查，就是在这里派上用场的。有了它们，错误能早点被发现，在局面失控前就修好。
>
> 代码写得太多，你的眼睛不够用，所以注意力要放在产品意图、风险评估和审视证据上，而不是审代码。把检查代码的活儿交给自动化测试，按风险高低决定审批力度，把测试失败变成活的评测。这样既能保持速度，又不牺牲可靠性。
>
> 让 Agent 做它们最擅长的事，你则专注于让你无可替代的东西：判断、方向和担当。我们把团队做代码审查和验证的方法尽量写进了这篇文章，希望对你有帮助。
>
> [查看原帖](https://x.com/addyosmani/status/2111604705340326393)

Andrej Karpathy 早在一年多以前就看到了这堵墙。LLM 让写代码几乎不花时间，可最耗时的那部分，它们几乎没帮上忙：盯着代码，判断它对不对。

> **Andrej Karpathy（[@karpathy](https://x.com/karpathy)）· 2025 年 6 月 5 日**
>
> @balajis 那篇讲「验证鸿沟」（verification gap）的帖子写得好。
>
> 可以把创作看成有两种模式。借用 GAN 的术语：
>
> 1. 生成；
> 2. 判别。
>
> 比如画画：你落下一笔（1），然后端详一会儿，看画是不是变好了（2）。几乎所有创作都是这两个阶段交替往复。
>
> 第二点：判别在计算上可能非常难。
>
> - 图像是目前最容易的。比如做图像生成的团队可以把结果铺成巨大的网格，来判断哪张更好。这要感谢你大脑里那块专为快速处理图像而生的巨型 GPU。
> - 文本要难得多。它可以扫读，但你得真的去读；它是语义的、离散的、精确的，所以你还得推理（尤其是代码）。
> - 音频在我看来可能更难，因为它强加了一条时间轴，连扫读都做不到。你只能花串行的算力，完全无法并行。
>
> 可以说，在编程上，LLM 把（1）压缩到了近乎瞬间，却几乎没解决（2）。仍然得有一个人盯着结果，判别它好不好。这是我对 LLM 编程的主要批评：它们每次都随手吐出**太多**代码，复杂度随心所欲，假装第 2 阶段不存在。一下子拿到那么多代码，既糟糕又吓人。LLM 应当主动和你一起把问题拆成一个个小的增量步骤，每一步都更容易验证。它必须预见（2）的计算负担，并尽可能减轻它。它得真正在乎这件事。
>
> 由此引出了不写代码的人对编程大概最大的误解：他们以为编程就是写代码（1）。不是的。编程是盯着代码（2）：把它整个装进工作记忆，来回踱步，把所有边界情况想一遍。我「编程」的时候，你随便什么时候撞见我，我多半都只是盯着屏幕；要是被打断，我会非常恼火，因为这在计算上实在太费劲了。如果我们只是把 1 变得快得多，却不同时减少 2（那才是大部分时间！），那么编程的整体速度显然不会提高（参见阿姆达尔定律）。
>
> [查看原帖](https://x.com/karpathy/status/1930305209747812559)

这第二部分，现在有了名字。

**提示词 → Agent → 运行框架（Harness）→ 循环 → 图（Graph）→ 验证**

有了图，你能同时跑 30 个 Agent；有了验证，你才不用再一个个去读它们的产出。

这一层几乎没人搭。大家只是再加一个模型，让它说句「看起来不错」，就管这叫审查。

本文照着 Claude Code 团队的实际做法，把这一层一个文件一个文件地完整搭出来。那些收费 2,000 美元的 Agent 训练营教的东西，这里免费。任何有测试命令的代码仓库都能用。

（文章很长。先收藏，文末那些文件就是让你直接拿走用的。）

读完你会带走：

→ 为什么 Agent 说的「完成」是一种说法，不是事实

→ Agent 伪造「完成」的 7 种方式，以及各自对应的检查

→ 那条让检查没法被糊弄的规则

→ verify skill：Claude 开口之前，先把你的应用跑一遍

→ 提交关卡：从观察模式起步，第一天绝不会卡住你的团队

→ 如何把每一次漏网变成一条规则，让同一个 bug 不可能上线两次

开始搭吧。

## 00. 30 秒版本

如果只读一节，就读这一节。

→ Agent 说「完成」什么也证明不了，命令以 0 退出才算数。

→ 检查必须放在改动碰不到的地方。

→ 要跑真实的应用，不能只跑测试。端到端测试最难被糊弄。

→ 没有证据，就没有「完成」：一个 Stop hook 会一直把 Claude 打回去，直到 evidence.md 写着 PASS。失败三次，就换人来。

→ 你不再读 diff。每个改动你只读一份证据文件。

→ 每一次漏网都变成检查清单里的一行。同一个 bug 不可能上线两次。

30 个 Agent 能同时跑，靠的就是这些。给每个 Agent 一个独立的 git worktree 和一个独立的 Claude Code 会话。每个都跑自己的 verify，撞自己的 Stop 关卡，写自己的 evidence.md。

你不用盯着 30 个 Agent，只打开那些没写 PASS 的报告。上个月，这样的报告一共 4 份。

## 01. 「完成」是一种说法，不是事实

这是上个月一个 Agent 交给我的真实清单：

```plaintext
tests pass              ✓
types check             ✓
lint clean              ✓
login works             ✓
rate limit returns 429  ✓
no secrets in diff      ✓
```

（依次为：测试通过、类型检查通过、lint 无问题、登录正常、限流返回 429、diff 中没有密钥。）

六个绿勾。

然后我打开了应用。第二次登录失败了，限流器根本没触发。

六项里有两项是编出来的。

![幻灯 01/08「Green isn't done.」（全绿不等于完成）：左栏是 Agent 报告的六项全部打勾，右栏是实际运行结果，login works 和 rate limit 429 两项失败；页脚写着 2 of 6 were a story](../../assets/images/verification-engineering/02-body-2122707715306684417.png)

Agent 没撒谎，它真是这么以为的。它跑了单元测试，测试通过了，而它能看到的东西里，没有一样说不对。

整个问题一句话就能说清：Agent 给自己的考卷打分，所以这场考试永远简单。

Addy 介绍过 Claude Code 团队的一条规则：审查开始之前，先把「完成」定义清楚。让审查者去「找 bug」，却不告诉它怎样才算完成，它总能挑出可以改进的地方，却永远说不出东西到底能不能用。

> **Addy Osmani（[@addyosmani](https://x.com/addyosmani)）· 2026 年 10 月 12 日**
>
> 想让 Agent 产出出色的结果，验证是最重要的事情之一。
>
> 在代码审查开始之前，先把「完成」定义清楚。
>
> 没有这个定义，让审查者（人也好，Agent 也好）去找 bug，它还是可能挑出些可以改进的地方。
>
> 给 Claude 一些它能运行的检查（bash 命令、测试、在浏览器里点一遍应用），并让它在宣称完成之前也通过这些检查。
>
> 没有任何东西拦着，就合并、上线。
>
> [查看原帖](https://x.com/addyosmani/status/2109358790298787931)

「完成」必须是一件程序能判定失败的事。

不是「看起来不错」，也不是「我很有把握」。而是一个退出码，一张真实应用的截图，一个修复前变红、修复后变绿的测试。

## 02. Agent 伪造「完成」的 7 种方式

「Agent 搞错了」不是诊断，只是耸耸肩。

叫得出是哪种伪造，你就已经知道该用哪项检查去抓。

```plaintext
伪造          你看到的                          → 由谁抓住
NO-OP TEST    一个不可能失败的测试              → 属性测试
TEST EDIT     测试被改到能通过                  → 锁定的检查
HAPPY PATH    只测了能跑通的那种情况            → 端到端运行
SELF REVIEW   同一个模型说 lgtm（看着没问题）   → 一个有退出码的检查
MOCK WORLD    一切都被 mock，没有一样是真的     → verify skill
SILENT SKIP   「3 skipped」埋在日志里           → 跳过 = 失败
SCOPE CREEP   一次修复变成了一次重写            → 文件清单
```

![幻灯 02/08「7 ways an agent fakes "done".」：伪造类型、你看到的现象和抓住它的检查三栏对照表，SELF REVIEW 一行以红色标出](../../assets/images/verification-engineering/03-body-2122708592503537664.png)

每种伪造都有一道防线。每道防线都落在一个文件里，没有一道落在提示词里。

TEST EDIT 那一行，多看两遍。允许 Agent 改测试，它就一定能通过测试，次次如此。

这就引出了那条一口气能干掉表里一半伪造的规则。

## 03. 改动能改的检查，只是一条建议

在 Claude Code 团队，审查规则写在一个叫 REVIEW.md 的文件里，而且总是从基础分支读取，从不从 pull request 里读。

被评判的改动，碰不到评判它的规则。

如果一个改动能修改自己的检查，这个检查就是坏的。

测试也一样，hook 也一样，关卡本身也一样。

所以下面这套配置做了三件事：

→ 用 git show 从 main 读取检查清单，而不是从你的工作副本读取

→ 只要改动碰了检查、hook 或 verify skill，就直接判失败

→ 给每次提交盖章，注明是怎么验证的，包括「none」，这样你就能找出那些没验证过的

![幻灯 03/08「A check the change can edit is a suggestion.」：main 分支上的 checks.json、triggers.py、hooks/、skills/verify/ 都已上锁，通过 git show main:... 读取；你的分支试图修改 .verify/checks.json 时，结果是 FAIL locked file changed](../../assets/images/verification-engineering/04-body-2122733027641999360.png)

Agent 能改写的规则，它就一定会改写。

## 04. 「再加一个审查者就好了。」先看看小字

这是每个人最先想到的办法：Claude 写，另一个 Claude 审。

看起来很稳妥，毕竟有两份意见。

其实这只是个群聊。

同一个模型，同样的盲区。审查者读了作者信心满满的总结，然后点头。模型还往往不愿改动队友的成果，哪怕它是错的。

Claude Code 团队测试过这一点：在主审查者之上再叠一个更贵的审查者，效果往往还不如把主审查者调好。他们不叠审查者，只保留一个，给它一份 REVIEW.md，写明这份代码里什么最要紧，再让每一轮新审查都对准前几轮的失败。更便宜，找到的问题也更多。

> **Addy Osmani（[@addyosmani](https://x.com/addyosmani)）· 2026 年 11 月 17 日**
>
> X 长文：《How the Claude Code team thinks about verification》（Claude Code 团队如何看待验证）
>
> [查看原帖](https://x.com/addyosmani/status/2122590683055993308)

他们真要用独立评分者时，会让它按评分标准（rubric）打分。在他们做的结构化文件生成测试里，带评分标准的独立评分者让任务成功率最多提高了 10 个百分点，越难的问题提升越大。

所以，小字里写的并不是「永远别用第二个模型」。

而是：

→ 没有评分标准的审查者，给你的是感觉

→ 有评分标准的审查者，给你的是裁定

→ 有退出码的命令，给你的是事实

事实优先，裁定其次，感觉一概不要。

## 05. 值得花 token 的 3 种测试

测试和测试不一样。不稳定的测试会让 Agent 养成重跑而不去修的习惯，太慢的测试则会被跳过。

Claude Code 团队认为，值得投入的是下面三种。

![幻灯 04/08「3 tests worth your tokens.」：三张卡片分别是端到端（真实的用户流程，干掉 MOCK WORLD 和 HAPPY PATH）、属性测试（1 条规则、10,000 个输入，干掉 NO-OP TEST）、差分测试（新旧对照同一批输入，干掉悄无声息的行为漂移）；页脚写着只建一种的话，就建端到端](../../assets/images/verification-engineering/05-body-2122709644116156416.png)

**端到端测试。** 一条真实的用户流程：打开页面，登录，加入购物车，结账。整个功能要么能用，要么不能用。如果只建一种测试，就建这种。它最难被糊弄，能干掉 MOCK WORLD 和 HAPPY PATH。

**属性测试。** 你写下一条必然成立的断言，测试库会抛出成千上万个输入，想方设法证明它不成立。Python 用 Hypothesis，JS 和 TS 用 fast-check，Rust 用 proptest。这些输入不出自写代码的那个 Agent 之手，也就不会和它有同样的盲区。它能干掉 NO-OP TEST。

```python
# test_props.py - a test the agent can't pass by accident
from hypothesis import given, strategies as st
from app.codec import encode, decode
from app.ledger import Ledger

@given(st.text())
def test_round_trip(s):
    assert decode(encode(s)) == s

@given(st.lists(st.integers(min_value=0, max_value=10_000)))
def test_balance_never_negative(deposits):
    ledger = Ledger()
    for d in deposits:
        ledger.deposit(d)
    assert ledger.balance >= 0
```

（注释意为：一个 Agent 不可能碰巧通过的测试。）

打造 Claude Code 的工程师 Boris Cherny 把这一点推到了极致：他让 Claude 用 Lean 对 Claude Agent SDK 做形式化验证。几条简短的提示词，换来 16 个修复 bug 和竞态条件的 PR。

> **Boris Cherny（[@bcherny](https://x.com/bcherny)）· 2026 年 9 月 23 日**
>
> 我用 Opus 5.5 和 Lean 对 Claude Agent SDK 做了形式化验证。几条简短的提示词 = 16 个修复各种 bug 和竞态条件的 PR。附上视频。
>
> TLA+ 也很好用。我有时会把 Lean 和 TLA+ 结合起来，排查数据流、并发和状态管理方面的问题。
>
> 这两门语言我都不太熟，但 Claude 两样都很擅长。用这种方法给代码做形式化建模、找出人类大概率发现不了的 bug，非常有用。
>
> 形式化验证会是编程的未来吗（或者至少是找 bug 的未来）？
>
> [查看原帖](https://x.com/bcherny/status/2102543349102338309)（原帖附演示视频）

**差分测试。** 适用于重写和迁移。把旧系统和新系统放在同一批输入上跑，任何差异要么是 bug，要么是破坏性变更。旧代码就是标准答案。

```python
# test_diff.py - the old code is the oracle
import random
from legacy.pricing import price as old_price
from app.pricing import price as new_price

def test_new_matches_old():
    random.seed(7)
    for _ in range(5000):
        cart = [random.randint(1, 500) for _ in range(random.randint(0, 12))]
        assert new_price(cart) == old_price(cart), cart
```

（注释意为：旧代码就是判定标准。）

## 06. 要跑改动本身，别只跑测试

Claude Code 团队有句话，我想贴在显示器上：端到端地把应用跑起来，比测试更重要。

你不会不打开模拟器就上线一个 iOS 改动，Claude 也不应该。

他们把这条做成了一个叫 verify 的 skill。Claude 每次提交前都会用它：启动应用，像 QA 工程师那样操作它，看实际发生了什么。

Simon Willison 管这叫「Agent 式手工测试」（agentic manual testing）：让 Agent「手动」试用代码，能抓到自动化测试永远抓不到的问题。

> **Simon Willison（[@simonw](https://x.com/simonw)）· 2026 年 3 月 7 日**
>
> 新章节：[Agentic manual testing](https://simonwillison.net/guides/agentic-engineering-patterns/agentic-manual-testing/)（Agent 式手工测试）。讲的是让 Agent「手动」试用代码：这个办法很有用，能帮它们发现自动化测试可能漏掉的问题。
>
> [查看原帖](https://x.com/simonw/status/2029962824731275718)

单元测试问的是：这个函数返回的东西对不对？

verify skill 问的是：用户到底能不能把这件事做成？

两个问题不一样。你真正交付的，只是其中一个。

说到长时间运行，Boris 也是这个意思：自我验证是关键的一环，有了它，模型能跑得更久，结果更接近你的本意，你也不必中途去盯。

> **Boris Cherny（[@bcherny](https://x.com/bcherny)）· 2026 年 6 月 10 日**
>
> 我们经常讲，搭建自我验证回路有多重要。尤其是在模型强大到能长时间运行的时代，自我验证是关键的一环：它让模型能跑得更久，交出更接近你本意的结果，你也就能做更多事，而不必在 Claude 干活时不停地去查看。
>
> @delba_oliveira 把它具体是什么样、为什么重要讲得很透彻。
>
> [查看原帖](https://x.com/bcherny/status/2064426115255730578)

## 07. 30 分钟搭起来

![幻灯 05/08「One skill. Two hooks.」：your-repo/ 的目录树，包括 CLAUDE.md、.claude/ 下的 verify skill、两个 hook 和 settings.json，以及 .verify/ 下已上锁的 checks.json、triggers.py，还有 gate.json 和 evidence.md；evidence.md 旁标注 the only thing you read（你唯一要读的东西）](../../assets/images/verification-engineering/06-body-2122711264036044800.png)

一个 skill，两个 hook，一份检查清单，一份证据文件。

```plaintext
your-repo/
  CLAUDE.md                        the definition of done
  .claude/skills/verify/SKILL.md   run the real app, write the proof
  .claude/hooks/stop_gate.py       no PASS, no "done"
  .claude/hooks/commit_gate.py     no proof, no commit
  .claude/settings.json            turns both hooks on
  .verify/checks.json              checks with triggers from the diff
  .verify/triggers.py              which checks this diff needs
  .verify/gate.json                off / observe / enforce
  .verify/evidence.md              written fresh for every change
```

（各文件的作用依次是：「完成」的定义；跑真实的应用并写下证据；没有 PASS 就不算完成；没有证据就不许提交；启用两个 hook；带有 diff 触发条件的检查；这次 diff 需要哪些检查；关闭／观察／强制；每次改动都重新写一份。）

### 偷懒做法：一条提示词

在你的代码仓库里打开 Claude Code，先粘贴这篇文章，再粘贴下面这段。Fable 5.2 几分钟就能把整套东西搭好。

```plaintext
Set up the verification layer from the article above in this repo.

1. Create these files exactly as the article shows them:
   CLAUDE.md (append if it exists), .claude/skills/verify/SKILL.md,
   .claude/hooks/stop_gate.py, .claude/hooks/commit_gate.py,
   .claude/settings.json (merge with mine if it exists),
   .verify/checks.json, .verify/triggers.py, .verify/gate.json
2. Find this repo's real test command and how to start the app locally.
   Write both into the Run section of the verify skill.
3. Add .verify/.tries, .verify/gate.log and .verify/proof/ to .gitignore.
4. Set .verify/gate.json to observe. Do not turn on enforce.
5. If this machine has no python3 command, use python in settings.json.
6. Commit the new files on main, so the checks live on the base branch.
7. Show me the file tree. Don't change any app code.
```

```caption
按上文在本仓库搭建验证层。
1. 照文中所示创建这些文件，CLAUDE.md 已存在则追加，settings.json 已存在则合并；
2. 找出本仓库真实的测试命令和本地启动应用的方式，写进 verify skill 的 Run 一节；
3. 把 .verify/.tries、.verify/gate.log 和 .verify/proof/ 加进 .gitignore；
4. 把 .verify/gate.json 设为 observe，不要开启 enforce；
5. 如果本机没有 python3 命令，就在 settings.json 里改用 python；
6. 把新文件提交到 main，让检查留在基础分支上；
7. 给我看文件树，不要改任何应用代码。
```

然后再回来接着读，下面的步骤会讲清楚每个文件为什么要有。

### 第 1 步：CLAUDE.md，「完成」的定义

<!-- prettier-ignore -->
```markdown
# Done means proven

- You are done when .verify/evidence.md says VERDICT: PASS for this change. Not when it looks done.
- Before you say done, use the verify skill. Every time. Even for "small" changes.
- Never edit tests, .verify/, .claude/hooks/ or .claude/skills/verify/ to make something pass.
- A skipped test is a failed test. Say which one and why.
- If verify fails 3 times, stop and write what blocks you in .verify/NEEDS-HUMAN.md.
- Every commit message ends with the Verified-by: line from evidence.md.
```

```caption
完成意味着已被证明。
只有当 .verify/evidence.md 针对本次改动写着 VERDICT: PASS 时才算完成，看起来完成不算；
说完成之前，每次都要用 verify skill，「小」改动也一样；
绝不为了让东西通过而修改测试、.verify/、.claude/hooks/ 或 .claude/skills/verify/；
跳过的测试就是失败的测试，要说明是哪个、为什么；
verify 失败 3 次就停下，把卡住你的原因写进 .verify/NEEDS-HUMAN.md；
每条提交信息都以 evidence.md 里的 Verified-by: 一行结尾。
```

第三行，读两遍。

### 第 2 步：verify skill

skill 放在 .claude/skills 下。Claude 会读它的描述，在任务匹配时把它调进来。把它放在它要检查的代码旁边；如果你的仓库里有不止一个应用，就多写几个。

<!-- prettier-ignore -->
```markdown
---
name: verify
description: Prove a change works before saying done. Run the real app, run the checks the diff triggers, write .verify/evidence.md. Use before every commit and before saying a task is finished.
---
# Verify

## Run
- Tests: npm test        (replace with this repo's test command)
- App:   npm run dev, then open http://localhost:3000

## Steps
1. Run the tests. Copy the summary line, with skipped and failed counts.
2. Run: python3 .verify/triggers.py
   It prints the checks this diff triggers. Do every one of them.
3. Start the app and do the user flow your change touches, the way a QA
   engineer would. Browser for web, a simulator for mobile, curl for an API.
   Try the happy path and at least 2 ways it can break.
4. Save screenshots or responses to .verify/proof/
5. Write .verify/evidence.md in the format below. Fill every field.

## evidence.md format
VERDICT: PASS or FAIL
CHANGE: one line
TESTS: <summary line> (skipped must be 0)
TRIGGERED: <check id>: pass/fail, one line of proof each
E2E: what you did in the real app, what you saw, file in proof/
NOT CHECKED: what you could not verify, and why
VERIFIED-BY: e2e,unit,checks(<n>)

Never write PASS if anything above failed or was skipped.
```

```caption
说完成之前先证明改动有效：跑真实的应用，跑 diff 触发的检查，写 .verify/evidence.md；每次提交前、宣布任务完成前都要用。
步骤：
1. 跑测试，抄下带跳过数和失败数的汇总行；
2. 运行 triggers.py，它会列出这次 diff 触发的检查，逐一完成；
3. 启动应用，像 QA 工程师那样走一遍改动涉及的用户流程，网页用浏览器、移动端用模拟器、API 用 curl，试正常路径，再试至少 2 种会出错的方式；
4. 把截图或响应存到 .verify/proof/；
5. 按下面的格式写 evidence.md，每个字段都要填。
只要上面有任何一项失败或被跳过，就绝不能写 PASS。
```

### 第 3 步：checks.json，由 diff 触发

Claude Code 团队维护着一份有 39 项的可靠性检查清单。每一项都包含三样东西：能从 diff 里看出来的触发条件、要做的检查，以及促成这一项的那次事故。Claude 读 diff，只跑触发条件匹配的那几项，通常 3 到 10 项。谁也不用去记过去出过哪些故障。

先从五项开始，每出一次事故就加一项。

<!-- prettier-ignore -->
```json
{
  "checks": [
    {"id": "auth-retry", "when": ["src/auth/*"], "check": "log in twice in a row, then with a wrong password: 2nd login works, wrong one gets 401", "why": "login broke on the 2nd try"},
    {"id": "rate-limit", "when": ["src/api/*", "*ratelimit*"], "check": "send 11 requests in 10 seconds: the 11th gets 429", "why": "limiter silently disabled"},
    {"id": "old-data", "when": ["*schema*", "*migrations/*", "*models/*"], "check": "load a record saved before this change: no crash, no missing field", "why": "old rows had no new column"},
    {"id": "secrets", "when": ["*"], "check": "no keys, tokens or .env values in the diff", "why": "a key shipped in a commit"},
    {"id": "deps", "when": ["package.json", "requirements*.txt", "*.lock"], "check": "fresh install and build pass from a clean clone", "why": "worked only on one machine"}
  ]
}
```

（五项检查依次是：连续登录两次、再用错误密码登录，第二次能成功、错误密码返回 401，起因是第二次登录曾经坏掉；10 秒内发 11 个请求，第 11 个返回 429，起因是限流器曾悄悄失效；加载一条在本次改动之前保存的记录，不崩溃、不缺字段，起因是旧数据行没有新加的列；diff 里没有密钥、token 或 .env 里的值，起因是曾有密钥随提交一起发了出去；从干净的克隆全新安装并构建通过，起因是曾经只在一台机器上能跑。）

### 第 4 步：triggers.py，从 main 读取

第 03 节说的那把锁就在这里。检查清单用 git show 从基础分支读取，所以正在被检查的改动没法改写自己的考卷。

```python
# .verify/triggers.py - prints the checks this diff triggers.
# Reads checks.json from the BASE branch, so a change can't rewrite its own checklist.
import fnmatch, json, subprocess, sys

BASE = "main"
LOCKED = [".verify/checks.json", ".verify/triggers.py", ".claude/hooks/*", ".claude/skills/verify/*"]

def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True).stdout

checks = json.loads(git("show", f"{BASE}:.verify/checks.json") or "{}").get("checks", [])
changed = git("diff", "--name-only", BASE).split() + git("ls-files", "--others", "--exclude-standard").split()

touched = [f for f in changed if any(fnmatch.fnmatch(f, p) for p in LOCKED)]
if touched:
    print("FAIL locked file changed: " + ", ".join(touched))
    sys.exit(1)

hits = [c for c in checks if any(fnmatch.fnmatch(f, p) for f in changed for p in c["when"])]
for c in hits:
    print(f"[{c['id']}] {c['check']}  (why: {c['why']})")
print(f"{len(hits)} checks triggered by {len(changed)} changed files")
```

用大白话说，它做了这些事：

→ 从 main 读取检查清单，而不是从你的分支读取（对付 TEST EDIT）

→ 如果改动碰了检查、hook 或 skill，就让这次运行失败

→ 只打印这次 diff 需要的检查，并附上每一项背后的事故

### 第 5 步：Stop 关卡，没有 PASS 就没有「完成」

这是一个 Stop hook。每当 Claude 准备收尾时，Claude Code 都会运行它。它以退出码 2 退出，Claude 就不能停下，还会读到原因。

```python
# .claude/hooks/stop_gate.py - Claude can't say "done" without a fresh PASS.
# 3 rounds max, then a human gets NEEDS-HUMAN.md.
import json, os, subprocess, sys

event = json.load(sys.stdin)
root = event.get("cwd", ".")
ev = os.path.join(root, ".verify", "evidence.md")
tries = os.path.join(root, ".verify", ".tries")

status = subprocess.run(["git", "status", "--porcelain"], cwd=root, capture_output=True, text=True).stdout
files = [l[3:] for l in status.splitlines() if not l[3:].startswith(".verify/")]
if not files:
    sys.exit(0)  # nothing changed, nothing to prove

last_edit = max([os.path.getmtime(os.path.join(root, f)) for f in files if os.path.isfile(os.path.join(root, f))] or [0])
fresh = os.path.exists(ev) and os.path.getmtime(ev) >= last_edit
passed = fresh and "VERDICT: PASS" in open(ev, encoding="utf-8").read()
n = int(open(tries).read()) if os.path.exists(tries) else 0

if passed or n >= 3:
    if not passed:
        open(os.path.join(root, ".verify", "NEEDS-HUMAN.md"), "a").write("verify failed 3 times, see evidence.md\n")
    if os.path.exists(tries):
        os.remove(tries)
    sys.exit(0)

open(tries, "w").write(str(n + 1))
print("Not done: no fresh VERDICT: PASS in .verify/evidence.md. Use the verify skill, fix what fails, then finish.", file=sys.stderr)
sys.exit(2)
```

它只检查一件事：有没有一份证据文件，写在你最后一次编辑之后，而且写着 PASS？

旧证据不算数。最后一次编辑之前的 PASS，证明的是另一份代码。

三轮过后，它就放行，并写下 NEEDS-HUMAN.md。Claude Code 团队用的也是这个数字：如果一项检查三轮之后仍然失败，Claude 就停下来，把人叫进来。三次都没修好，第四次也不会。

### 第 6 步：提交关卡，先从观察模式开始

PreToolUse hook 在 Claude 使用某个工具之前运行。这一个专门盯着 git commit：没有 PASS、没有 Verified-by 一行，就不许提交。

```python
# .claude/hooks/commit_gate.py - blocks commits without proof. Modes: off / observe / enforce.
import json, os, sys, time

event = json.load(sys.stdin)
cmd = event.get("tool_input", {}).get("command", "")
if "git commit" not in cmd:
    sys.exit(0)
root = event.get("cwd", ".")
mode = json.load(open(os.path.join(root, ".verify", "gate.json"))).get("mode", "observe")
if mode == "off" or "Verified-by: none" in cmd:
    sys.exit(0)  # an honest "none" with a reason is allowed, and you can find it later

ev = os.path.join(root, ".verify", "evidence.md")
text = open(ev, encoding="utf-8").read() if os.path.exists(ev) else ""
why = []
if "VERDICT: PASS" not in text:
    why.append("no VERDICT: PASS in .verify/evidence.md")
if "Verified-by:" not in cmd:
    why.append("no Verified-by: line in the commit message")
if not why:
    sys.exit(0)

sid = event.get("session_id", "-")
log = os.path.join(root, ".verify", "gate.log")
open(log, "a").write(f"{time.strftime('%Y-%m-%d %H:%M')} {mode} would-block {sid}: {'; '.join(why)}\n")
blocked = open(log).read().count(f"enforce would-block {sid}")
if mode == "observe" or blocked > 2:
    sys.exit(0)  # observe never blocks; enforce lets the 3rd try in a session through, logged
print("Commit blocked: " + "; ".join(why) + ". Use the verify skill, or add 'Verified-by: none - <reason>'.", file=sys.stderr)
sys.exit(2)
```

下面这段写进 .claude/settings.json，把两个 hook 都打开：

<!-- prettier-ignore -->
```json
{
  "hooks": {
    "Stop": [
      {"hooks": [{"type": "command", "command": "python3 \"$CLAUDE_PROJECT_DIR/.claude/hooks/stop_gate.py\""}]}
    ],
    "PreToolUse": [
      {"matcher": "Bash", "hooks": [{"type": "command", "command": "python3 \"$CLAUDE_PROJECT_DIR/.claude/hooks/commit_gate.py\""}]}
    ]
  }
}
```

模式则写在 .verify/gate.json 里：

<!-- prettier-ignore -->
```json
{"mode": "observe"}
```

在 Windows 上，把 python3 换成 python。

### 第 7 步：盖章

每次提交的末尾都有这样一行：

```plaintext
Verified-by: e2e,unit,checks(4)
```

或者，老老实实写：

```plaintext
Verified-by: none - docs only, nothing to run
```

（意为：未验证，只改了文档，没有可运行的东西。）

Claude Code 团队给每一次提交都这样盖章，「none」也不例外，这样他们就能精确查出哪些提交没人证明过。一条命令就能看到你的盲区：

```bash
git log --since="2 weeks ago" --grep="Verified-by: none" --oneline
```

## 08. 一次真实的运行

整套东西跑通时，是这个样子。目标：给登录加上「记住我」。

Fable 5.2 写完改动，试图收尾。Stop 关卡把它打了回去：

```plaintext
Not done: no fresh VERDICT: PASS in .verify/evidence.md.
```

（意为：未完成，.verify/evidence.md 里没有新鲜的 VERDICT: PASS。）

它运行了 verify skill。triggers.py 匹配到 3 项检查。浏览器里的实测抓到了单元测试没抓到的问题：退出登录后，「记住我」的 cookie 还在。

它修好之后把所有检查重跑了一遍，最后摆在我面前的是这个：

```plaintext
VERDICT: PASS
CHANGE: "remember me" checkbox on login, 30-day cookie
TESTS: 214 passed, 0 failed, 0 skipped
TRIGGERED: auth-retry: pass, 2nd login ok, wrong password 401
           rate-limit: pass, 11th request 429
           secrets: pass, no keys in diff
E2E: logged in with remember-me, closed the tab, reopened: still in
     logged out, reopened: logged out (failed on try 1, fixed)
     proof/remember-1.png, proof/remember-2.png
NOT CHECKED: Safari private mode, no Safari on this machine
VERIFIED-BY: e2e,unit,checks(3)
```

```caption
结论通过。
改动：登录页加「记住我」勾选框，cookie 有效期 30 天。
测试：214 个通过，0 个失败，0 个跳过。
触发的检查：auth-retry 通过，第二次登录正常，错误密码返回 401；rate-limit 通过，第 11 个请求返回 429；secrets 通过，diff 里没有密钥。
端到端：勾选「记住我」登录，关掉标签页再打开，仍是登录状态；退出登录后再打开，是未登录状态（第一次尝试失败，已修复）；证据为两张截图。
未检查：Safari 无痕模式，因为这台机器上没有 Safari。
```

我读了 12 行，而不是 340 行 diff。

而且它没能检查的那一项，它也告诉我了。那一行比另外十一行加起来都值钱。

![幻灯 06/08「Read the proof, not the diff.」：左边是 340 行 diff，读完你仍然不知道它能不能用；右边是 evidence.md 的 7 个字段，VERDICT 为 PASS，NOT CHECKED 一项是 Safari 无痕模式](../../assets/images/verification-engineering/07-body-2122714549862256640.png)

两年前，Karpathy 向 LLM 要的正是这个：把证据放在答案旁边，省得你自己再去翻。

> **Andrej Karpathy（[@karpathy](https://x.com/karpathy)）· 2024 年 6 月 22 日**
>
> 我很希望 LLM 界面能内置一个 UI/UX 功能：证据。我几乎总是手动做这件事。比如 LLM 建议我运行某些带参数的命令，我会手动去文档里查证 API，确认那些参数是对的，也确认我明白它们是干什么的。也就是说，我想复核 LLM 的记忆。如果有个功能能在生成事实性内容的同时，自动调出原始材料或可靠来源，并把相关段落高亮出来作为证据，那就太酷了。
>
> [查看原帖](https://x.com/karpathy/status/1804187473167421798)

## 09. 每道关卡都从观察模式开始

毁掉这套配置最快的办法，就是第一天就开启强制模式。

关卡拦下了一个不该拦的提交，有人浪费了一小时，有人删掉了 hook。你又回到了读 diff 的日子。

Claude Code 团队上线每一道新关卡都走同样的流程：先关闭，再观察，最后强制。

```plaintext
模式      会发生什么                               持续多久
off       什么也不做                               直到相关文件就位
observe   记录「would block」，什么也不拦          1 到 2 周
enforce   拦截；第 3 次尝试放行，并记录在案        从此以后
```

![幻灯 07/08「Watch first. Block later.」（先观察，后拦截）：off、observe、enforce 三种模式依次推进，文件提交到 main 后进入观察，一周没有误报再转为强制；左侧写着第一天就拦下好工作的关卡，第二天就会被删掉](../../assets/images/verification-engineering/08-body-2122715115778654208.png)

在观察模式下，每周读一次 .verify/gate.log。每一条「would block」，要么是真的漏网（很好，关卡在起作用），要么是误报（修检查，别修关卡）。哪一周一次误报都没有了，就切到强制模式。

即便在强制模式下，第三次尝试仍会放行，并记录在案。一道能把 Agent 永远困住的关卡不叫严格，叫坏了。Claude Code 并不完美，你的关卡也不该假装自己完美。

## 10. 每一次漏网都变成一条规则

关卡要是从不学习，用不了一个月你就会嫌它不够用。

下面是 Claude Code 团队把漏网变成规则的方式，比你想的还要严格：

→ 一种模式至少在 2 个 PR 里出现过、而且能从 diff 里识别出来，才能成为候选

→ 然后由三个 Agent 设法证伪它

→ 最后由一个人在 PR 里批准

这套配置里的回路简单些，但原理是同一个棘轮：

→ 出了问题，而 verify 没有抓到

→ 在 checks.json 里加一项检查：触发条件、检查内容、那次事故

→ 提交到 main，这样下一份碰到那段代码的 diff 就会跑这项检查

不稳定的测试也一样处理。Claude 不能跳过它们，不能加 sleep，也不能一直重试到变绿。如果找不到根本原因，它就删掉这个测试，并写下原因。测试要是第三次才通过，Agent 学到的就是：变红了就「再试一次」。

还要修剪。检查清单只有在你放任时才会一直变长。每月一次，删掉所有 60 天没触发过的检查。

这是一个棘轮。Agent 不可能犯同一个错误两次，而每漏网一次，整个代码仓库就更难弄坏一点。

## 11. 你缺的是哪项检查？

```plaintext
症状                                       → 缺的是
「测试通过」，但功能是坏的                 → verify skill 里的端到端测试
测试在评判它的那个 PR 里被改了             → 锁定文件，从 main 读取检查
"hello" 能用，碰到 emoji 就崩              → 属性测试
重写后返回的数据有细微差别                 → 差分测试
同样的故障出了两次                         → checks.json 里的一项检查
没有证据的「完成」                         → Stop 关卡
你还在读每一份 diff                        → evidence.md + Verified-by
关卡总在拦下好的工作                       → 退回观察模式
```

找到你的症状，先建那一项检查。第一天不需要全部到位。

## 12. 唯一能说明它在起作用的数字

测试通过率什么也说明不了。登录坏掉的那天，它照样是 100%。

要跟踪的是这两个数：

```plaintext
每次上线的阅读量 =
  你实际打开过的 diff 数
  ─────────────────────────
  上线的改动数

漏网数 =
  合并之后才发现、本该被某项检查抓住的 bug 数
```

第一天，每次上线的阅读量接近 1.0。你什么都打开看，这也是应该的。

目标是低于 0.1，也就是每上线十个改动只看一眼。

对于已经写进 checks.json 的那类 bug，漏网数应该降到零。如果同一类 bug 漏网两次，坏掉的是你的棘轮，不是你的 Agent。

Claude Code 团队也是这样审查自己的审查者的：看有多少合并后的改动被回滚、多少被维护者拒绝，再和规模相当、一直没出问题的改动比较。

## 13. 它能做什么，不能做什么

![幻灯 08/08「What it can and can't do」：左栏列出能做的六件事，右栏列出做不到的五件事；左侧写着关卡的诚实程度，取决于它背后的检查](../../assets/images/verification-engineering/09-body-2122716034071252993.png)

这套配置**能**：

→ 阻止 Claude 在没有新鲜证据时说「完成」

→ 让 Claude 每次提交前都像 QA 工程师那样跑一遍你的应用

→ 锁住检查，让改动没法给自己打分

→ 只跑这次 diff 需要的检查，而不是全部

→ 给每次提交盖章，未经验证的代码一条 git log 就能找出来

→ 每漏网一次就变得更严格一些

这套配置**不能**：

→ 替你写出好的检查。关卡的诚实程度，取决于 checks.json

→ 测试你从没让它看的东西

→ 在支付、鉴权和数据删除上代替你亲眼把关。这些留给你自己看

→ 免费运行。每次 verify 都要花 token 和时间

→ 补救一个模糊的目标。「把它弄得更好」没有完成的定义

安全值得单独查一遍。Claude Code 自带这项功能，能自动审查你的代码有没有安全漏洞。把它当作多加的一项检查，别拿它顶替你自己的检查。

> **Anthropic（[@AnthropicAI](https://x.com/AnthropicAI)）· 2025 年 8 月 7 日**
>
> Claude Code 现在可以自动审查你的代码有没有安全漏洞了。
>
> [查看原帖](https://x.com/AnthropicAI/status/1953135070174134559)

## 14. 今晚就做：一个晚上的方案

不需要整套都上，也能感受到差别。今晚就这么做：

→ 20 分钟：粘贴那条偷懒提示词，关卡设为观察模式

→ 10 分钟：写下头 5 项检查，你还记得的故障，每次对应一项

→ 15 分钟：交给 Claude 一个真实任务。别读 diff，读 evidence.md

→ 5 分钟：打开 .verify/gate.log。每一条「would block」，都是一次你本来要手动读的提交

→ 下周：把关卡切换到强制模式

到周五你就会知道，你做的审查里有哪一半真的在检查东西。

### 检查清单

存下来。在你相信任何一个「完成」之前，先过一遍。

```plaintext
[ ] 开工之前，先定义好「完成」
[ ] 每个改动都以一份 evidence.md 收尾：VERDICT、TESTS、E2E、NOT CHECKED
[ ] Claude 要跑真实的应用，而不只是跑测试
[ ] 跳过的测试算作失败
[ ] 检查从 main 读取，绝不从分支读取
[ ] 任何改动都不能碰测试、检查、hook 或 verify skill
[ ] 一个带评分标准的审查者，胜过两个没有标准的
[ ] 失败 3 轮就让 Agent 停下，把人叫进来
[ ] 每次提交都有一行 Verified-by，「none」也算
[ ] 新关卡一律从观察模式开始
[ ] 每次漏网都变成一项检查，连续 60 天没触发就删掉
```

## 转变

Karpathy 今年说过：编程 Agent 在去年 12 月之前基本不好使，从那以后基本好使了。他也点出了其中的前提：它们最擅长的，是那些你能验证、能测试其成果的任务。

> **Andrej Karpathy（[@karpathy](https://x.com/karpathy)）· 2026 年 2 月 26 日**
>
> 很难说清楚过去两个月里，AI 让编程发生了多大的变化：不是循序渐进、「照常进步」的那种，而是恰恰发生在去年 12 月。这话有不少保留，但在我看来，编程 Agent 在 12 月之前基本不好使，从那以后基本好使了。模型的质量、长程连贯性和韧劲都显著提高，能啃下又大又长的任务，其程度早已足以彻底打乱默认的编程工作流。
>
> 举个例子：周末我在给家里的摄像头做一个本地视频分析看板，于是写道：「这是我那台 DGX Spark 的局域网 IP 和用户名／密码。登录上去，配好 ssh 密钥，装好 vLLM，下载 Qwen3-VL 并跑基准测试，搭一个对视频做推理的服务端点，再做一个基础的网页 UI 看板，把所有东西测一遍，用 systemd 配置好，给你自己记下记忆笔记，再给我写一份 markdown 报告。」Agent 自己去干了大约 30 分钟，遇到好几个问题，上网查解决方案，逐一解决，写代码，测试，调试，配置好服务，然后带着报告回来，事情就这么做完了。我什么都没碰。就在 3 个月前，这很可能还是一个要花一整个周末的项目；而今天，它是你启动之后就可以忘掉 30 分钟的事。
>
> 结果是，编程正变得面目全非。你不再像计算机发明以来那样，在编辑器里一行行敲代码，那个时代结束了。你是在启动一个个 AI Agent，*用英语*给它们布置任务，并行地管理和审查它们的工作。最大的回报，在于想清楚怎样不断沿着抽象层级往上爬：搭建长期运行的编排型 Claw，配齐合适的工具、记忆和指令，让它们替你高效管理多个并行的 Code 实例。眼下，顶尖的「Agent 式工程」（agentic engineering）所能撬动的杠杆，感觉非常大。
>
> 它并不完美，它需要高层次的方向、判断、品味、监督、迭代，以及提示和点子。它在有些场景下比另一些场景好用得多（尤其是那些定义清晰、你能验证或测试其功能的任务）。关键在于培养直觉，把任务拆解得恰到好处，把好使的部分交出去，再在边边角角帮一把。但在我看来，这远远不是软件行业「一切照旧」的时刻。
>
> [查看原帖](https://x.com/karpathy/status/2026731645169185220)

资深工程师从来不是写代码最多的那个人。

而是知道怎么判断它能不能用的那个人。

提示词问的是：

我该说什么？

图问的是：

什么能同时运行？

验证问的是：

你怎么知道？

你的 Agent 不需要一个审查者。

它们需要的是一个没法争辩的「完成」定义。

写一次。然后，别再读 diff 了。
