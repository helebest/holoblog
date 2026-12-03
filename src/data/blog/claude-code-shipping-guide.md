---
title: 用 Claude Code 交付代码的实用指南
pubDatetime: 2026-11-25T15:40:00+08:00
author: Addy Osmani（@addyosmani）
sourceType: translation
translationOf: https://x.com/addyosmani/status/2125492213903978917
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 翻译转载 Addy Osmani（@addyosmani）原文：开了 PR 之后的琐事，交给 Agent。Claude Code 团队的实践：先用 /code-review 自审，再用 /ship 和 /steward 盯着 PR 走到合并，把反复出现的意见写成规则文件，最后用 Claude Ship 在团队范围内以观察模式安全落地。
ogImage: ../../assets/images/claude-code-shipping-guide/01-cover-2125462635407982592.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[A practical guide to shipping with Claude Code](https://x.com/addyosmani/status/2125492213903978917)，作者 Addy Osmani（[@addyosmani](https://x.com/addyosmani)），发布于 2026 年 11 月 25 日 15:30（北京时间）。文中代码与配置示例保留原文，并在其后附中文大意。

---

![封面：A practical guide to shipping with Claude Code（用 Claude Code 交付代码的实用指南）。右侧是一条时间线：PR 开启，依次经过失败的 CI、评审评论、合并冲突，最后合并](../../assets/images/claude-code-shipping-guide/01-cover-2125462635407982592.jpg)

我们刚刚发布了 [Claude Ship](https://claude.com/resources/articles/introducing-claude-ship)，它可以审查你的拉取请求（PR）、着手修复问题，并批准符合团队策略的 PR。你可能已经为这些步骤准备了自己的 skill 或工作流，但我们想提供另一种选择。本指南结合我在 Claude Code 团队的经验，为你逐一介绍这些步骤。

开了 PR 之后，通常还有一堆后续工作要做：

- CI 挂了
- 评审返回了六条评论
- 合并 main 分支时出现冲突

每件都是小事，但每件都会把你从专注的工作中拽出来。

在我们团队，这些后续工作通常由 Agent 来处理。比如，它可以接手评审者发现的问题，等作者回来时，PR 已经更新过一轮了。

以我的经验来看，这种写代码的方式既更高效，也更惬意。它把上下文切换降到最低，让我一直保持在心流状态。

关于 Claude Code 团队的代码审查流程，我们[在这里](https://claude.dev/blog/solving-code-review-at-anthropic/)聊过；支撑它的验证流程，我们[在这里](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)也聊过。

![Claude Ship 三个环节示意：Review（Code Review）先发现 2 个问题，Fix（PR Steward，beta）推送修复；再发现 1 个问题，再修复；直到没有问题，Approve（Claude Approvals，beta）按团队策略批准，PR 进入「可以合并」。底注：Claude Ship 使用 AI，可能漏掉 bug、安全漏洞或其他问题](../../assets/images/claude-code-shipping-guide/02-body-2125459702616330241.png)

Claude Ship 面向的是在 GitHub 上协作、但自己没有管理员权限的开发者或技术负责人。你现在就可以自己动手跑几条命令，把积累下来的经验存成仓库里的文件，交给团队评审。只有当团队希望 Agent 在团队的 PR 上自动执行这些操作时，才需要管理员介入。

你仍然是这套流程的架构师：做什么、怎么做、合并的门槛在哪里，都由你来定。

![图 1「PR 之后的流程」：顶部是「你」，负责范围、设计和合并门槛；下面三栏依次是你运行的命令（无需管理员：/code-review、/ship、/steward），把学到的东西写成你提交、在 PR 里评审的文件（CLAUDE.md、REVIEW.md、verify skill、steward skill、.claude/approvals.yml），以及团队开启的 Agent，即 Claude Ship（Code Review、PR Steward（beta）、Claude Approvals（beta）），它们读取这些规则](../../assets/images/claude-code-shipping-guide/03-body-2125457949355323392.jpg)

## PR 之后的流程

开了 PR 之后，你需要做三件事：发现问题、解决问题，以及最终决定这个改动能否合并。

**Claude Ship 由三个 Agent 组成，分别负责这三项工作：Code Review、PR Steward（beta）和 Claude Approvals（beta）。**

Code Review 会对照整个代码库，从多个维度深入审查 PR。它会收集发现的问题，通过对抗式验证逐条核实，分类后发布到 PR 上。

![Code Review 在 src/api/retry.ts 的 diff 上留下的一条红色发现：服务器已经在限流时，重试会背靠背地发出去。Retry-After 可能是 HTTP 日期，会让 wait 变成 NaN；也可能缺失，变成 0；两种情况下 sleep(wait) 都会立即返回。修复建议：两种格式都解析，没有可用值时退回指数退避。下方展开「为什么标记」和验证依据](../../assets/images/claude-code-shipping-guide/04-body-2125460545881161728.png)

PR Steward 致力于让 PR 保持全绿，但在设计上不会批准或合并 PR。遇到 CI 检查失败、合并冲突，或是来自 Code Review、其他审查工具和团队成员的评审反馈，它都会主动介入。每次推送后，它都会评论说明改动了什么，以及如何撤销。

![PR #481「Retry rate-limited requests in the API client」的时间线：claude 加上 claude-pr-steward-watching 标签，留言确认 Code Review 的发现成立并着手修复；推送提交 3f9c2ab，说明改了什么、如何撤销（revert 该提交或移除标签）；最后所有检查通过，Code Review 未发现问题](../../assets/images/claude-code-shipping-guide/05-body-2125460682317631488.jpg)

接下来，**Claude Approvals** 会执行团队以文件形式存放在仓库中的批准策略。如果策略允许，Claude 可以自行批准常规改动；在特定场景下，它也可以要求更深入的人工签核。它就像一个更智能的 CODEOWNERS 文件。团队可以让 Claude Approvals 在决策时综合参考多种信号，包括 Code Review 的审查结果或团队自定义的分类器。

![web-app/.claude/approvals.yml 示例：大部分代码需要两人，Claude 审查通过时一人即可；docs 目录在 Claude 审查通过时由 Claude 批准、无需人工席位（高亮）；services/billing 需要两名非作者，其中一名来自 payments 团队](../../assets/images/claude-code-shipping-guide/06-body-2125461289023754240.jpg)

Code Review 现已全面可用，另外两个功能仍处于 beta 阶段。/ship 是你在 Claude Code 中手动运行的命令，用于在自己的 PR 上试用 Claude Ship。它内置于最新版 Claude Code 中，即使管理员尚未开启任何 Agent，你也能直接使用。

前两步现在就可以实现部分自动化。最后一步的决策规则，则由你在分支保护设置以及团队采用的策略文件（如有）中自行定义。下面结合 Claude Ship 的三个 Agent 来具体拆解一下：

![「哪个命令，什么时候用？」时间轴：推送之前用 /code-review，在别人看之前找出 bug；准备开 PR 时用 /ship，开 PR、审查并盯着它；PR 已经开了用 /steward，让它持续推进。后两者在你的会话里运行，需保持会话开着。下方黑底：团队的 PR 自动交给 Claude Ship，即团队开启的 Agent：Code Review（全面开放）、PR Steward（beta）、Claude Approvals（beta）](../../assets/images/claude-code-shipping-guide/07-body-2125458033220481024.jpg)

![表格「哪个命令，什么时候用？」：在别人看之前找 bug，运行 /code-review，在你的会话里；开 PR、审查并持续处理反馈，运行 /ship，在你的会话里；照看已经开好的 PR，运行 /steward，在你的会话里；在团队所有 PR 上自动做这些事，用 Claude Ship，默认在 Anthropic 云端，由团队配置](../../assets/images/claude-code-shipping-guide/08-body-2125458095421984768.jpg)

## 在你自己的 PR 上

**今天就从 /code-review 开始**

如果这篇文章里你只打算照做一件事，那就是：推送之前先审查你的分支。在这个阶段抓到的 bug，就不太会在之后变成评审评论或失败的检查，把你从下一个任务里拽出来。在 Claude Code 的提示符下输入这条命令：

```text
/code-review
```

它会审查你分支上的提交以及尚未提交的改动，排查正确性方面的 bug。有几种变体值得留意：

```text
/code-review high 1234       # review PR 1234 at high effort
/code-review --fix           # apply the findings to your working tree
/code-review --comment 1234  # post the findings on the PR
/code-review ultra           # run a deeper review in the cloud
```

```caption
以 high 力度审查 PR 1234；
把发现的问题直接修到你的工作区；
把发现的问题发布到 PR 上；
在云端做一次更深入的审查。
```

力度范围从 low 到 max：low 只返回最有把握的问题，力度越高，覆盖的范围越广（也会包含一些它没那么确定的发现）。该命令会记住你上次使用的力度，因此当风险等级变化时，记得重新指定。

几点注意事项：

- 使用 ultra 设置时要格外小心：它在云端运行，需要登录 claude.ai，且可能独立于你的套餐单独计费。试用前请先阅读 [ultrareview 文档](https://code.claude.com/docs/en/ultrareview)。
- 后台审查期间由 --fix 做出的修改，/rewind 可能无法捕获。如果想方便回退，请先提交代码。
- 本地的 /code-review 会读取你的 CLAUDE.md 文件，但不会读取 REVIEW.md。这一点后面会用到。

你首先应该把 /code-review 跑上几次，摸清它能抓到什么问题、在哪些地方容易出错。这些经验后面会用到。

**下一个 PR，运行 /ship**

准备好之后，输入：

```text
/ship
```

如果你的分支还没有对应的 PR，/ship 会：

1. 提交待提交的改动。它的行为相当于运行了 git add -A，因此会遵守你的 .gitignore。必要时它会创建分支，并利用当前会话来生成提交信息。提交前它会通知你，按 Esc 可以中止。
2. 以你的身份推送并创建 PR。
3. 使用 /code-review 进行一次代码审查（除非该提交已经被 Code Review 审查过）。如果审查发现了问题，它会自动修复其中它认为成立的问题。
4. 盯守该 PR，最长持续七天。期间它会处理失败的检查、冲突和评审评论；一旦 PR 被合并或关闭，它就会退出。

第一步中 /ship 会像执行 git add -A 一样提交待提交的改动，这有时会让人措手不及，因此在运行 /ship 前务必先跑一下 git status。

如果改动涉及文件名疑似包含密钥的文件，或用于设定规则的文件（如 CLAUDE.md、REVIEW.md，以及 .claude/ 或 .github/ 目录下的任何文件），该命令都不会提交它们。这些改动需要你事先手动提交。

此外，如果你在公开仓库中工作，该命令不会替你提交任何改动。你必须先手动提交所有待提交的改动才能继续；如果 PR 已经存在，它也不会包含你尚未提交的改动。

**可选：指定力度、PR 或机器人**

```text
/ship high            # run at high effort
/ship 41              # work on pull request #41
/ship +my-lint-bot    # also read comments from my-lint-bot
/ship stop            # end the watch
```

```caption
以 high 力度运行；
处理 #41 号 PR；
同时读取 my-lint-bot 的评论；
结束盯守。
```

默认情况下，该命令会读取你本人、拥有写权限的成员以及 Claude GitHub App 的评论。你可以用 +name 的格式额外指定机器人。如果该机器人发表了评论，其内容会被当作一条需要对照代码核实的断言。

![图 2：/ship 的一次完整运行，左边是终端，右边是 PR，共 6 步：提交（即将向新分支提交 3 个文件，按 Esc 中止）；开 PR（#41，以 mira 的身份）；审查并修复（发现零数量行会除以零，修复并推送）；红色检查被修好（更新快照后单元测试通过）；回复评论，并把一个设计问题交还给作者；等待人来批准（检查通过、评论已答复，还差 1 个批准）。底注：保持会话开着、电脑不休眠、分支保持检出，/ship stop 结束盯守](../../assets/images/claude-code-shipping-guide/09-body-2125458299013537792.jpg)

**让 Claude 盯守 PR**

Claude 会以你的身份在你的机器上盯守 PR，消耗你的额度。合上笔记本电脑就会中断，因此请保持会话开启且机器处于唤醒状态。你还需要先登录 GitHub CLI（运行 gh auth login），并且它只会盯守你自己创建的 PR。

除了 [auto 模式](https://code.claude.com/docs/en/permission-modes)之外，在其他模式下，[盯守](https://code.claude.com/docs/en/ship-command#what-claude-does-during-a-watch)每次遇到提示都会暂停等待你的响应。在 bypass-permissions 模式下，它不会启动盯守。注意，在 Windows 上，/ship 会创建 PR 并进行审查，但不会启动盯守。

请确保盯守拥有自己独立的检出。你需要让该分支一直保持检出状态；如果打算立刻投入下一个任务，请务必为其中一个任务使用单独的 worktree。

如果盯守启动失败，Claude 会说明原因，但仍会继续审查 PR。例如，如果你仓库的 .claude/settings.json 中为 Bash 配置了 PreToolUse 或 PermissionRequest hook，就无法运行盯守。

此外，在你离开期间，盯守仍会消耗模型轮次，因此会计入你的套餐用量或 API 账单。第一次使用时，建议守在机器旁确认用量是否符合预期。

**只在你信任的仓库上运行盯守**

必要时，盯守会将基础分支合并进你的分支，然后运行测试等命令。换句话说，任何能向基础分支合入改动的人，在盯守期间都相当于能在你的机器上执行命令。**请只在你信任所有基础分支合入权限者的仓库上，在本地运行盯守。**

Claude 被明确要求绝不合并 PR，Claude Code 也会在无人值守的轮次中限制它能执行的 gh 和 git 命令，防止直接合并或强制推送。盯守自己创建的提交也会排除设定规则的文件：.github/、CODEOWNERS、CLAUDE.md、.claude/、git hooks 等。

不过，这并不能防住所有攻击途径。例如，测试脚本同样以你的凭据运行；如果你在某个轮次中途输入了消息，该轮次的限制就会被解除。此外，如果仓库启用了自动合并，盯守提交的某个修复，恰好可能成为让 GitHub 满足合并条件的那一步。

再者，Claude 在盯守期间的提交和推送不受仓库本地 git hooks 的约束，因此务必将所有必需的检查添加到 CI 和分支规则中。

首次使用前，请在产品中运行 /ship terms，查看盯守的完整条款。

**已有的 PR，用 /steward**

很多 PR 不需要再审一遍，只是需要有人跟进到合并为止。如果你手头有这样的 PR，检出对应分支并运行：

```text
/steward 41
```

它只会运行 /ship 中的盯守部分：直接盯守你创建的 PR，处理失败的检查、冲突和评论等问题，而不先做代码审查。

如果不指定 PR 编号，它会盯守当前分支对应的 PR。它同样支持 +name 格式的机器人参数，前述注意事项也全部适用。

不过，如果某个 PR 已经带有 Steward 标签，它就不会运行本地盯守。如果无法启动盯守，/steward 不会执行任何操作。

如果想停止盯守，使用 /steward stop 或 /ship stop 都可以。由于一个会话同一时间只能运行一个盯守，启动新的盯守会终止之前的盯守。

不要把 /steward 和 PR Steward 混淆。PR Steward 是一项团队服务，由管理员启用后以 claude[bot] 的身份运行；而 /steward 命令是以你的身份在你的会话中运行的。

检查标红的 PR 是很好的切入点，陷入冲突循环的 PR 也很适合。相反，正处于设计争论中的 PR 就不合适，因为这种争论需要由你亲自拍板。

**更大的决定，Claude 会上报给你**

在盯守过程中，Claude 被要求自行处理小改动，把更大的决定上报给你。比如：

- 要求重新设计某部分内容，例如新的 API 或更大的改动范围
- 它未能解决的安全问题

针对同一个问题，它最多推送 3 次，随后就会汇报它尝试过的方案。

这大体对应我们在[验证博客文章](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)中的观点：如果反复运行同一个检查，三轮之后依然失败，那很可能是思路错了。

到了这一步，它就会把问题上报给代码作者。

![三个命令各自覆盖的范围：/code-review（推送前）负责发现问题；/ship（准备开 PR）发现问题并逐一处理；/steward（PR 已开）负责处理问题；「做决定」这一栏始终留给你、你的分支规则和你的策略](../../assets/images/claude-code-shipping-guide/10-body-2125458447131144192.jpg)

## 在你的仓库里

积累了几个 PR 的经验后，你会开始发现一些规律。比如：

- 同一个评审者反复提出相同的意见
- 某个环境搭建步骤，Claude 每次都得自己摸索
- 某个时好时坏的检查

你可以开始把这些经验记录下来留给团队，具体写进哪个文件，取决于需要由哪个工具来读取：

![表格「这些该写在哪里？」：代码应遵循的约定写进 CLAUDE.md，由 Claude Code、本地 /code-review、Code Review 和 PR Steward 读取；关于 PR 如何评审的规则写进 REVIEW.md，由 Code Review 和 PR Steward 读取，本地 /code-review 不读；如何启动和操作应用写进 .claude/skills/verify/SKILL.md，Claude Code 验证改动时读取；这里的 PR 该如何照看写进 .claude/skills/steward/SKILL.md，由 /ship、/steward 和 PR Steward 读取](../../assets/images/claude-code-shipping-guide/11-body-2125458611036147712.jpg)

![图 3「这些该写在哪里？」：四个例子，各列出文件、读取者和示例规则。评审者反复要求租户隔离，写进 CLAUDE.md；生成文件上的 Nit 太多，写进 REVIEW.md；我总在解释怎么启动应用，写进 verify skill（用 npm run dev:stack 启动整套服务）；锁文件冲突被手工编辑，写进 steward skill（用 npm install 重新生成锁文件，不要手改）。注：本地 /code-review 不读 REVIEW.md](../../assets/images/claude-code-shipping-guide/12-body-2125458683958317056.jpg)

**反复出现的评论，变成审查规则**

假设同事两次提醒你，新查询里要加上租户检查。如果你使用的是本地审查，可以把这条写进 CLAUDE.md，因为 /ship 会调用 /code-review 进行审查。如果你的仓库启用了 Code Review，仅用于审查的规则可以放进根目录的 REVIEW.md：

<!-- prettier-ignore -->
```markdown
# Review instructions

## What Important means here

Wrong results, leaked data or anything that blocks a rollback.
Style and naming are Nit at most.

## Always check
- Database queries are scoped to the caller's tenant.
- New API routes have an integration test.

## Keep it quiet
- Report at most five Nits.
- Skip generated files and lockfiles.
- Behavior claims need a file and line.
```

```caption
审查说明。
这里的 Important 指什么：错误的结果、泄露的数据，或任何会阻碍回滚的问题；风格和命名最多算 Nit。
必查项：数据库查询限定在调用者的租户范围内；新的 API 路由要有集成测试。
保持安静：Nit 最多报五条；跳过生成文件和锁文件；对行为的断言要给出文件和行号。
```

Code Review 不会读取被审查 PR 中的 REVIEW.md 文件。此外，只有当默认分支受保护时，它才会遵守部分指令，例如排除路径和限制 Nit 数量。

并非每条评论都值得上升为规则。我们团队有一条原则：某个模式至少要在 2 个 PR 中重复出现，才考虑将其写成规则；随后由人工批准添加该规则的 PR。这是个不错的衡量标准。同时，也要按需删除规则。

**反复出现的环境搭建，变成 verify skill**

如果你发现自己总在教 Claude 如何启动应用、如何进入特定页面，那就直接把它写下来。创建 .claude/skills/verify/SKILL.md，可以放在根目录，也可以放在对应代码的目录中。

<!-- prettier-ignore -->
```markdown
---
name: verify
description: Run the web app and exercise a change end to end. Use before committing.
---
```

```caption
名称 verify；
描述：运行 Web 应用，端到端地走一遍改动，提交之前使用。
```

1. 用 npm run dev:stack 启动整套服务。
2. 等待 3000 端口上的 /healthz 返回 200。
3. 用预置的测试账号登录。
4. 在浏览器里走一遍改动过的流程，并截图。
5. 报告你执行了哪些步骤、看到了什么。没有这些，就不要报告成功。

记得把命令替换成你自己的。

让 Claude 多跑几遍，修掉任何不稳定的地方。人们会无视自己不信任的验证流程。

**反复出现的 PR 维护，变成 steward 规则**

这一点很容易被忽略。本地盯守会从你的工作目录读取 .claude/skills/steward/SKILL.md 文件，而运行在 Anthropic 云端的 PR Steward 则从默认分支读取该文件。下面是一个例子：

<!-- prettier-ignore -->
```markdown
---
name: steward
description: House rules for looking after PRs in this repository
user-invocable: false
disable-model-invocation: true
---
```

```caption
名称 steward；
描述：本仓库照看 PR 的内部规矩；
不允许用户调用；禁止模型自行调用。
```

- 用 npm install 重新生成锁文件，不要手改。
- `e2e-nightly` 时好时坏。先重跑一次，再去找原因。
- 推送修复之前，先运行 npm test 和 npm run lint。
- 关于 API 设计的评论，留给作者处理。

在这个例子中，顶部的那两项设置让它既不会出现在 / 菜单里，也不会被 Claude 自行挑选为 skill。

steward 文件无法改变盯守的限制。不过，任何有权限向该仓库合并代码的人都能编辑这个文件，因此审查对它的修改时，要像审查 CI 修改一样谨慎。

如果你的团队之后启用了 PR Steward，一旦这些规则进入默认分支，就会在 Anthropic 云端生效。

## 在团队的所有 PR 上

**把 PR 之后的流程标准化**

在自己的几个 PR 上跑过 /ship 之后，你就能大致了解 Claude Ship 在团队的所有 PR 上能发挥什么作用。本文接下来的内容，正是为你和管理员沟通这件事准备的，涵盖该向他们申请什么资源，以及如何安全地逐步推广。

要[开始使用](https://code.claude.com/docs/en/claude-ship#who-can-use-claude-ship)，你需要向管理员申请：一个仓库、几位志愿者，以及一段有限的试用期，在你们自己的 PR 上测试 Claude Ship。

1. **提前就预算限制达成一致。**
2. **保护仓库的默认分支。** 仓库管理员可以配置这项要求，确保任何更新都必须通过 PR，且最新一次推送已获得批准；同时确保 Claude GitHub App 不在绕过名单中。
3. **为该仓库启用 Code Review。** Owner（即你在 Claude 组织中的管理员角色）可以启用 Code Review。
4. **以手动模式启用 PR Steward。** 同一位 Owner 可以启用 PR Steward，使其在有写权限的用户评论 @claude steward 时介入，或在作者选择开启时自动介入。评论 @claude stop 即可让 Steward 停止。
5. **创建一份观察模式的批准策略。** 这个文件与其他文件无异，你可以在自己的 PR 中创建它；但由于合并该文件会为仓库启用 Approvals，请先与 Owner 沟通确认。

PR Steward 在设计上不会批准或合并 PR，因此请务必通过分支保护规则，确保合并前必须获得所需的批准。

PR Steward 会读取评审者的评论并据此执行操作。和所有解析文本的 Agent 一样，它可能会被评论内容欺骗。请确保只在协作者可信的仓库中使用它，并仔细检查 PR Steward 根据不可信用户的评论所做的改动。

**配置你的第一份批准策略**

Claude Approvals 会从默认分支上的 .claude/approvals.yml 文件中读取批准策略。一份简单的入门策略可以是这样：

<!-- prettier-ignore -->
```yaml
# .claude/approvals.yml

version: 1
mode: observe

rules:
- purpose: "A change takes two people."
paths: ["**"]
verdict: { claude: comments, seats: 2 }
advisory: [claude/code_review]

- purpose: "A change to the review rules takes two people."
paths: ["**/.claude/**", "**/REVIEW.md", "**/CLAUDE.md", "**/CODEOWNERS", ".github/**"]
nested: inherit

verdict: { claude: comments, seats: 2 }
```

```caption
观察模式。
规则一：任何改动都需要两个人；适用于所有路径；Claude 只评论，需要 2 个席位；Code Review 作为参考。
规则二：修改审查规则需要两个人；适用于 .claude、REVIEW.md、CLAUDE.md、CODEOWNERS 和 .github；规则延伸到子目录；Claude 只评论，需要 2 个席位。
```

seats 是必须批准的人数，PR 作者本人可以占其中一个席位。

这里有个需要注意的地方：盯守合并了基础分支后，最新的提交会是一个合并提交，而这个提交的作者席位上是空缺的。因此，PR 作者需要评论 @claude approve。

当一条规则的 verdict 为 claude: comments 时，Claude 不会批准。如果同时匹配到多条规则，则以最严格的那条为准。在观察模式下，检查会输出结果，但不会执行批准。

请务必保留 advisory 那一行。策略文件进入默认分支后，Code Review 只会在匹配到明确提及它的规则的 PR 上自动启动，所以少了这一行，你的自动审查就会停止。参考性的审查不影响最终裁决，并按你现有的设置运行。只要策略中提及了 Code Review，就可能触发计费审查，即使在关闭了 Code Review 的地方也是如此。

如果想看看哪些路径在 Claude 审查通过后可以降低批准门槛，你可以把 advisory 那一行替换为 override，并相应更新这条规则的 purpose（例如：「Claude 审查通过时，一人即可，并由 Claude 批准。」）。

<!-- prettier-ignore -->
```yaml
 override:
      - { if: "claude/code_review = pass", verdict: { claude: approves, seats: 1 } }

```

```caption
覆盖条件：如果 Claude 的代码审查通过，裁决改为 Claude 批准，只需 1 个席位。
```

由于 override 同样提及了 Code Review，这些 PR 依然会触发自动审查。当审查通过时，override 会替换该规则原本的裁决，改为 1 个席位加上 Claude 的批准。PR 作者自己就能填补这 1 个席位，因此检查现在可以报告「Claude 本会批准」。但需要注意的是，PR 中的文字可能会左右 Claude 的审查结果；一旦发生这种情况，这个 override 就会降低该 PR 所需的批准门槛。

如果某些路径必须始终由人工把关，请把它们放进一条没有 override 的规则中（见下一节第 1 步）。合并之前请先通知预算负责人，因为**这样配置的策略会在每次推送时触发计费的 Code Review，即使处于观察模式也是如此**，且不受你现有的 Code Review 设置限制。

你也可以针对「这个 PR 是否涉及迁移？」这类问题构建自己的分类器。[自定义分类器](https://code.claude.com/docs/en/approvals-classifiers#add-a-custom-classifier)存放在默认分支的 .claude/classifiers/<name>/def.yml 中，每次运行都会计费，在观察模式下也不例外。起步阶段，建议先聚焦于路径和 Code Review 的结果。

**监控，再过渡到强制执行**

我们团队内部的提交闸门也采用了与观察模式相同的流程。它会在观察模式下记录本来会做出的决定，以便我们在将其设为强制要求之前先分析误判情况。你可以在 Claude Approvals 检查及其附带的评论中看到这些决定。

请记住，只有真正去监控，观察模式才有意义。运行一两周后，回头复盘已合并的 PR，对比这些决定与评审者的实际做法。

前两行在你加上 override 之后才适用。

![表格「观察到的裁决该怎么处理」：策略说会批准、评审者无补充地批准了，保留规则；策略说会批准、评审者要求修改，加一条需要人的路径规则，或者如果本该由审查发现，就修 REVIEW.md；策略说需要两人、评审者每次扫一眼就批准，看过足够多例子后考虑收窄规则；策略说需要两人、评审者确实有疑问，保留规则](../../assets/images/claude-code-shipping-guide/13-body-2125459223580749824.jpg)

![图 4「读懂一次观察到的裁决」：三个示例 PR。A：#52 修复安装文档里的坏链接，Code Review 通过，观察模式下会被 Claude 批准，由第一条规则的 override 决定，评审者无补充，保留规则。B：#58 修改计费里的按比例计费，同样会被 Claude 批准，但评审者要求修改，应为 src/billing/** 加一条需要非作者的路径规则。C：#63 收紧 REVIEW.md 里的 Nit 上限，需要两人，由第二条规则决定（两条规则都匹配，最严格的胜出），评审者确实有疑问，保留规则。下方附带 override 的 .claude/approvals.yml](../../assets/images/claude-code-shipping-guide/14-body-2125459348197666816.jpg)

挑几个示例 PR 过一遍：换作是你，会怎么决定？是哪条规则做出了这个决定？你会做哪些调整？重点关注第二行，在放宽任何规则之前，先把这类问题解决掉。

启用强制执行前有一点需要了解：Claude 的批准在 GitHub 上算作真正的批准。如果某个规则集只需要一个批准，那么光有 Claude 的批准就可能足够了。因此，请把你的策略和分支规则放在一起对照查看。

如果你启用了自动合并，同时又配置了仅靠作者自己就能满足的策略（例如上面的 override），就可能出现无人介入、PR 却自动合并的情况。请针对每条路径明确决定这是否可以接受，并记录下来。

然后，按以下顺序锁定规则：

1. 对于始终需要第二双眼睛把关的路径，使用一条不含 if 也不含 override 的规则。任何分类器结果都无法推翻它，而 nested: inherit 会将其继承到拥有独立策略的子目录中。

<!-- prettier-ignore -->
```yaml
- purpose: "Auth, billing and CI take a person who isn't an author."
    paths: ["src/auth/**", "src/billing/**", ".github/**"]
    nested: inherit
    verdict:
      claude: comments
      seats: [{ count: 1, from: [humans, "!pr/authors"] }]

```

```caption
认证、计费和 CI 的改动需要一个非作者的人；规则延伸到子目录；
Claude 只评论；需要 1 个来自人类、且不是 PR 作者的席位。
```

2. 删除 mode: observe 并合并。现在，凡是规则允许的地方，Claude 都会执行批准。
3. 大约五分钟后，在处于打开状态的 PR 上评论 @claude approvals rerun，以清理过期的检查结果。重新运行可能会再次产生分类器费用。
4. 请仓库管理员将 Claude Approvals 检查设为必需，并选择 Claude 应用作为其来源。在此之前，无论该检查结果如何，PR 都有可能被合并。

Claude Ship 和本地命令均使用 AI，它们可能会遗漏 bug、安全隐患及其他问题，因此请保留你现有的所有测试、扫描工具和评审者。

## 这周可以试试的事

我想明确一点：在 Claude Code 团队，谁调用了 Agent，谁就要为改动负责，就像这些代码是他亲手敲出来的一样。

你的团队依然要对 PR 的范围、设计、证据以及何时允许合并的规则负责。秉持这些原则，你可以从这里开始尝试：

1. **今天：** 在当前分支上运行 /code-review，记下它哪里判断错了、漏掉了什么。
2. **下一个 PR：** 在一个你信任所有合入权限者的仓库里，试试 /ship，并守在机器旁观察。也可以在另一个终端和另一份 git 检出中，对一个已有的 PR 试试 /steward。
3. **周五之前：** 把你重复强调得最多的一条规则写进 CLAUDE.md、REVIEW.md 或某个 skill，开一个小 PR。提交需要你自己完成，因为 /ship 不会提交规则文件。把这个 PR 和那份观察模式的示例策略分享给你的团队。

如果你照着做了，我很想听听哪个规则文件带来的影响最大，以及你选择继续亲手完成的是哪些任务。

![Pangram 的检测结果「Mostly Human-Written」（以人工写作为主）：AI 16%，AI 辅助 0%，人工 84%；分析认为这段文字在写作时用了一些 AI 辅助](../../assets/images/claude-code-shipping-guide/15-body-2125469029204885504.png)
