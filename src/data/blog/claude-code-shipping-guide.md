---
title: 用 Claude Code 交付代码的实用指南
pubDatetime: 2026-11-25T15:40:00+08:00
author: Addy Osmani（@addyosmani）
tags:
  - AI 智能体
  - 工程实践
  - 转载
description: 翻译转载 Addy Osmani（@addyosmani）原文：开了 PR 之后的琐事，交给 Agent。Claude Code 团队的实践：先用 /code-review 自审，再用 /ship 和 /steward 盯着 PR 走到合并，把反复出现的意见写成规则文件，最后用 Claude Ship 在团队范围内以观察模式安全落地。
canonicalURL: https://x.com/addyosmani/status/2125492213903978917
ogImage: ../../assets/images/claude-code-shipping-guide/01-cover-2125462635407982592.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[A practical guide to shipping with Claude Code](https://x.com/addyosmani/status/2125492213903978917)，作者 Addy Osmani（[@addyosmani](https://x.com/addyosmani)），发布于 2026 年 11 月 25 日 15:30（北京时间）。文中代码与配置示例保留原文，并在其后附中文大意。

---

![封面：A practical guide to shipping with Claude Code（用 Claude Code 交付代码的实用指南）。右侧是一条时间线：PR 开启，依次经过失败的 CI、评审评论、合并冲突，最后合并](../../assets/images/claude-code-shipping-guide/01-cover-2125462635407982592.jpg)

我们刚刚发布了 [Claude Ship](https://claude.com/resources/articles/introducing-claude-ship)，它能审查你的拉取请求（PR）、着手修复问题，并批准符合团队策略的 PR。对于这些环节，你可能已经有了自定义的 skill 或工作流，但我们希望能提供另一种选择。本指南将结合我在 Claude Code 团队的经验，带你逐一了解这些步骤。

开了 PR 之后，通常还有一堆后续工作等着你：

- CI 检查失败
- 评审回来了，带着六条意见
- 合并 main 分支时出现冲突

这些都是琐碎的小事，但每一件都会打断你的专注状态。

在我们团队，这些后续工作通常交由 Agent 处理。例如，它可以接手评审者发现的问题；这样等作者回来时，PR 已经更新过一轮了。

根据我的经验，这种写代码的方式不仅效率更高，也更令人愉悦。它将上下文切换降至最低，让我能始终保持心流。

关于 Claude Code 团队的代码审查流程，我们曾[撰文探讨](https://claude.dev/blog/solving-code-review-at-anthropic/)；而支撑该流程的验证机制，也[已有专文介绍](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)。

![Claude Ship 三个环节示意：Review（Code Review）先发现 2 个问题，Fix（PR Steward，beta）推送修复；再发现 1 个问题，再修复；直到没有问题，Approve（Claude Approvals，beta）按团队策略批准，PR 进入「可以合并」。底注：Claude Ship 使用 AI，可能漏掉 bug、安全漏洞或其他问题](../../assets/images/claude-code-shipping-guide/02-body-2125459702616330241.png)

Claude Ship 专为在 GitHub 上协作但没有管理员权限的开发者或技术负责人打造。你现在就可以自己动手，运行几条命令，并将摸索出的经验存为仓库文件，交由团队评审。只有当团队希望 Agent 在所有 PR 上自动执行这些操作时，才需要管理员介入。

你依然是这套流程的架构师：做什么、怎么做、合并的门槛在哪里，全由你来定义。

![图 1「PR 之后的流程」：顶部是「你」，负责范围、设计和合并门槛；下面三栏依次是你运行的命令（无需管理员：/code-review、/ship、/steward），把学到的东西写成你提交、在 PR 里评审的文件（CLAUDE.md、REVIEW.md、verify skill、steward skill、.claude/approvals.yml），以及团队开启的 Agent，即 Claude Ship（Code Review、PR Steward（beta）、Claude Approvals（beta）），它们读取这些规则](../../assets/images/claude-code-shipping-guide/03-body-2125457949355323392.jpg)

## PR 之后的流程

开了 PR 之后，你需要做三件事：发现问题、解决问题，并最终决定该改动能否合并。

**Claude Ship 由三个 Agent 组成，分别处理上述工作：Code Review、PR Steward（beta）和 Claude Approvals（beta）。**

Code Review 会结合整个代码库，从多个视角对 PR 进行深度审查。它会收集发现的问题，以对抗的方式逐条验证、分类，再发布到 PR 中。

![Code Review 在 src/api/retry.ts 的 diff 上留下的一条红色发现：服务器已经在限流时，重试会背靠背地发出去。Retry-After 可能是 HTTP 日期，会让 wait 变成 NaN；也可能缺失，变成 0；两种情况下 sleep(wait) 都会立即返回。修复建议：两种格式都解析，没有可用值时退回指数退避。下方展开「为什么标记」和验证依据](../../assets/images/claude-code-shipping-guide/04-body-2125460545881161728.png)

PR Steward 致力于让 PR 保持全绿状态，但其设计初衷是不批准也不合并 PR。无论是 CI 检查失败、合并冲突，还是来自 Code Review、其他审查工具或团队成员的评审意见，它都会主动介入处理。每次推送后，它都会留言说明修改了什么以及如何撤销。

![PR #481「Retry rate-limited requests in the API client」的时间线：claude 加上 claude-pr-steward-watching 标签，留言确认 Code Review 的发现成立并着手修复；推送提交 3f9c2ab，说明改了什么、如何撤销（revert 该提交或移除标签）；最后所有检查通过，Code Review 未发现问题](../../assets/images/claude-code-shipping-guide/05-body-2125460682317631488.jpg)

接下来，**Claude Approvals** 会执行团队写在仓库文件中的批准策略。如果策略允许，Claude 可以自行批准常规改动；遇到特定场景，也可以要求更严格的人工签核。它就像一个更聪明的 CODEOWNERS 文件。团队可以让 Claude Approvals 在决策时参考多种信号，包括 Code Review 的发现或团队自建的分类器。

![web-app/.claude/approvals.yml 示例：大部分代码需要两人，Claude 审查通过时一人即可；docs 目录在 Claude 审查通过时由 Claude 批准、无需人工席位（高亮）；services/billing 需要两名非作者，其中一名来自 payments 团队](../../assets/images/claude-code-shipping-guide/06-body-2125461289023754240.jpg)

Code Review 现已全面开放，另外两个 Agent 仍在 beta 阶段。/ship 是你在 Claude Code 中自行运行的命令，用于在自己的 PR 上试用 Claude Ship。它随最新版 Claude Code 提供，即使管理员尚未开启任何 Agent，你也能直接使用。

今天你就可以将前两步部分自动化。最后一步则是一个决策，由你在分支保护规则以及策略文件（如果团队采用了的话）中设定。以下是使用 Claude Ship 的三个 Agent 拆解这些步骤的具体方式：

![「哪个命令，什么时候用？」时间轴：推送之前用 /code-review，在别人看之前找出 bug；准备开 PR 时用 /ship，开 PR、审查并盯着它；PR 已经开了用 /steward，让它持续推进。后两者在你的会话里运行，需保持会话开着。下方黑底：团队的 PR 自动交给 Claude Ship，即团队开启的 Agent：Code Review（全面开放）、PR Steward（beta）、Claude Approvals（beta）](../../assets/images/claude-code-shipping-guide/07-body-2125458033220481024.jpg)

![表格「哪个命令，什么时候用？」：在别人看之前找 bug，运行 /code-review，在你的会话里；开 PR、审查并持续处理反馈，运行 /ship，在你的会话里；照看已经开好的 PR，运行 /steward，在你的会话里；在团队所有 PR 上自动做这些事，用 Claude Ship，默认在 Anthropic 云端，由团队配置](../../assets/images/claude-code-shipping-guide/08-body-2125458095421984768.jpg)

## 在你自己的 PR 上

**今天就从 /code-review 开始**

如果读完本文你只打算做一件事，那就是：在推送前审查你的分支。在这个阶段捕获的 bug，日后就不太可能化作评审意见或失败的检查，从而打断你的下一个任务。在 Claude Code 提示符下输入以下命令：

```text
/code-review
```

它会审查你分支上的提交和尚未提交的改动，排查正确性方面的 bug。有几种变体值得记住：

```text
/code-review high 1234       # review PR 1234 at high effort
/code-review --fix           # apply the findings to your working tree
/code-review --comment 1234  # post the findings on the PR
/code-review ultra           # run a deeper review in the cloud
```

（注释大意：以 high 力度审查 PR 1234；把发现的问题直接修到你的工作区；把发现的问题发布到 PR 上；在云端做一次更深入的审查。）

力度（effort）范围从 low 到 max：low 只返回审查最有把握的发现，力度越高，给出的范围越广（包括一些它不太确定的问题）。该命令会记住你上次使用的力度，因此如果风险等级发生变化，请记得重新指定。

几点注意事项：

- 使用 ultra 档位时要格外小心：它在云端运行，需要登录 claude.ai，且可能独立于你的套餐另行计费。试用前，请先阅读 [ultrareview 文档](https://code.claude.com/docs/en/ultrareview)。
- 后台审查期间由 --fix 做出的修改，/rewind 可能无法撤销。如果想留一条方便的退路，请先提交代码。
- 本地的 /code-review 会读取你的 CLAUDE.md 文件，但不读取 REVIEW.md。这一点在后文会很重要。

你要做的第一件事，就是多运行几次 /code-review，弄清楚它能捕获什么问题、又会在哪里出错。这些经验后续会派上用场。

**在下一个 PR 中运行 /ship**

准备就绪后，输入：

```text
/ship
```

如果你的分支尚未创建 PR，/ship 会执行以下操作：

1. 提交你待处理的改动。它的行为相当于运行了 git add -A，因此会遵守 .gitignore 规则。必要时它会创建分支，并利用你的会话来编写提交信息。提交前会通知你，按 Esc 即可中止。
2. 以你的身份推送代码并创建 PR。
3. 使用 /code-review 执行代码审查（除非该提交已被 Code Review 审查过）。如果审查报告了问题，它会替你修复那些它认为成立的问题。
4. 盯守该 PR，最长达七天。它会处理失败的检查、冲突和评审意见；一旦 PR 被合并或关闭，它就会退出。

第一步中，/ship 会像运行 git add -A 一样提交你待处理的改动，这有时会让人措手不及，因此在运行 /ship 之前，务必先执行 git status。

如果改动涉及文件名疑似密钥的文件，或是设定规则的文件（如 CLAUDE.md、REVIEW.md，以及 .claude/ 或 .github/ 目录下的任何内容），该命令都不会提交。你需要事先手动提交这些改动。

此外，如果你在公开仓库中工作，该命令不会替你提交任何改动。你必须先手动提交所有待处理的改动才能继续；如果 PR 已经存在，它也不会包含你尚未提交的改动。

**可选：指定力度、PR 或机器人**

```text
/ship high            # run at high effort
/ship 41              # work on pull request #41
/ship +my-lint-bot    # also read comments from my-lint-bot
/ship stop            # end the watch
```

（注释大意：以 high 力度运行；处理 #41 号 PR；同时读取 my-lint-bot 的评论；结束盯守。）

默认情况下，该命令会读取你本人、拥有写权限的成员以及 Claude GitHub App 的评论。你可以使用 +name 的形式额外指定机器人。如果该机器人发表了评论，其内容将被视为需要对照代码核实的断言。

![图 2：/ship 的一次完整运行，左边是终端，右边是 PR，共 6 步：提交（即将向新分支提交 3 个文件，按 Esc 中止）；开 PR（#41，以 mira 的身份）；审查并修复（发现零数量行会除以零，修复并推送）；红色检查被修好（更新快照后单元测试通过）；回复评论，并把一个设计问题交还给作者；等待人来批准（检查通过、评论已答复，还差 1 个批准）。底注：保持会话开着、电脑不休眠、分支保持检出，/ship stop 结束盯守](../../assets/images/claude-code-shipping-guide/09-body-2125458299013537792.jpg)

**让 Claude 盯守 PR**

Claude 会以你的身份、在你的机器上盯守 PR，并消耗你的额度。合上笔记本就会让它停止，因此请保持会话开启、机器不休眠。你还需要登录 GitHub CLI（先运行 gh auth login），并且它只盯守你自己创建的 PR。

除了 [auto 模式](https://code.claude.com/docs/en/permission-modes)外，在其他模式下，[盯守](https://code.claude.com/docs/en/ship-command#what-claude-does-during-a-watch)每遇到一个提示都会停下来等待你的回应。在 bypass-permissions 模式下，它不会执行盯守。请注意，在 Windows 系统上，/ship 会创建 PR 并进行审查，但不会启动盯守。

请确保盯守拥有独立的检出（checkout）。你需要让该分支始终保持检出状态。如果你打算直接投入下一个任务，请务必为其中一个任务使用单独的 worktree。

如果盯守未能启动，Claude 会解释原因，但仍会审查 PR。例如，如果你的仓库在 .claude/settings.json 中为 Bash 配置了 PreToolUse 或 PermissionRequest 钩子（hook），盯守就无法运行。

此外，在你离开期间，盯守仍会消耗模型轮次，因此会计入你的套餐用量或 API 账单。首次使用时，最好守在机器旁，以确保用量符合预期。

**仅在你信任的仓库中运行盯守**

必要时，盯守会将基础分支合并到你的分支中，然后运行测试等命令。换言之，任何有权限向基础分支合入改动的人，都能在盯守期间在你的机器上运行命令。**请仅在信任所有能向基础分支合入改动成员的仓库中，在本地运行盯守。**

Claude 被明确告知永远不要合并 PR，且 Claude Code 也会在无人值守的轮次中限制其可运行的 gh 和 git 命令，以防止直接合并或强制推送。盯守自身的提交也会排除那些设定规则的文件，如 .github/、CODEOWNERS、CLAUDE.md、.claude/、git hooks 等。

然而，这并不能防范所有攻击途径。例如，测试脚本同样以你的凭据运行；如果你在某个轮次中途输入了消息，该轮次的限制就会被解除。此外，如果开启了自动合并，盯守所做的某个修复，可能恰好促成了 GitHub 的自动合并。

此外，Claude 在盯守期间执行的提交和推送不受仓库中 git hooks 的约束，因此请务必将所有必要的检查添加到 CI 和分支规则中。

首次使用前，请在产品中运行 /ship terms 以查看盯守的完整条款。

**对于已有的 PR，使用 /steward**

许多 PR 不需要重新审查，但需要有人跟进直到合并。如果你手头有这样的 PR，请检出该分支并运行：

```text
/steward 41
```

它只会运行 /ship 中的盯守组件：盯守你创建的 PR，处理失败的检查、冲突和评论等问题，而不会先进行审查。

如果你未指定 PR 编号，它将盯守当前分支对应的 PR。它同样支持 +name 形式的机器人，且前述注意事项依然适用。

不过，如果某个 PR 已被打上 Steward 标签，它就不会运行本地盯守。如果无法运行盯守，/steward 将不会执行任何操作。

若想停止盯守，使用 /steward stop 或 /ship stop 均可。由于一个会话同一时间只能运行一个盯守，启动新的盯守将终止前一个。

请勿将 /steward 与 PR Steward 混淆。PR Steward 是一项团队服务，由管理员开启后以 claude[bot] 身份运行；而 /steward 命令则是以你的身份、在你的会话中运行。

检查标红的 PR 是个不错的起点，陷入冲突循环的 PR 也是理想的候选。反之，正处于设计争论中的 PR 就不太合适，因为这类争论需要你亲自拍板。

**重大决策，Claude 会上报给你**

在盯守过程中，Claude 的原则是：小改动自己动手，大问题向上汇报。例如：

- 要求重新设计某项功能，比如新的 API 或更大的范围
- 它无法解决的安全问题

针对同一个问题，它最多推送 3 次，随后便会报告已尝试的解决方案。

这大致呼应了我们在[关于验证的博客文章](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)中的观点：如果同一个检查反复运行，三轮之后依然失败，那很可能是方法本身出了问题。

此时，它会将问题上报给代码作者。

![三个命令各自覆盖的范围：/code-review（推送前）负责发现问题；/ship（准备开 PR）发现问题并逐一处理；/steward（PR 已开）负责处理问题；「做决定」这一栏始终留给你、你的分支规则和你的策略](../../assets/images/claude-code-shipping-guide/10-body-2125458447131144192.jpg)

## 在你的仓库中

处理过几个 PR 后，你会开始注意到一些规律。例如：

- 同一位评审者反复提出相同的意见
- 某个环境搭建步骤，Claude 每次都得自己摸索
- 某个时好时坏的检查（flaky check）

你可以将这些规律记录下来留给团队。具体写在哪个文件中，取决于哪个工具需要读取它：

![表格「这些该写在哪里？」：代码应遵循的约定写进 CLAUDE.md，由 Claude Code、本地 /code-review、Code Review 和 PR Steward 读取；关于 PR 如何评审的规则写进 REVIEW.md，由 Code Review 和 PR Steward 读取，本地 /code-review 不读；如何启动和操作应用写进 .claude/skills/verify/SKILL.md，Claude Code 验证改动时读取；这里的 PR 该如何照看写进 .claude/skills/steward/SKILL.md，由 /ship、/steward 和 PR Steward 读取](../../assets/images/claude-code-shipping-guide/11-body-2125458611036147712.jpg)

![图 3「这些该写在哪里？」：四个例子，各列出文件、读取者和示例规则。评审者反复要求租户隔离，写进 CLAUDE.md；生成文件上的 Nit 太多，写进 REVIEW.md；我总在解释怎么启动应用，写进 verify skill（用 npm run dev:stack 启动整套服务）；锁文件冲突被手工编辑，写进 steward skill（用 npm install 重新生成锁文件，不要手改）。注：本地 /code-review 不读 REVIEW.md](../../assets/images/claude-code-shipping-guide/12-body-2125458683958317056.jpg)

**将反复出现的评论转化为审查规则**

假设同事两次提醒你，新查询中必须包含租户检查。如果你使用本地审查，可以将这条规则写进 CLAUDE.md，因为 /ship 依赖 /code-review 进行审查。如果你的仓库启用了 Code Review，那么纯审查规则可以放入根目录的 REVIEW.md 中：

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

（大意：审查说明。这里的 Important 指什么：错误的结果、泄露的数据，或任何会阻碍回滚的问题；风格和命名最多算 Nit。必查项：数据库查询限定在调用者的租户范围内；新的 API 路由要有集成测试。保持安静：Nit 最多报五条；跳过生成文件和锁文件；对行为的断言要给出文件和行号。）

Code Review 不会读取正在被审查的 PR 中的 REVIEW.md 文件。此外，只有当默认分支受保护时，它才会遵守某些指令，例如排除路径或限制 Nit 的数量。

并非每条评论都值得升格为规则。我们团队有一条原则：某种模式至少要在 2 个 PR 中重复出现，才考虑将其固化为规则；随后由专人批准添加该规则的 PR。这是一个值得借鉴的门槛。同时，你也应按需删除过时的规则。

**将反复出现的环境搭建转化为 verify skill**

如果你发现自己总在教 Claude 如何启动应用并导航至特定页面，不妨直接将其记录下来。创建 .claude/skills/verify/SKILL.md 文件，它可以放在根目录，也可以放在对应代码的目录中。

<!-- prettier-ignore -->
```markdown
---
name: verify
description: Run the web app and exercise a change end to end. Use before committing.
---
```

（大意：名称 verify；描述：运行 Web 应用，端到端地走一遍改动，提交之前使用。）

1. 使用 npm run dev:stack 启动整套服务。
2. 等待 3000 端口的 /healthz 返回 200。
3. 使用预置的测试账号登录。
4. 在浏览器中走一遍修改后的流程，并截图。
5. 报告你执行的步骤及观察到的结果。若无这些信息，请勿报告成功。

请务必将命令替换为你自己的。

让 Claude 运行几次，修复任何不稳定的行为。人们往往会无视他们不信任的验证结果。

**将反复出现的 PR 维护转化为 steward 规则**

这一点很容易被忽略。本地盯守会从你的工作目录读取 .claude/skills/steward/SKILL.md 文件，而运行在 Anthropic 云端的 PR Steward 则会从默认分支读取该文件。示例如下：

<!-- prettier-ignore -->
```markdown
---
name: steward
description: House rules for looking after PRs in this repository
user-invocable: false
disable-model-invocation: true
---
```

（大意：名称 steward；描述：本仓库照看 PR 的内部规矩；不允许用户调用；禁止模型自行调用。）

- 使用 npm install 重新生成锁文件；切勿手动编辑。
- `e2e-nightly` 时好时坏。在排查原因前，先重新运行一次。
- 在推送修复前，先运行 npm test 和 npm run lint。
- 将关于 API 设计的评论留给作者处理。

在上述示例中，顶部的两项设置使其既不会出现在 / 菜单中，也不会被 Claude 自行挑选为 skill。

steward 文件无法改变盯守的限制。然而，任何有权限合并代码到该仓库的人都能编辑此文件，因此，在审查对它的修改时，应像审查 CI 修改一样谨慎。

如果你的团队日后开启了 PR Steward，这些指南一旦合入默认分支，便会在 Anthropic 的云端生效。

## 在团队的所有 PR 上

**标准化 PR 之后的流程**

在自己的几个 PR 上运行过 /ship 后，你就能大致了解 Claude Ship 在团队所有 PR 中能发挥怎样的作用。本文的剩余部分，旨在为你与管理员沟通时提供参考：你应该向他们申请什么，以及如何安全地推广这项功能。

要[开始使用](https://code.claude.com/docs/en/claude-ship#who-can-use-claude-ship)，你需要向管理员申请：一个仓库、几名志愿者，以及一段有限的时间，以便在你们自己的 PR 上试用 Claude Ship。

1. **提前就预算限制达成一致。**
2. **保护仓库的默认分支。** 仓库管理员可以设置此要求，确保任何更新都必须通过 PR，且最新一次推送需获得批准；同时确保 Claude GitHub App 不在绕过名单（bypass list）中。
3. **为该仓库启用 Code Review。** Owner（即你所在 Claude 组织中的管理员角色）可以启用 Code Review。
4. **以手动模式启用 PR Steward。** 同一位 Owner 可以启用 PR Steward：当拥有写权限的用户评论 @claude steward 时，它便会介入；作者也可以选择让它自动介入。评论 @claude stop 即可停止 Steward。
5. **创建一份观察模式（observe mode）的批准策略。** 该文件与其他文件无异，你可以在自己的 PR 中创建它；但由于合并此文件会为仓库启用 Approvals，请务必先与 Owner 沟通确认。

PR Steward 的设计初衷是不批准也不合并 PR，因此请务必使用分支保护规则，确保在合并前获得所需的批准。

PR Steward 会读取评审者的评论，并据此执行相应操作。与任何解析文本的 Agent 一样，它可能被别人的话误导。请确保仅在协作者均值得信赖的仓库中使用它；对于 PR Steward 基于不可信用户的评论所做的改动，务必仔细检查。

**配置你的首份批准策略**

Claude Approvals 会从默认分支上的 .claude/approvals.yml 文件中读取批准策略。一份简单的入门策略如下：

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

（大意：观察模式。规则一：任何改动都需要两个人；适用于所有路径；Claude 只评论，需要 2 个席位；Code Review 作为参考。规则二：修改审查规则需要两个人；适用于 .claude、REVIEW.md、CLAUDE.md、CODEOWNERS 和 .github；规则延伸到子目录；Claude 只评论，需要 2 个席位。）

seats 是必须批准的人数，作者本人可以占据其中一个席位。

这里有一个陷阱：盯守合并了基础分支后，最新的提交将是一个合并提交，而该提交的作者席位是空缺的。因此，PR 作者应当评论 @claude approve。

当某条规则的 verdict 为 claude: comments 时，Claude 不会予以批准。如果匹配到多条规则，最严格的一条将胜出。在观察模式下，检查会输出结果，但不会执行批准。

请务必保留 advisory 这一行。策略文件合入默认分支后，Code Review 只会在匹配到点名它的规则的 PR 上自动启动；因此，若缺少这一行，自动审查就会停止。参考性（advisory）审查不影响最终裁决，且会按你现有的设置运行。点名 Code Review 的策略可能会触发计费审查，即使在关闭了 Code Review 的地方也是如此。

若想了解在 Claude 审查通过后，哪些路径可以降低要求，你可以将 advisory 这一行替换为 override，并相应更新该规则的 purpose（例如：「当 Claude 审查通过时，一个人就够了，并由 Claude 批准」）。

<!-- prettier-ignore -->
```yaml
 override:
      - { if: "claude/code_review = pass", verdict: { claude: approves, seats: 1 } }

```

（大意：覆盖条件：如果 Claude 的代码审查通过，裁决改为 Claude 批准，只需 1 个席位。）

由于 override 同样点名了 Code Review，这些 PR 依然会触发自动审查。当审查通过时，override 会接管该规则的裁决，将其替换为一个席位加上 Claude 的批准。作者本人即可填补这一个席位，因此检查现在可以报告「Claude 本会批准」。但是，PR 中的文本可能会左右 Claude 的审查；一旦发生这种情况，该 override 实际上就降低了该 PR 所需的门槛。

如果某些路径必须始终由人工把关，请将它们放入一条没有 override 的规则中（详见下一节第 1 步）。在合并之前，请务必告知预算负责人，因为**这样配置的策略会触发计费的 Code Review，即使在观察模式下也是如此**：无论你的 Code Review 设置如何，每次推送都会触发。

你还可以针对「这个 PR 是否与迁移有关？」这类问题构建自己的分类器。[自定义分类器](https://code.claude.com/docs/en/approvals-classifiers#add-a-custom-classifier)存放在默认分支的 .claude/classifiers/<name>/def.yml 中，每次运行都会计费，即使在观察模式下也不例外。在起步阶段，建议先专注于路径和 Code Review 的结果。

**监控并过渡到强制执行**

我们团队内部的提交门禁（commit gate）采用的正是与观察模式相同的流程。在观察模式下，它会记录下本应做出的决策，以便我们在将其设为强制要求前分析误判情况。你可以在 Claude Approvals 检查及其附带的评论中看到这些决策。

请记住，只有真正去监控，观察模式才能发挥价值。上线一两周后，不妨回顾一下已合并的 PR，对比这些决策与评审者的实际行为。

前两行在你添加 override 之后才适用。

![表格「观察到的裁决该怎么处理」：策略说会批准、评审者无补充地批准了，保留规则；策略说会批准、评审者要求修改，加一条需要人的路径规则，或者如果本该由审查发现，就修 REVIEW.md；策略说需要两人、评审者每次扫一眼就批准，看过足够多例子后考虑收窄规则；策略说需要两人、评审者确实有疑问，保留规则](../../assets/images/claude-code-shipping-guide/13-body-2125459223580749824.jpg)

![图 4「读懂一次观察到的裁决」：三个示例 PR。A：#52 修复安装文档里的坏链接，Code Review 通过，观察模式下会被 Claude 批准，由第一条规则的 override 决定，评审者无补充，保留规则。B：#58 修改计费里的按比例计费，同样会被 Claude 批准，但评审者要求修改，应为 src/billing/** 加一条需要非作者的路径规则。C：#63 收紧 REVIEW.md 里的 Nit 上限，需要两人，由第二条规则决定（两条规则都匹配，最严格的胜出），评审者确实有疑问，保留规则。下方附带 override 的 .claude/approvals.yml](../../assets/images/claude-code-shipping-guide/14-body-2125459348197666816.jpg)

拿几个 PR 示例过一遍。换作是你，会如何决策？是哪条规则做出了该决策？你会做哪些调整？最需要关注的是第二行，在放宽任何规则前，请先修复这些问题。

在强制执行前，有一点需要明确：Claude 的批准在 GitHub 上等同于真实的批准。如果某个规则集仅要求一个批准，那么单凭 Claude 的批准就可能足够。因此，请务必将你的策略与分支规则结合起来审视。

如果你使用了自动合并，且存在仅靠作者本人即可满足的策略（如上述 override），就可能出现没有任何人动手、PR 却被合并的情况。请针对每条路径明确评估这是否可接受，并将其记录下来。

随后，按以下顺序将其锁定：

1. 对于始终需要「第二双眼睛」把关的路径，使用一条不带 if 或 override 的规则。任何分类器结果都无法推翻它；而 nested: inherit 会将其继承到拥有独立策略的子目录中。

<!-- prettier-ignore -->
```yaml
- purpose: "Auth, billing and CI take a person who isn't an author."
    paths: ["src/auth/**", "src/billing/**", ".github/**"]
    nested: inherit
    verdict:
      claude: comments
      seats: [{ count: 1, from: [humans, "!pr/authors"] }]

```

（大意：认证、计费和 CI 的改动需要一个非作者的人；规则延伸到子目录；Claude 只评论；需要 1 个来自人类、且不是 PR 作者的席位。）

2. 移除 mode: observe 并合并。现在，只要规则允许，Claude 就会执行批准。
3. 大约五分钟后，在开启的 PR 上评论 @claude approvals rerun，以清理过期的结果。重跑可能会再次产生分类器费用。
4. 请仓库管理员将 Claude Approvals 检查设为必选项，并选择 Claude 应用作为其来源。在此之前，无论该检查结果如何，你的 PR 都可能被合并。

Claude Ship 和本地命令均依赖 AI，它们可能会漏掉 bug、安全隐患及其他问题，因此请务必保留现有的所有测试、扫描工具和评审者。

## 本周可以尝试的事项

我想明确一点：在 Claude Code 团队，谁调用了 Agent，谁就要为改动负责，就如同这些代码是他们亲手敲出来的一样。

你的团队依然要为 PR 的范围、设计、证据以及何时可以合并的规则负责。牢记这些原则后，你可以从以下几步开始：

1. **今天：** 在你当前的分支上运行 /code-review。记录下它出错过或遗漏的地方。
2. **下一个 PR：** 在一个你信任所有拥有合并权限成员的仓库中，尝试运行 /ship，并守在旁边观察。在另一个终端和另一份 git 检出中，对已有的 PR 尝试运行 /steward。
3. **周五前：** 将你重复次数最多的那条规则写进 CLAUDE.md、REVIEW.md 或某个 skill 中，并创建一个小 PR。请亲自执行提交，因为 /ship 不会提交规则文件。将这个 PR 以及观察模式的示例策略分享给你的团队。

如果你付诸实践了，我很想知道哪个规则文件的影响最大，以及你最终选择继续亲手处理哪些任务。

![Pangram 的检测结果「Mostly Human-Written」（以人工写作为主）：AI 16%，AI 辅助 0%，人工 84%；分析认为这段文字在写作时用了一些 AI 辅助](../../assets/images/claude-code-shipping-guide/15-body-2125469029204885504.png)
