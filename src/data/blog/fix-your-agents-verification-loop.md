---
title: 是时候修复智能体的验证闭环了
pubDatetime: 2026-12-30T04:33:37+08:00
author: Ben Holmes（@BHolmesDev）
sourceType: translation
translationOf: https://x.com/BHolmesDev/status/2138010573598032078
tags:
  - 工程实践
  - 译文
description: 翻译转载 Ben Holmes（@BHolmesDev）原文：作者认为，验证是造成代码评审瓶颈的最大因素，要让人放心合并智能体的产出，就得让测试变得精简、快速、稳健。文章依次介绍了如何删掉与实现紧耦合的脆弱测试，如何借助缓存、并行化以及 Rust 编写的 linter 加快静态检查，以及如何通过 QA 智能体、属性测试、TLA+ 模型检查和可数学验证的编程语言补足剩余的覆盖缺口。
ogImage: ../../assets/images/fix-your-agents-verification-loop/01-cover.png
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[It's time to fix your agent's verification loop](https://x.com/BHolmesDev/status/2138010573598032078)，作者 Ben Holmes（[@BHolmesDev](https://x.com/BHolmesDev)），发布于 2026 年 12 月 30 日 04:33（北京时间）。

---

![封面图：黑色背景上是一座由深灰色方块构成的迷宫，一条带箭头的白色虚线从左侧进入，在迷宫中蜿蜒穿行后从右侧离开；左上方写着绿色的「agent」（智能体），右上方写着绿色的「verification」（验证）。](../../assets/images/fix-your-agents-verification-loop/01-cover.png)

验证是造成代码评审瓶颈的最大单一因素。

这是我们团队几个月前得出的结论。我们确实有效地实现了编码自动化，但在另一端评审产出时……仅凭智能体提供的信息，我们就是不敢放心点下「合并」。

主要原因是我们对测试套件缺乏信任。测试是否覆盖了正确的地方？智能体在把成果交给我之前，自己试过吗？除了单元测试、集成测试和端到端测试，还有没有更好的方法来测试智能体的产出？

如果你也一直在思考这个问题，那么现在正是改进智能体验证闭环的时候。本文将介绍三个你今天就可以着手改进的方面，让你的测试变得精简、快速、稳健：

- <strong>精简：</strong>围绕值得验证的行为来设计测试，把测试套件精简到只剩必要部分，去掉不必要的噪音。
- <strong>快速：</strong>优化 linter 和测试运行器的性能，让智能体在每轮对话中都能低成本地验证自己的工作。
- <strong>稳健：</strong>通过测试约束应用行为的规则来补齐剩余的覆盖缺口，手段包括 QA 智能体、属性检查和形式化验证方法。

## 要点速览

![要点速览图，分为三部分。第 1 部分「Make it lean」（让它精简）：「Remove brittle tests」（移除脆弱的测试）下列出打叉的三项「Tightly coupled to implementation」（与实现紧耦合）、「Testing the wrong thing」（测试了错误的东西）、「Purely tautological」（纯粹同义反复）；「Test critical flows」（测试关键流程）下列出打勾的两项「Model the environment closely」（贴近真实环境建模）、「Use real E2E libraries, not brittle mocks」（使用真正的端到端测试库，而不是脆弱的 mock）。第 2 部分「Make it fast」（让它变快）：「Upgrade legacy libraries」（升级老旧库）列出 Jest 换成 Vitest、ESLint 换成 Oxlint、TypeScript v5 换成 v7；「Speed up the toolchain」（加快工具链）列出「Parallelize and shard test runners」（并行化并分片测试运行器）、「Use caching」（使用缓存）、「Rewrite lint checks for faster libraries」（把 lint 检查改用更快的库）。第 3 部分「Make it robust」（让它稳健）：「QA agent」（QA 智能体）说明合并前在 mock 环境中用计算机操作工具验证全栈体验，合并后在接近生产的预发布环境中用测试凭据运行智能体，发现问题就提交回滚 PR；「Property tests」（属性测试）列出 fast-check、Go fuzzing，说明定义在所有情况下都必须成立的规则，并让属性检查器生成用例来找出违反规则的情况；「Model checkers」（模型检查器）列出 TLA+、TLA-ts，说明把应用建模为状态机，定义状态机必须遵守的规则，并让模型检查器遍历每一种事件序列来找出违反规则的情况。](../../assets/images/fix-your-agents-verification-loop/02-tldr.jpg)

要在代码评审环节信任智能体，你需要全面加强验证：单元测试、集成测试、端到端测试、QA 测试和形式化验证方法。我们会在本文中深入讲解每个部分，不过这里先给出一份便于分享给团队的清单：

- <strong>清除测试套件花园里的「杂草」。</strong>智能体会模仿它所看到的测试实践，所以要确保代码库里的测试值得效仿。用 Matt Pocock 的 [/tdd skill](https://www.aihero.dev/skills-tdd) 找出不良模式，把测试精简到只剩必要部分。对我们来说，这意味着删掉与实现紧耦合的测试，并用 Playwright 这类优秀的端到端测试工具覆盖定价、注册等关键转化流程。
- <strong>加快 linter 和测试运行器。</strong>智能体在每轮对话中都会运行测试，所以要确保测试跑得足够快，不打断你的工作节奏。尤其对 Web 应用而言，可以先把 Jest 这类老旧库迁移到 Vitest 等现代工具。在 lint 方面，如果 linter 支持缓存就启用缓存（参见 [`eslint --cache`](https://eslint.org/docs/latest/use/command-line-interface#caching)）；对于 Web 开发，还可以把规则交给 [Oxlint](https://oxc.rs/docs/guide/usage/linter) 或 [Biome](https://biomejs.dev/) 这类更快的工具来处理。最后，让智能体以缩短 CI 时间为目标不断迭代优化，找出合适的并行度来提速。
- <strong>搭建 QA 智能体。</strong>如果智能体能对自己的工作做 QA，它提交的 PR 就更容易让人信任。搭建一个能访问预发布环境的计算机操作智能体，让它逐一点击测试常见的用户流程，验证新功能，并在问题流入生产环境之前将其回滚。[Warp Factories](https://www.warp.dev/factories) 在[计算机操作](https://docs.warp.dev/factories/use-cases/computer-use-verification/)和[云端沙箱](https://docs.warp.dev/factories/environments/configuring-environments/)方面都能提供帮助。
- <strong>使用稳健的验证工具。</strong>标准测试的能力上限，取决于你能想到的边界情况。如今已经有工具能在你发布之前考虑成千上万种场景。像 [fast-check](https://fast-check.dev/) 和 [Go 模糊测试](https://go.dev/doc/security/fuzz/)这样的属性测试方法是很好的起点；而对于关键任务型后端，则值得探索像 [TLA+](https://learntla.com/) 这样的模型检查器，用来发现竞态条件。
- <strong>了解编程语言的前沿动态。</strong>已经出现了一些能构建更快、且经过数学验证的代码的新编程语言，比如 [Bend](https://bend-lang.com/) 和 [Rattle](https://github.com/anthropics/rattle)。我认为现在迁移到这些语言还为时过早，但在未来一年里，我猜想全面的语言迁移会排在大多数团队「待调研」清单的前列。

## 让它精简：把测试套件精简到必要部分

![「Make it lean」（让它精简）部分的示意图：「Remove brittle tests」（移除脆弱的测试）下列出打叉的三项「Tightly coupled to implementation」（与实现紧耦合）、「Testing the wrong thing」（测试了错误的东西）、「Purely tautological」（纯粹同义反复）；「Test critical flows」（测试关键流程）下列出打勾的两项「Model the environment closely」（贴近真实环境建模）、「Use real E2E libraries, not brittle mocks」（使用真正的端到端测试库，而不是脆弱的 mock）。](../../assets/images/fix-your-agents-verification-loop/03-make-it-lean.jpg)

智能体喜欢写测试。更准确地说，它们喜欢照搬代码库里已有的任何测试模式。

最好的情况下，智能体会模仿最佳实践，确保每个 PR 都经过充分测试。最坏的情况下，就会看到一大堆杂乱的单元测试和不准确的 mock 环境四处蔓延，拖慢智能体的速度，却并没有*真正*验证代码是否按预期工作。

我们团队当时确实深受这种蔓延之苦。在我们的营销网站上，过去几个月里，非开发人员一直在用智能体提交改动；一次审计发现了数百个几乎毫无价值的测试文件，它们却让每轮对话都多出 2 到 3 分钟的检查时间。

这导致我们的设计师不再用智能体尝试新想法，因为迭代循环实在太慢了。

于是，我们着手把测试循环精简到必要部分。以下是我们需要修复的最常见的失败模式，你在自己的全栈 Web 应用里可能也会遇到：

- <strong>与实现紧耦合的测试：</strong>这是最大的一类，它们会深入应用函数的内部，而不是验证外部行为。在我们的营销网站上，这些测试通常断言页面渲染出的 HTML 和 CSS 与其 React 组件理应渲染的完全一致，就像用 CSS 正则表达式和 HTML 渲染器拼凑起来的[快照测试](https://jestjs.io/docs/snapshot-testing)。这些测试自然非常脆弱，每当我们调整各个页面的内容时，都得重写它们。我们决定把它们全部删掉。
- <strong>不能反映生产行为的 mock：</strong>如果没有明确指引，或者没有预先安装合适的库，模型可能会变得……很有「创意」。例如，我们的营销团队希望对「入门」邮件引导流程这类关键流程做端到端测试。当时项目还没有搭建端到端测试，智能体没有选用 [Playwright](https://playwright.dev/)（一个流行的 Web 应用端到端测试库），而是决定用手头已有的库自己造一套集成测试。结果就是一场别扭的 _mock 大杂烩_：用 ChiliPiper 等第三方库的全局桩来假装渲染了网页，却并未真正渲染，而这些桩根本无法反映真实情况。改用 Playwright 重写后，我们得到了一组准确得多、也更简短的断言。
- <strong>测试了我们并未商定要测试的部分：</strong>这类测试本身*可能*有价值，但它们覆盖的领域价值不高，不足以抵消运行时间的开销。我们的品牌演练场就是一个例子：它只是个内部工具，不需要和生产页面一样严格的测试。

删减这些测试后，我们营销网站的测试套件从 340 个测试减少到 122 个，CI 时间从 102 秒降到仅 17.5 秒（速度提升了近 6 倍）。102 秒乍听起来也许不算长，但想想智能体在一次对话中为了验证自己的工作会*多么频繁地*重新运行测试套件。对我们的设计团队来说，这决定了他们到底会不会使用智能体。

我们用 Matt Pocock 的 [/tdd skill](https://www.aihero.dev/skills-tdd) 找出了这几类问题，并且已经把它加为智能体今后可以参考的 skill。不过，除了这个 skill 之外，我们预计收益还会来自代码库*本身*：由它直接示范我们希望智能体效仿的实践。

如果你也发现智能体在写没必要的测试，看看它们是不是在照搬连你自己都不会效仿的模式，趁这些模式还没扩散开，赶紧删掉。[Lauren Tan](https://x.com/poteto) 把这称为[「园艺」和「除草」](https://x.com/poteto/status/2090546476464451907)，我很喜欢这个比喻。

## 让它变快：加快静态检查

![「Make it fast」（让它变快）部分的示意图：「Upgrade legacy libraries」（升级老旧库）列出 Jest 换成 Vitest、ESLint 换成 Oxlint、TypeScript v5 换成 v7；「Speed up the toolchain」（加快工具链）列出「Parallelize and shard test runners」（并行化并分片测试运行器）、「Use caching」（使用缓存）、「Rewrite lint checks for faster libraries」（把 lint 检查改用更快的库）。](../../assets/images/fix-your-agents-verification-loop/04-make-it-fast.jpg)

把测试套件精简到只剩必要部分后，接下来就要提速，进一步缩短这个协作循环。

说到底，就是要调优运行测试的工具；而在 Web 开发领域，垂手可得的优化多得出人意料。仅看 JS 库，根据今年的 [State of JS 调查](https://2026.stateofjs.com/en-US/other-tools)，仍有 82% 的开发者依赖 ESLint；[78% 的开发者](https://2026.stateofjs.com/en-US/libraries/testing/)仍在使用 Jest，而不是 [Vitest](https://vitest.dev/) 这类更高效的运行器。

在我们的营销网站上，老旧的 TypeScript、ESLint 和 Prettier 配置加起来，每次运行 `pnpm lint` 要花 40 到 50 秒；而在支撑 [Warp Factories](https://www.warp.dev/factories) 的全栈应用上，最多要 100 秒。智能体喜欢在每一轮都运行这些检查，所以能省下多少秒都值得。以下是我们为自己的 Web 应用采用的一份清单：

<strong>首先，开启 ESLint 缓存。</strong>如果还没启用，这是你能做的最简单的改进。在我们的各个仓库中开启[缓存](https://eslint.org/docs/latest/use/command-line-interface#caching)后，重复运行的时间从 1 分钟以上降到了 2 秒以内。

<strong>其次，在 CI 中对测试运行器进行分片和并行化。</strong>如果你使用 GitHub Actions 这类云端运行器，就需要在 CPU 和内存成本之间做好平衡，才能真正见效；相比 iOS 应用上的原生端到端测试，TypeScript 的单元测试更容易并行化。可以试着让智能体找出合适的平衡点，把目标定为用适当的并行度尽量缩短 CI 时间。然后，让它给出一份对比报告，再选定一个基准。

<strong>最后，把标准检查交给 Oxlint 或 Biome 这类基于 Rust 的 linter。</strong>ESLint 运行在 JavaScript 上，这是它大部分耗时的根源。现代基于 Rust 的 linter 检查速度要快上几个数量级。[Oxlint](https://oxc.rs/docs/guide/usage/linter.html)（现已发布 1.0 以上版本）是最接近 ESLint 直接替代品的选择，如果你已经在用 [Vite](https://vite.dev/) 打包应用，尤其如此。[Biome](https://biomejs.dev/) 也是一个值得关注的选项，它把 lint 和格式化集成在同一个工具里。

不过，这两者目前都还不能 100% 覆盖 ESLint 的插件生态，尤其是 React Compiler 规则、Tailwind CSS 或内部自定义插件。此外，要用 Oxlint 的类型感知规则，还需要使用较新版本的 TypeScript。在我们的代码库中，最终采用的是混合方案：大部分 lint 规则交给 Oxlint，其余的仍由 ESLint 处理。

这些改动让我们最大的代码库在冷缓存下的 lint 时间从 1 分 14 秒降到 50 秒，减少了 33%。[React 编译器最近移植到了 Rust](https://github.com/react/react/pull/36173)，看起来有望进一步缩短这个时间；这段 lint 时间里，仅 ESLint 的 React Compiler 检查就占了 30 秒。另外，启用 ESLint 缓存后，缓存命中的运行只需 2 秒，大大缩短了智能体后续响应的时间。

把精简后的测试套件和带缓存的 linter 结合起来，一次原本需要 15 到 20 分钟的智能体迭代，可以缩短到短短几分钟。

## 让它稳健：QA 智能体、属性测试与形式化验证

![「Make it robust」（让它稳健）部分的示意图：「QA agent」（QA 智能体）说明合并前在 mock 环境中用计算机操作工具验证全栈体验，合并后在接近生产的预发布环境中用测试凭据运行智能体，发现问题就提交回滚 PR；「Property tests」（属性测试）列出 fast-check、Go fuzzing，说明定义在所有情况下都必须成立的规则，并让属性检查器生成用例来找出违反规则的情况；「Model checkers」（模型检查器）列出 TLA+、TLA-ts，说明把应用建模为状态机，定义状态机必须遵守的规则，并让模型检查器遍历每一种事件序列来找出违反规则的情况。](../../assets/images/fix-your-agents-verification-loop/05-make-it-robust.jpg)

好了，测试套件已经提速，各项覆盖也保证了质量。现在，我们回到「信任」这个话题。

如果你止步于静态检查，智能体提交的大多数 PR 里都会有这样一句话：

> <strong>测试：</strong>运行了 141 个测试，100% 通过。

这足以让你放心点下「合并」吗？对大多数改动来说，恐怕不够。我们当时有这样一些问题：

- 这些测试穷尽了所有可能的场景吗？
- 前端改动的设计符合我们的预期吗？
- 如果出了问题，会有人发现吗？

要解决这些问题，你需要跳出「单元测试 -> 集成测试 -> 端到端测试」这种旧的测试金字塔。我们会在这里介绍几个思路：

- <strong>自动化 QA：</strong>让智能体在合并前后探索应用，发现端到端流程中的 bug
- <strong>属性测试：</strong>从测试边界情况，转向定义指导应用行为的「规则」
- <strong>形式化验证：</strong>让错误的结果在数学上不可能出现（没错，真的可以）

## 用计算机操作型 QA 智能体浏览应用

加强覆盖的第一步，是让智能体有办法验证自己的工作。这意味着在本地或云端使用沙箱，并在沙箱中搭建一个可预测的环境，配备让智能体能像工程师一样浏览应用的工具。

对于全栈 Web 应用，这意味着：

- 搭建一个你不介意让智能体随意操作的预发布数据库。
- 授予智能体身份验证权限，让它能在构建好的应用里点击操作，并把智能体的测试账号隔离开来，以管控它们能访问的内容。
- 提供浏览器和计算机操作工具，让它在网站上自由浏览、截图，最好还能录下端到端的用户流程供人工评审。大多数现代智能体运行框架都内置了这些能力，包括 [Warp Factories](https://www.warp.dev/factories)。

最棘手的部分，是给智能体提供一个生产级别的环境，让它能像 QA 测试人员那样测试应用。我们需要考虑身份验证网关，mock 对 Slack 或 Linear 等外部服务的调用，甚至通过 Stripe 给智能体发放测试额度，让它能对我们的智能体功能发送请求。

理想情况下，智能体会在合并前于这个生产级别的环境中运行它提出的改动，并发布实时录屏来验证自己的工作。对我们来说，为每个 PR 分支都搭建一个预发布部署的预览环境成本高得难以承受，所以我们采用了混合方案：

- <strong>合并前，</strong>让智能体搭建一个 mock 环境（类似于我们本地开发时使用的环境）来验证自己的工作，并把截图和录屏发布到每个 PR 中。这意味着身份验证和智能体功能全部是 mock 的。尽管如此，它仍能验证前端符合我们的设计预期，业务逻辑也能完整正常运行。
- <strong>合并后，</strong>针对*我们*线上的预发布部署运行一个智能体，端到端地验证改动。对我们来说，这一步会引入登录，并通过 Stripe 测试账号使用应用的智能体功能。如果发现任何严重问题，该智能体就能赶在预发布改动流入生产环境之前，提交一个干净的回滚 PR。

对于营销网站这类较简单的部分，你可以把所有这些验证都放到合并前完成。目标是确保智能体 a) 有办法尽可能贴近用户的实际操作来做 QA，b) 有工具能在问题进入生产环境之前将其回滚。

我们在自己团队的配置中，用 [Factory Blueprint](https://demo.warp.dev/factory/acme-engineering/blueprint) 对这个流程进行了建模。它是一份[开源规范](https://github.com/warpdotdev/open-factory-spec)，用来定义智能体应遵循的步骤，以及任务应如何在各个云端沙箱之间分配。当一个 PR 被合并时，我们会触发一个能访问预发布环境的「合并后线上 QA」智能体，并允许它在发现问题后提交回滚 PR：

![Factory Blueprints 演示界面截图。左侧是工作流图：顶部是标有「End」（结束）的节点，由「foreman」编排；下方是「merge-gate」（合并门禁）节点，显示 4 次运行；再往下是被蓝色边框选中的「post-merge-live-qa」（合并后线上 QA）节点，显示 0 次运行，由「foreman」编排；接着是「prod-feature-flag-wakeup」节点，显示 0 次运行，由「foreman」编排；底部是另一个「End」节点，显示 1 次运行。右侧是「post-merge-live-qa」的详情面板，描述为「Wait for staging rollout, verify the merged warp-server changes in isolation, report outcomes, and route confirmed eligible failures to auto-revert.」（等待预发布环境发布，隔离验证已合并的 warp-server 改动，报告结果，并把确认符合条件的失败转交给自动回滚。）面板中显示 Worker 为「foreman」，Prompt 开头为「The original foreman drives this stage. Read `post-...」（由最初的 foreman 驱动这一阶段。阅读 `post-...），Transitions 共 3 条，分别指向 engineering、prod-feature-flag-wakeup 和 End。](../../assets/images/fix-your-agents-verification-loop/06-factory-blueprint.jpg)

[这里有一个可交互的 Factory Blueprints 演示](https://demo.warp.dev/factory/acme-engineering/blueprint)，如果你想进一步了解的话。

## 用属性测试弥合 90% 到 99% 的测试缺口

到目前为止，我们探讨的所有方法，都是通过一个个离散的流程来验证应用是否按预期工作：

- 写一个单元测试，断言 X 情况总是通过
- 写一个端到端测试，断言 X 用户流程总是正常
- 对 X 用户流程做 QA，并尝试几条不同的路径，看看是否会出现 bug

随着逐一验证这些情况，我们会慢慢找出应用可能陷入的「坏状态」，并防止它们发生。

![「Bad states to verify」（待验证的坏状态）示意图：一个 4×5 的方格，每个格子代表一种状态，按发现它的方式着色。图例显示：S「Static tests」（静态测试）7 个，Q「QA」3 个，U「User feedback」（用户反馈）2 个，虚线框的「Uncovered」（未覆盖）8 个。](../../assets/images/fix-your-agents-verification-loop/07-bad-states.png)

经过足够多次尝试，我们也许能找出这些「坏状态」中的 80% 到 90%，并在代码中修复它们。直到现在，这都是软件开发的最先进水平。

但现在智能体已经强大到能写出我们要求的任何代码……有没有办法更接近 100% 呢？

其实，工程师早就有不少工具可以用来弥合测试覆盖的缺口，只是它们要么成本高得难以承受，要么过于复杂，大多数团队都不会考虑。

其中最简单的是**属性测试**，尤其是使用 JavaScript 中的 [fast-check](https://fast-check.dev/) 或 Golang 中的[模糊测试](https://go.dev/doc/security/fuzz/)这类采样库。属性测试让你定义约束应用运行方式的「属性」或「规则」，而一条属性对于任何给定输入都*必须*始终成立。

以下面这条可能约束 Markdown 编辑器行为的属性为例：

_序列化器应当始终完成 Markdown -> HTML -> Markdown 的转换，且不丢失数据。_

你可以手工定义成千上万种场景和边界情况，来验证这条属性是否成立。但无论对你还是对智能体来说（至少目前如此），要手工穷尽它们都很困难。你需要考虑 Markdown 语法符号的每一种可能组合，而支持的符号越多，组合数量就越是呈指数级增长。

这时，像 [fast-check](https://fast-check.dev/) 这样的采样库就派上用场了。这个检查器让你先像上面那样定义一条规则，再交给它一份字典，列出它应该尝试用来「打破」这条规则的所有可能取值。在我们的例子中，这份字典包括要尝试的 Markdown 语法符号集合、要考虑的特殊字符，以及要测试的文档总数。你可以把它想象成一个高级的单元测试生成器，能以编程方式快速跑过成千上万种可能性。随着检查器的运行，它会从大批样本中逐步缩小范围，定位到违反规则的反例。

下面这个例子断言任何 Markdown 文档都能经受住一次序列化往返，它会采样 5000 份带有各种格式标记和特殊字符的文档：

```typescript
import fc from "fast-check";
import { describe, it } from "vitest";

const literal = fc.string({
  unit: fc.constantFrom(
    "a",
    "b",
    " ",
    "é",
    "📝",
    "*",
    "_",
    "~",
    "`",
    "[",
    "]",
    "(",
    ")",
    "#",
    "!"
  ),
  minLength: 1,
  maxLength: 40,
});

describe("Markdown serialization properties", () => {
  it("preserves literal punctuation as text across a round trip", () => {
    fc.assert(
      fc.property(literal.map(v => v.trim()).filter(Boolean), value => {
        expectInlineRoundTrip([text(value)]);
      }),
      { numRuns: 5_000 }
    );
  });
});
```

我对我自己开发的一款名为 [Hubble.md](https://github.com/bholmesdev/hubble.md) 的真实 Markdown 编辑器运行了这个测试，它立刻发现了 8 个边界情况，其中一个看似简单，实则不然：保存一个段落开头只有一个 `#` 字符的文件。

当然，模糊检查器的效果取决于你定义的规则、字典的广度以及测试的样本数量。但对于后端服务以及本文中的序列化器这类独立函数而言，它们是低成本且极有价值的压测工具。这也是 Golang 等后端语言内置了此类工具的原因；[Go 模糊测试](https://go.dev/doc/security/fuzz/)是我们安全团队的常备手段。

## 用 TLA+ 对竞态条件做模型检查

有了属性检查之后，我们的测试覆盖图上应该会有更多状态被覆盖到：

![「Bad states to verify」（待验证的坏状态）示意图：与上一张相同的 4×5 方格，但原先 8 个未覆盖的格子中有 7 个变成了蓝色的 P。图例显示：S「Static tests」（静态测试）7 个，Q「QA」3 个，U「User feedback」（用户反馈）2 个，P「Property checks」（属性检查）7 个，虚线框的「Uncovered」（未覆盖）只剩 1 个。](../../assets/images/fix-your-agents-verification-loop/08-property-checks.png)

不过，对于成千上万个样本也抓不到的「最后一英里」逻辑，这仍会留下缺口。在关键任务型系统上，即使通过了 10,000 个生成的用例，你可能仍会夜不能寐，担心生产事故恰恰就藏在第 10,001 个样本里。

这就是为什么像 AWS S3 这样的基础系统会依赖**形式化验证**：一种用数学方法证明某条规则对*每一个*可达状态都成立的方式，而不是依赖随机采样。

实现这一点最久经考验的方法之一，是使用 [TLA+](https://lamport.azurewebsites.net/tla/tla.html) 这类工具进行**模型检查**。这个工具专注于事件序列，因此非常适合用来测试后端系统中的竞态条件。

与属性测试类似，模型检查让你定义约束应用行为的规则（在 TLA+ 中称为**不变量**），并使用一个名为 TLC 的模型检查器来找出违反这些规则的情况。但为了确保模型检查器能测试*每一种*情况，而不是任意抽取的样本，我们需要引入一个新概念：**模型**。

可以把模型看作状态机，其中有一组可以执行的**动作**，用来从一个状态转移到下一个状态。模型检查器会在给定的界限内测试这些动作的所有可能序列，并检查应用的每个状态是否符合我们的预期。

例如，假设我们给前面提到的 Markdown 编辑器加上一个云同步服务，让笔记在多台设备之间保持同步。每台设备都可以在离线时在本地编辑文件，重新联网后再把改动同步到中央服务器。

当两台设备编辑同一个文件时，有一条不变量是我们始终希望同步引擎遵守的：

_同步笔记时，绝不能悄悄覆盖另一台设备上尚未被看到的编辑。应当使用冲突文件保留两个版本。_

为了测试这一点，我们可以对以下几个动作建模，其中 (client) 表示触发该动作的设备：

- Edit(client)：在本地修改文件
- SyncRead(client)：从服务器拉取最新改动
- SyncWrite(client)：把更新后的状态推送回服务器

这些动作可能影响应用中的以下几种状态：

- server { content, version }：某条笔记在服务器上的状态
- local(client) { content, version, isDirty }：某条笔记在客户端上的状态
- conflicts：记录下来的冲突版本集合

如果我们尝试用 fast-check 这类属性检查器来验证这一点，可以随机触发一系列 Edit、SyncRead 和 SyncWrite 调用，再检查最终状态，看看哪里出了问题。但要尝试每一种可能的场景，我们需要生成多少个随机样本呢？100 个？1000 个？100 万个？虽然可以算出一个估计值，但这个样本量很可能*远远*超过实际所需。

不妨换个思路：不要把这些状态看作随机序列，而是看作一张囊括所有可能场景、可供探索的「图」。在探索过程中，我们可以记录应用所处的状态，并据此对相似的结果去重，决定下一步测试什么。

![状态图示意图：左侧路径依次为「Client A edits」（客户端 A 编辑）和「Client B edits」（客户端 B 编辑），右侧路径依次为「Client B edits」和「Client A edits」，两条路径汇合到蓝色方框「A and B both have edits」（A 和 B 都有编辑），下方箭头指向「Explore once from here」（从这里只探索一次）。图下说明：「A set of sequences that both land on the same state. When this happens, we can dedupe and continue exploring from that point.」（一组最终都到达同一状态的序列。出现这种情况时，我们可以去重，并从该点继续探索。）](../../assets/images/fix-your-agents-verification-loop/09-state-graph.png)

这大大缩小了我们的问题空间，让我们不必靠猜测就能探索每一种场景。

TLA+ 这类模型检查器会根据你指定的状态和动作，自动生成并探索这张图。不过，它只会穷尽你设定的「界限」之内的所有场景。以下是我们可能为同步引擎设定的一些界限：

- 我们希望测试**至少 3 个**客户端同时连接并同步各自的改动
- 我们希望考虑不同的时序场景，比如一个客户端可以完成**2 次**「编辑」加「同步」的循环，而另一个客户端才完成一次这样的循环

你可以根据系统预期承受的负载，把客户端数量和循环次数调得更高。但在实践中，一个较小的范围应该就足以发现生产环境中的故障。这遵循 AWS 等团队所实践的[「小范围假设」](https://protocols-made-fun.com/small-scope.html)：几乎所有并发 bug 都会在 2 到 3 个客户端同时交互时显现出来。

我对我一直在开发的一个真实同步服务运行了 [TLA+ 模型](https://github.com/bholmesdev/hubble.md/pull/402)，发现了几个应用错误地丢失编辑、却没有生成冲突文件的例子。它还发现了一个竞态条件：一次本地保存可能会在用户毫无察觉的情况下*悄悄*覆盖远程编辑。TLC 为此探索了 46,826 个状态；否则，我需要 46,826 个对应的单元测试，或者数十万次属性检查运行，才能得出同样的结论。

在决定立即采用 TLA+ 之前，有一些 TLA+ 的缺点值得牢记：

- <strong>模型可能与生产代码脱节：</strong>TLA+ 这类传统检查器使用自己的规范语言（`.tla` 文件，在 Java 检查器上运行），与你的应用相互独立。这好比在检查应用的「蓝图」而非底层代码；随着后端演进，你需要保持两者同步。[TLA-ts](https://www.tla-ts.com/) 等较新的项目开始为 Web 项目弥合这一差距，它们能把应用代码直接转译成 TLA+。
- <strong>检查器只守护你定义的规则：</strong>和 fast-check 一样，模型检查器的效果取决于你想出的规则。不过，为系统应有的行为定义高层次的规则，*远比*手工设想成千上万条失败序列容易得多。

## 经过数学验证的代码

在为应用加上属性测试、为关键后端系统加上模型检查之后，你的测试覆盖应该已经绰绰有余了。

不过，你可能仍会好奇：如果把这个思路推向极致，即尽可能彻底地验证一切，让代码根本……_不可能出错_，编程的未来会是什么样？这时，像 [Bend](https://github.com/bendlang/bend) 和 [Rattle](https://github.com/anthropics/rattle) 这样较新的编程语言就登场了。

Bend 是一门新的编程语言，它能以数学上的确定性验证一个函数对任何给定输入都能按预期工作。与 TLA+ 类似，它使用规则（在 Bend 中称为「定律」）来理解哪些条件必须成立，并考虑*每一种*可能的场景，以断言你的应用是可靠的。

但与 TLA+ 不同，它不局限于对事件序列建模，而是可以对你写下的*任何*一行代码建模。Bend 通过数学证明来实现这一点，把 [Lean](https://lean-lang.org/) 等数学定理证明器所用的同一套证明检查方法，用来验证整个软件程序。

在实践中，Bend 让你用 `.bend` 文件编写实现，并通过一个编译器把这些代码桥接到 JavaScript 等常见的应用语言。在这些代码之外，你可以定义代码应遵守的「定律」，用 law 代码块声明必须对所有输入都成立的属性。

我得承认，编写这些证明相当*棘手*，而使用一种新的编程语法，对人类理解来说也没什么帮助。下面是一个智能体为我编写的 LAWS.bend 文件示例，用来验证一个工具函数：每当文件在文件系统中移动时，它会更新 Markdown 文档上的反向链接。这条定律断言，无论输入是什么，路径都*始终*会被正确更新：

```
import Base
import ./paths.bend as Paths

law source_move:
  for +oldSource: Paths.Path
  for +oldLink: Paths.Link
  for +newSource: Paths.Path
  {Paths.resolve(newSource, Paths.rebase(newSource, Paths.resolve(oldSource, oldLink))) == Paths.resolve(oldSource, oldLink) : Paths.Path}
```

要转向这样的抽象系统，需要对我们的智能体有极大的信任。不过，只要有合适的基础设施（QA 测试、补充性的测试覆盖、模型本身的智能），我们也许可以让智能体替我们编写这些证明，并相信它们是可靠的。这样一来，「定律」就成了唯一需要人类判断的部分，其余所有代码都交给机器。

还有几门新兴语言正在把这一理念继续向前推进，其中之一是 Anthropic 的编程语言 [Rattle](https://github.com/anthropics/rattle)。这门语言在性能上比 Rust 更进一步，同时使用数学证明和它自己的证明助手 AnTT 来验证正确性。此外还有 OpenCode 团队开发的 [Blood](https://blood-lang.org/)，它承诺带来类似的提升。我预计 2027 年会是一段有趣的时期，各种全新的工具和语言迁移都将变得触手可及。

## 从最容易做到的事情开始

希望本文为你改进当下的验证闭环提供了一些思路，从最简单到最复杂的手段都有涉及。

我建议从最容易做到的事情开始：运行 [/tdd](https://www.aihero.dev/skills-tdd)，删掉一些糟糕的单元测试，把 linter 升级到更新的工具，再试着写一个属性测试，看看它能发现哪些边界情况。然后，尝试一些更深入的测试流程，比如用 QA 智能体在你的应用里点击操作，以及对特别关键的系统使用 TLA+ 这类模型检查。
