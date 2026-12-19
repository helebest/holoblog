---
title: 如何用 AI Agent 打造一人 8000 万美元的 iOS 应用公司（Claude、Gemini、ChatGPT 等）
pubDatetime: 2026-12-19T05:02:31+08:00
author: Greg Isenberg（@gregisenberg）
sourceType: translation
translationOf: https://x.com/gregisenberg/status/2134031580272238781
tags:
  - AI 智能体
  - 译文
description: 翻译转载 Greg Isenberg（@gregisenberg）原文：已有小团队靠一款由 AI Agent 驱动的移动应用年入 100 万到 8000 万美元。文章给出一份从零开始的单人指南，依次介绍 6 个 Agent 组成的团队、要安装的 MCP 和 skills、如何找到人们在付费却不满意的应用、如何把评论变成驱动一切的 complaints.md，以及如何用 Agent 构建、测试、定价、分发，并在上线后把 Agent 变成部门，每部分都附有提示词。
ogImage: ../../assets/images/one-person-ios-app-company-with-ai-agents/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How to build a 1 person $80M iOS app company with AI agents (Claude, Gemini, ChatGPT etc)](https://x.com/gregisenberg/status/2134031580272238781)，作者 Greg Isenberg（[@gregisenberg](https://x.com/gregisenberg)），发布于 2026 年 12 月 19 日 05:02（北京时间）。

---

![封面图：铅笔素描风格，左侧是一位戴眼镜的男子侧脸；右侧并排站着六部手机和平板，上方标注「ONE-PERSON AI APP TEAM」（一人 AI 应用团队），从左到右依次是 research agent（研究 Agent）、engineering agent（工程 Agent）、pricing agent（定价 Agent）、ad creative agent（广告创意 Agent）、growth agent（增长 Agent）和 customer service agent（客服 Agent）。](../../assets/images/one-person-ios-app-company-with-ai-agents/01-cover.jpg)

已经有一些小团队，只靠一款由 AI Agent 驱动的移动应用，年收入就能做到 100 万到 8000 万美元（而且做到 8000 万美元的那家只有 3 个人），所以我认为，单人版已经来了。

如果我独自从零开始做这件事，这就是我希望手里有的指南。内容包括：

1. Agent 团队：6 个 Agent、1 个文件夹，以及哪个模型负责哪项工作
2. 最先要安装的 MCP 和 skills
3. 如何找到一款人们已经在付费、却又怨声载道的应用
4. 如何把他们的评论变成驱动一切的那 1 个文件
5. 用 Agent 构建、测试和定价
6. 分发：内容形式契合、创作者、App Store 页面、付费投放
7. 上线后用 Agent 部门来运营

每一部分都附上了我自己会用的工具和提示词，这套方法适用于 Claude、Grok、ChatGPT 或 Gemini。

那家做到 8000 万美元的公司就是 heyyyy。Kenshi Arasaki 在播客里带我完整看了一遍他的整套配置，最后一部分就是对他那套 Agent 部门的提炼。（[在 YouTube 上观看](https://www.youtube.com/watch?v=oYPrhYiPaMY)）

如果你有兴趣打造由 AI Agent 和小团队驱动的应用，这篇长指南就是为你准备的。

至少，你会学会如何用 AI Agent 来构建产品，我认为这大概是 2027 年最有价值的技能。它适用于 Claude、ChatGPT、Grok 或 Gemini。

开始吧！

## Agent 团队

所谓的 Agent 团队，其实就是你 Mac 上的 1 个文件夹，里面为每项工作放了一份简短的说明。

![示意图「One person, six agents, one shared folder」（一个人、六个 Agent、一个共享文件夹）：顶部是 You（你：approve, correct, decide，批准、纠正、决定），向下分出六个 Agent：Scout（侦察员，finds the app，找到应用）、Researcher（研究员，reads the reviews，阅读评论）、Builder（构建者，writes the app，编写应用）、Tester（测试者，tries to break it，设法让它出问题）、Pricing（定价，paywall and plans，付费墙和方案）、Growth（增长，content and store，内容和商店页面）；下方 Shared files（共享文件）包括 AGENTS.md（the rules，规则）、complaints.md（what customers hate，客户讨厌什么）、formats.md（what content works，什么内容有效）和 taste/（apps you like，你喜欢的应用）。](../../assets/images/one-person-ios-app-company-with-ai-agents/02-fleet.jpg)

![文件夹结构图：my-app/ 下有 AGENTS.md（rules every agent reads first，每个 Agent 最先阅读的规则）、complaints.md（what customers are upset about (part 2 makes this)，客户不满的地方（由第 2 部分生成））、formats.md（which videos are working (part 6 makes this)，哪些视频有效（由第 6 部分生成））、taste/（screenshots of apps you like，你喜欢的应用的截图），以及 agents/ 目录，内含 scout.md（finds the app worth building，找到值得做的应用）、researcher.md（reads the reviews，阅读评论）、builder.md（writes the app，编写应用）、tester.md（tries to break it，设法让它出问题）、pricing.md（paywall and plans，付费墙和方案）和 growth.md（content and the store page，内容和商店页面）。](../../assets/images/one-person-ios-app-company-with-ai-agents/03-folder.png)

每份说明都会写清楚这个 Agent 负责什么、读取哪些文件、写入哪些文件，以及哪些事必须先问过你才能做。开启会话时，你只需告诉 Agent 它的角色，比如「你是研究员。阅读 agents/researcher.md，然后开始。」

Agent 之间通过文件交接工作。研究员输出 complaints.md，构建者读取它，测试者对照它检查应用，增长 Agent 则把它变成开头钩子。这就是为什么在每一部分里，我都会反复回到这 1 个文件。

这套方法用这 3 个工具中的任何一个都能跑起来。Codex 会自动读取 AGENTS.md。Claude Code 会找 CLAUDE.md，Gemini 会找 GEMINI.md，所以加上这 2 个文件，各写 1 行「read AGENTS.md」即可。

至于哪个模型负责哪项工作，我不会想太多。构建者我会用 Claude Code 或 Codex，因为两者都能直接连接 Xcode。测试者我会换一个与构建时不同的模型，因为模型对自己的作品往往会手下留情。对于以写作为主的工作，比如开头钩子和商店文案，可以试 2 个模型，留下你更喜欢其文风的那个。有些团队会给每项工作挑一个不同的模型，让 Gemini 负责写作量大的工作。

你的工作，就是批准任何花钱、发布或提交给 Apple 的事情。

## 开始之前你需要准备什么

基础条件很简单。你需要一台 Mac，因为 Xcode 只能在 Mac 上运行。Xcode 本身免费。你还需要加入 Apple Developer Program，年费 99 美元，有了它才能使用 TestFlight 并把应用发布到 App Store。

接着把你的 Agent 连接到 Xcode。有几种方式，我会不止设置 1 种。

Xcode 自带一个桥接，任何 Agent 都能接入。打开 Xcode，进入 Settings，再进入 Intelligence，打开允许外部 Agent 使用 Xcode 工具的开关，然后运行 1 行命令。

```bash
claude mcp add --transport stdio xcode -- xcrun mcpbridge
codex mcp add xcode -- xcrun mcpbridge
```

这样 Agent 就能调用 Xcode 自带的大约 20 个工具，包括读取构建错误、渲染界面预览、搜索 Apple 文档。Cursor 以及其他任何支持 MCP 的工具，都按同样的方式连接。

如果你用的是 Claude Code，Apple 还推出了官方插件，功能相同，还附带了 Apple 为 SwiftUI 和 Siri 编写的 skills。

```bash
/plugin install xcode@claude-plugins-official
```

这个桥接只有在 Xcode 打开时才能用。其余情况可以用开源的 XcodeBuildMCP：即使 Xcode 关闭，它也能让 Agent 构建应用、启动模拟器、点击操作并读取日志。

```bash
npx -y xcodebuildmcp@latest init
```

接下来，安装几个 skills。

skill 是一种小型指令文件，用来教 Agent 把 1 件事做好。模型是从多年积累的旧代码里学会 Swift 的，放任不管的话，它们会沿用 2021 年的写法。一些真正懂 iOS 的开发者编写了 skills 来解决这个问题，而且都是免费的。

教过很多人 Swift 的 Paul Hudson 做了一个叫 SwiftUI Pro 的 skill。安装只需 1 行命令，适用于 Claude Code、Codex、Gemini 和 Cursor。

```bash
npx skills add https://github.com/twostraws/swiftui-agent-skill --skill swiftui-pro
```

他还在 GitHub 上维护了一个叫 Swift Agent Skills 的目录，收录了其他人写的优质 skills。此外还有一个叫 swift-ios-skills 的合集，包含近 100 个小 skill，覆盖当前版本的 iOS。我会在第 1 天就装上 SwiftUI Pro，等 Agent 反复在同一件事上出错时，再添置其他 skills。

另一个值得尽早配置的工具是 App Store Connect CLI，大家一般叫它 asc。它可以让 Agent 直接从终端把构建版本上传到 TestFlight，更新 App Store 文案和截图，省得你每次发版都在 Apple 网站上点上整整一小时。它同样自带 skills。我会让 Agent 准备好一切，只把最后的提交按钮留给自己。

把以上这些都放进 1 个文件夹，并在根目录放一个 AGENTS.md 文件。你的规则就写在里面，比如「每次修改后都构建并运行应用」以及「在模拟器里亲眼确认之前，绝不要告诉我某处已经能用了」。

另外，第 1 天就申请加入 Apple 的 Small Business Program。只要年收入低于 1,000,000 美元，Apple 的抽成就会从 30% 降到 15%。它还能在第 3 部分为你解锁一项很实用的能力。

## 1. 侦察员：找到它

我不会从一个点子出发。我会先去找这样的地方：人们已经在为某个自己并不喜欢的东西掏钱。

有一个数字能说明原因。2020 年之前上线的应用，至今仍贡献着全部订阅收入的 69%。App Store 里的大部分钱都流向了老应用，其中不少已经多年没人打理。

打开 Appfigures 或 Sensor Tower，选一个类别，比如工具（Utilities），按收入排序。然后看一款应用是否同时满足 3 个条件。

第一是有真实的收入，这证明人们需要它。第二是评分低于 3.5，说明用户虽不满意却仍在付费。第三是 6 个月或更久没有更新，这通常意味着所有者已经不再关注，你出现时它也不会做出反应。

这 3 点同时满足时，就意味着人们正在为一款无人照料的产品付费。

![示意图「What the scout looks for in the App Store」（侦察员在 App Store 里寻找什么）：Real revenue（真实收入：people want it，人们需要它）+ Rating under 3.5（评分低于 3.5：they are unhappy，他们不满意）+ No update in 6 months（6 个月没有更新：the owner moved on，所有者已经不再关注）= Your opening（你的机会：paid for, not looked after，有人付费，却无人照料）。](../../assets/images/one-person-ios-app-company-with-ai-agents/04-scout.jpg)

接着我会查看这款应用排名靠前的关键词。Appfigures 会显示每个关键词的排名难度和搜索流量。你想要的是在能赚钱的类别里容易排上去的词，因为这意味着在你花一分钱广告费之前，用户就能通过搜索找到你。

再往下翻到应用页面上的「You Might Also Like」（你可能还喜欢）一栏。那里的每款应用都是另一个小市场，逐个打开，做同样的 3 项检查。花上 30 分钟，你就能列出 20 个候选应用。

这是从已有应用出发的路线。另一条路线，是从一个还没有好应用能解决的问题出发。

这里我有点私心，因为产品是我们做的，但 ideabrowser.com 确实就是干这个的。它会观察人们在网上抱怨什么、想要什么，然后整理成创业点子，还提供免费的「每日点子」。在上面找 iPhone 应用的点子时，我会专门看人们离开书桌后遇到的问题。如果痛点发生在卡车里、厨房里、健身房或等候室，那它大概就适合做成手机应用。

接着反过来做同样的检查：在 App Store 里搜索那个问题。如果搜不到像样的产品，或者搜出来的又老评分又差，你可能就挖到机会了。

无论走哪条路线，在构思功能之前，先想清楚应用是为谁做的。很多开发者习惯做给像自己一样的人用，结果一些庞大的群体几乎没人关注。开头提到的 heyyyy 就是个好例子。它是一款聊天故事应用，核心用户是三十出头的妈妈，在孩子睡下后有 30 分钟属于自己的时间。

关于老年人，我以前就说过。几乎没人为他们做应用；就算有人做，也会做得一看就是「老年产品」，而这恰恰是他们最不想要的。如果你面向这类群体做产品，对手可能只有 2 到 3 款应用，而不是 50 款。

我还会留意那些需要用户大量打字、整理或阅读的应用。这些正是端侧模型能替用户代劳的工作，而大多数问世几年的老应用还没加上这类功能。

拿到某个类别的导出数据后，Agent 就能替你做第一轮筛选。

![侦察员提示词截图，内容为：「Here's a CSV of the top 200 apps in [category] with revenue, rating, last update and top keywords. Give me the 15 where revenue is above $20K a month, the rating is under 3.5, and the last update was more than six months ago. For each one, add a line on what the app does and a line on what an on-device AI model could do better. Sort by revenue and leave out games.」（这是一份 [category] 类别中排名前 200 的应用的 CSV，包含收入、评分、最近更新时间和热门关键词。给我其中收入每月高于 2 万美元、评分低于 3.5、最近一次更新在六个多月之前的 15 款。对每一款，加一行说明这款应用做什么，再加一行说明端侧 AI 模型可以在哪里做得更好。按收入排序，并排除游戏。）](../../assets/images/one-person-ios-app-company-with-ai-agents/05-scout-prompt.png)

```text
Here's a CSV of the top 200 apps in [category] with revenue, rating, last update and top keywords.
Give me the 15 where revenue is above $20K a month, the rating is under 3.5, and the last update was more than six months ago.
For each one, add a line on what the app does and a line on what an on-device AI model could do better.
Sort by revenue and leave out games.
```

```caption
这是一份 [category] 类别中排名前 200 的应用的 CSV，包含收入、评分、最近更新时间和热门关键词。
给我其中收入每月高于 2 万美元、评分低于 3.5、最近一次更新在六个多月之前的 15 款。
对每一款，加一行说明这款应用做什么，再加一行说明端侧 AI 模型可以在哪里做得更好。
按收入排序，并排除游戏。
```

记住，这些工具里的收入数据只是估算。我会用它们做横向对比，不会把单个数字当成精确值。

最终敲定之前，我还会多做 2 件事。

第一，去 Meta Ad Library 查一下细分领域的头部应用。它是免费的，能让你看到一家公司当前正在投放的广告。如果一家公司连续几个月投放同一条广告，它大概在赚钱，你也能看出是哪个切入点在吸引用户点击。把好的广告存进一个文件夹，第 6 部分会用到。

第二，在那条提示词末尾加上 1 行。

```text
“At the end, tell me which of these looks tempting but is probably a trap, and why.”
```

```caption
「最后，告诉我这些里面哪一个看起来很诱人、但很可能是个陷阱，以及为什么。」
```

Agent 总是喜欢顺着你说。让它指出陷阱，它才会去挖坏消息，比如 Apple 其实已经免费推出了同类功能。

## 2. 研究员：验证它

现在你有了候选目标。在写代码之前，先弄清楚用户到底为什么对现有产品不满，而且要看他们自己的原话。

App Store 已经替你记下来了，就在评论区里。

有个免费的开源工具叫 app-store-scraper，能抓取任何应用的评论。你不用学怎么用，直接让 Agent 去跑。

```text
“Use the app-store-scraper npm package to pull as many reviews as it will give you for these 20 apps: [list].
Save them to reviews.csv with the app name, rating, date, title and text.
Then take only the 1 and 2 star reviews and cluster them into the top 5 complaints.
For each complaint, tell me how many reviews mention it and quote 5 users word for word.
Save the result to complaints.md.”
```

```caption
「用 app-store-scraper npm 包，为这 20 款应用抓取它能给出的尽可能多的评论：[list]。
把它们保存到 reviews.csv，包含应用名称、评分、日期、标题和正文。
然后只取 1 星和 2 星评论，把它们聚类成前 5 个抱怨。
对每个抱怨，告诉我有多少条评论提到它，并逐字引用 5 位用户的原话。
把结果保存到 complaints.md。」
```

Apple 在每个国家只提供某款应用最近的几百条评论，所以你拿不到历史全量。让 Agent 从美国、英国、加拿大和澳大利亚分别抓取并去重，样本量就绰绰有余了。

我还会让它单独看一遍 3 星评论。1 星差评里常见的是忘了取消试用而发火的用户，3 星评论则往往来自心平气和的人，他们会直接告诉你应用还缺哪 2 样东西。

往后每一步都要用到 complaints.md 这个文件。它会告诉 Agent 该构建什么，还会变成你的测试清单、App Store 截图，以及短视频的第一句话。

![示意图「One file decides everything that comes after」（一个文件决定之后的一切）：App Store reviews（App Store 评论：1 and 2 stars，1 星和 2 星）指向 complaints.md（top 5, in their own words，前 5 个抱怨，用他们自己的话），再分别指向 What gets built（构建什么）、What gets tested（测试什么）、The paywall headline（付费墙标题）、The App Store screenshots（App Store 截图）和 The first line of every video（每条视频的第一句话）。](../../assets/images/one-person-ios-app-company-with-ai-agents/06-complaints.jpg)

整理这些抱怨时，把它们分成 3 类。

抱怨价格反而是好消息，前提是用户还在付费。一边骂「这简直是抢劫」一边照样续订的人，其实是在证明需求很强。不过我不会把产品完全建立在「更便宜」上，靠这个谋生很难。

抱怨 bug 则是你的机会。如果一款应用经常崩溃、丢失数据，或者在 iOS 更新后出问题却没人修，你只要把同样的东西做稳定，就能胜出。

抱怨产品本身是最理想的一类：步骤太繁琐、做到一半弹广告、订阅难以取消、人人都在求的功能迟迟不做。重点挑这类抱怨，因为你能用设计决策直接回应它们。

我还会让 Agent 把 4 星和 5 星评论也读一遍。那里写着用户喜欢现有应用的哪些地方，也就是你绝不能搞砸的部分。

接着去 Reddit 搜索「alternative to [app name]」（[应用名] 的替代品）。如果有人在问这个问题，你就拿到了第二个印证需求的来源。把这些帖子都存下来，发帖的人就是你第 4 部分的第一批测试者。

在继续之前，要有一个放弃的理由。如果评论大多满意，或者大家只抱怨价格，我就回到第 1 部分的清单里挑下一个。在这一步放弃一个想法只耗费一个下午，拖到后面就得赔上一个月。

正式动手之前，我还会多做 1 个测试：在应用还没做出来时就先发帖介绍它，看看有没有人在意。

给 TikTok 做 5 组图文幻灯片，每组 3 张。第 1 张直接用 complaints.md 里客户的原话摆出问题，第 2 张放解决方案的粗略示意图（Agent 几分钟就能画出来），第 3 张展示结果。开个新号，在两三天内陆续发出去。

别盯着播放量，去看评论区。如果陌生人开始追问「这是什么应用？」或者「在哪儿下载？」，说明需求真实存在，你也已经跑通了 1 种有效的表达方式。在简介里挂一个简单的候补名单链接，承接住这些关注。

应用 Scratch AI 的团队就说过，他们在上线前靠手动发这种图文幻灯片，攒到了 5,000 人的候补名单。

如果 5 组发完毫无反响，就换不同的首图再试 5 组。如果还是没动静，我会认真对待这个信号。毕竟这只花了你 2 个晚上，一行代码还没写。

## 3. 构建者：把它做出来

开发过去需要一个团队，现在却是整个流程里最快的一环。

先把用户的抱怨交给 Agent。把 complaints.md 放进项目文件夹，再把它转成 skill 或规则文件，让 Agent 的每个决定都对照它来核查。

```text
“Read complaints.md. This is why people are unhappy with the apps we're replacing.
Before you build any screen, tell me which complaint it answers.
If a screen or feature doesn't answer 1 of the 5, ask me before building it.
Build in SwiftUI. After every change, build the app, run it in the simulator, take a screenshot and check it yourself before telling me it works.”
```

```caption
「阅读 complaints.md。这就是人们对我们要取代的应用不满意的原因。
在构建任何界面之前，告诉我它回应的是哪个抱怨。
如果某个界面或功能没有回应这 5 个抱怨中的 1 个，先问我再构建。
用 SwiftUI 构建。每次修改后，构建应用，在模拟器中运行，截一张图，并在告诉我它能用之前自己检查一遍。」
```

务必保留最后那句话。今年 Agent 之所以把 iOS 开发做得这么好，是因为它们现在能直接看到应用运行起来的样子，所以要让它每次都看。配合 Apple 插件或 XcodeBuildMCP，它可以完成构建、启动模拟器、点击界面和读取日志。如果你想另装一个专门操控模拟器的工具，可以考虑 ios-simulator-mcp。

![示意图「The builder checks its own work before you see it」（构建者在你看到之前先检查自己的工作）：Write one screen（编写一个界面，in SwiftUI，用 SwiftUI）→ Build and run（构建并运行，in the simulator，在模拟器中）→ Tap and screenshot（点击并截图，like a user would，像用户那样）→ Check complaints（对照抱怨检查，pass or fail，通过或不通过）→ You（你，see it when it passes，通过后你才看到）；若不通过，则回到第一步，if it fails, fix it and go again（如果失败，修复后重来）。](../../assets/images/one-person-ios-app-company-with-ai-agents/07-builder.jpg)

在 AGENTS.md 里加上几条规则，就能避开 Agent 在 iOS 开发中制造的大多数奇怪问题。你不需要看懂每一行，直接粘进去就行。

```text
“Before any task, read this file and complaints.md. For any screen, look at the taste/ folder first.

• Build in SwiftUI with Apple's standard controls. No custom tab bars or made up buttons.
• Give every button, field and screen an accessibility identifier so tests can find it by name.
• Add a demo mode that fills the app with 12 realistic items, so previews and screenshots are never empty.
• Never edit the Xcode project file by hand.
• Build 1 screen at a time. After each one, ask yourself how to make it simpler, then do that.
• Ask me before deleting files, changing prices or submitting anything to Apple.”
```

```caption
「在执行任何任务之前，阅读本文件和 complaints.md。处理任何界面时，先看 taste/ 文件夹。

• 用 SwiftUI 和 Apple 的标准控件构建。不要自定义标签栏或自创的按钮。
• 给每个按钮、输入框和界面一个无障碍标识符，这样测试可以按名称找到它们。
• 添加一个演示模式，用 12 个逼真的条目填充应用，这样预览和截图永远不会是空的。
• 绝不要手动编辑 Xcode 项目文件。
• 一次构建 1 个界面。每完成一个，问问自己怎样才能让它更简单，然后去做。
• 在删除文件、更改价格或向 Apple 提交任何内容之前，先问我。」
```

特意写上「让它更简单」这一条，是因为模型总爱把事情搞复杂。连续几次说「好，现在把它改得更简单、更好」，听起来有点笨，但往往很管用。

再说说应用的外观。通常打开一款应用不出几秒，你就能看出它是不是 AI 生成的：紫色渐变、卡片套卡片，所有圆角都圆过了头。

做好几件事，就能解决大半问题。

建一个叫 taste/ 的文件夹，放入 4 到 5 张你喜欢的应用截图，各配 1 行说明，写明喜欢的理由。比起理解「简洁」这种抽象词，Agent 更擅长对照参考图去实现。

坚持使用 Apple 原生控件。它们本身就好看，自带各种屏幕尺寸的适配，还能免费享受到 Apple 的新设计。

再装上 Unslop。这是个免费的 skill，支持 Claude Code、Codex 和 Antigravity。让它检查你的应用，它会把所有「AI 味」重的地方列出来，然后逐一修掉。

```bash
claude plugin install unslop --marketplace heydamir/unslop
```

另外，如果界面是 Claude 做的，就把截图丢给 Gemini，问它哪里看着别扭；反过来也一样。模型对自己的作品总是手下留情。

我还会加上 3 样你这个品类的老应用大概率没有的东西。

第一是端侧 AI。Apple 的 Foundation Models 框架能让你的应用直接调用驱动 Apple Intelligence 的同一个端侧模型。它支持离线运行，用户输入的任何内容都不会离开手机，你也不用为推理买单。平时做一个 AI 功能，用户每点一次都在烧你的钱；但在这里，它是免费的。

由于它是小模型，适合用来处理小任务，比如摘要、打标签、从杂乱文本里提取关键信息，以及把用户输入转成结构化数据。它不是无所不知的聊天机器人。另外，它只能在支持 Apple Intelligence 的设备上运行，所以要让 Agent 为这个功能做一个没有它也能正常使用的版本。

端侧模型单次只能处理大约 4,000 个 token，差不多是一张小票或一段简短语音备忘录的体量，而不是一份 40 页的 PDF。需要处理更多内容时，Apple 在自家私有云上还跑着一个更大的模型，容量大约是前者的 8 倍，也能推理更复杂的问题。

而且 Apple 允许小开发者免费调用，不收 API 费。前提是你已加入 Small Business Program、名下所有应用的首次下载总量低于 2,000,000，并向 Apple 申请了权限。它对每位用户设有每日上限，所以要提前设计好触及上限时的处理逻辑。

这样一来，对一款小应用而言，小任务免费跑在手机上，大任务免费跑在 Apple 云端。直到应用大到完全负担得起的时候，你才需要开始付费。

第二是 App Intents。通过它，你的应用能告诉系统自己具备哪些能力。加上之后，用户不必打开应用，Siri、快捷指令和聚焦搜索就能直接调用你的功能。即使没有硬性要求，我也会加上。越来越多人会吩咐助手去办事，而助手自然会挑一个它能操作的应用。Apple 官方插件自带相关 skills，你可以直接让 Agent 为应用里最常用的 3 项操作补上 intents。

第三是导入按钮。人们赖在一款并不喜欢的应用里不走，最大的原因就是数据都在里面。所以做一个「从 [旧应用] 导入」的入口，直接放在首屏上。只要老应用支持导出，Agent 一个下午就能把导入功能写出来。

最后 1 个提醒：由于这套方法是从别人的应用切入的，别忘了 Apple 会拒绝山寨应用。一定要用你自己的名字、设计和截图，也不要把竞品的名字放进标题、关键词或商店页面里。

## 4. 测试者：测试它

Agent 总会说应用能用了。但到底是不是真的、那 5 个抱怨是否确实得到了解决，得靠测试来验证。

我会用 Maestro 来测。这是个开源测试工具，每条测试就是一个简短的文件，读起来就像操作说明：打开应用、点这里、输入内容、检查文字是否出现。它也能接入 Agent，让 Agent 自动写测试、在模拟器里跑，并修掉没通过的部分。

针对每个抱怨写 1 个测试。如果用户反映老应用丢数据，就测试新增数据、关掉应用再重开，检查内容是否还在；如果反映取消订阅几乎不可能，就测试能否在 3 次点击内找到取消按钮。

```text
“Read complaints.md. For each of the 5 complaints, write a Maestro flow that would fail if our app had the same problem.
Run all 5 on the simulator and fix the app until they pass.
Then run them on the smallest iPhone, the largest iPhone and an iPad, and show me a screenshot of every screen on each.
From now on, run these before every build.”
```

```caption
「阅读 complaints.md。针对 5 个抱怨中的每一个，写一个 Maestro flow，如果我们的应用有同样的问题，它就会失败。
在模拟器上运行全部 5 个，并修复应用直到它们通过。
然后在最小的 iPhone、最大的 iPhone 和一台 iPad 上运行它们，并给我看每个设备上每个界面的截图。
从现在起，每次构建前都运行这些测试。」
```

不同屏幕尺寸的检查能揪出不少隐患。在小屏手机上被键盘挡住的按钮，正是那种最容易招致 1 星差评的坑。

接着数点击次数。打开竞品，走一遍用户抱怨最多的流程，数数要操作几步。如果它需要 6 次，你就压缩到 2 次，并同样写成一条测试。以后，这是你可以在视频里用 10 秒展示的东西。

在真人上手之前，装好崩溃报告和分析工具。Sentry 负责告诉你应用何时崩溃、因何崩溃；TelemetryDeck 负责记录用户走到了哪些页面、在哪里流失，且不收集个人隐私数据。务必在第一位测试者进来之前把这两者配好，因为最初的 20 个人能给你带来最有价值的反馈。

现在翻出第 2 部分存下的那些 Reddit 帖子。TestFlight 支持分享公开邀请链接，Apple 最多允许 10,000 名外部测试者（不过首个构建版本得先通过 beta 审核，链接才会生效）。你只需要 20 个人。

去那些帖子下面回复，坦诚说明来意：你看了他们的讨论，所以做了个新应用，想请他们免费试用并挑毛病。这些人本来就在找替代品，你是在直接回应他们已经提出的需求。

收到反馈后，及时补进 complaints.md。这个文件应该不断增长。

提审 Apple 前再做最后一项检查。很多开发者的首款应用都栽在同样几个琐碎的原因上，而 Agent 一分钟就能全部排查一遍。

```text
“Audit this project before I submit it to App Review. Give me PASS or FAIL for each, with the file:

• No placeholder text, dead buttons or leftover test screens.
• Every permission request explains what the user gets out of it.
• The paywall has a Restore Purchases button, working Privacy Policy and Terms links, and shows the real price and how it renews.
• Nobody is forced to make an account before the main feature works. If there are accounts, there's a way to delete one inside the app.
• No other company's name or logo anywhere in the app or the store listing.
• The AI features still work, or fail politely, on a phone without Apple Intelligence.

Then write a short note for the reviewer explaining what the app does and how to test it.”
```

```caption
「在我提交给 App Review 之前，审核这个项目。对以下每一项给出 PASS 或 FAIL，并附上相关文件：

• 没有占位文字、无效按钮或遗留的测试界面。
• 每个权限请求都说明了用户能从中得到什么。
• 付费墙有「恢复购买」按钮、可用的隐私政策和服务条款链接，并显示真实价格和续订方式。
• 没有人被迫在主功能可用之前创建账户。如果有账户，应用内要有删除账户的途径。
• 应用内和应用商店页面上任何地方都没有其他公司的名称或标志。
• 在没有 Apple Intelligence 的手机上，AI 功能仍能工作，或能友好地失败。

然后为审核人员写一份简短说明，解释这款应用做什么以及如何测试。」
```

那份审核说明要写仔细。审核人员手头排着长队，留给你的只有几分钟，直接告诉他们该点哪里。

## 5. 定价 Agent：让它赚钱

这些一定要在上线前配好。如果先发布、回头再接支付，你流量最好的头几天就白白错过了变现窗口。

用 2 个工具就能搞定。RevenueCat 托管订阅逻辑，省得你手写跟 Apple 对接、校验付费状态的代码。Superwall 让你在后台直接设计和修改付费墙，无需发版更新就能做 A/B 测试。你的第一版付费墙大概率是错的，但有了 Superwall，当天下午就能改好。

在用户获得「首次成功」之后立刻弹出付费墙，绝不要一启动就弹。所谓首次成功，就是应用帮用户完成了他最初来这里的目的：扫完了文档、拿到了摘要、完成了第一次训练。让他们在一分钟内尝到甜头，再开口要钱。

这并不是说付费墙要做得很容易跳过。RevenueCat 2026 年的报告统计了超过 115,000 款应用：到第 35 天，硬付费墙的转化率大约是免费增值模式的 5 倍（约 10.7% 对 2.1%）；一年之后，两者的订阅留存率却几乎一样。所以我会让用户免费体验 1 次成功，在第二次之前设一道真正的付费墙。

默认选中年付方案。同一份报告显示，年付的续订率约为 83%，月付约 39%，周付约 19%。我仍然会在旁边展示一个周付方案，主要是为了让年付价格看起来是显而易见的选择。

起步可以先设 3 天试用，并尽早测试更长的试用期。目前近 50% 的应用都采用短于 4 天的试用；但最长的那档（17 天及以上）转化为付费的比例约为 42%，短试用则约为 25%。你的应用情况未必相同，这正是要用 Superwall 实测的原因。

无论试用期多长，都要在按钮正上方清晰展示时间线：今天解锁全部功能；第 2 天我们会提醒你；第 3 天除非取消，否则正式计费。而且到时候真把这条提醒发出去。

这听起来似乎在劝人别掏钱，但我们大多数人都有过这种经历：刚开完免费试用，30 秒就切到设置里取消订阅，生怕自己忘了。透明的时间线能打消这种顾虑，还能避开最气人的那类 1 星差评：「连提醒都没发就直接扣钱」。

盯紧每位年付订阅者的第一个月。约有 1/3 的年付退订发生在首月，而取消年付的人里，95% 不会再回来。所以付费后的头几周，正是应用必须证明自身价值的窗口期。很适合在此时发一条贴心提醒、推一个新功能，或者展示一句简短的「看看你目前已经完成了什么」。

对于确实流失的用户，记得在 App Store Connect 里开启赢回优惠。只要设置一次，Apple 就会在商店页面和应用内自动向老订阅者展示折扣。

另外，尽可能把 AI 留在端侧运行。这些功能运行起来不花你一分钱，这有助于一个小应用从第一位订阅者身上就开始赚钱。

## 6. 增长 Agent：让它增长

上线一年后，一款典型的新订阅应用月收入只有约 72 美元。这一部分内容，决定的就是你停留在 72 美元，还是做成一门真正的生意。我没法直接告诉你哪个渠道一定管用，因为每款应用都不同，但我可以告诉你我会怎么找出来。

### 找到内容形式契合

大家都听过产品市场契合。我认为消费类应用还需要第二种契合，我称之为内容形式契合（content format fit）。

它的意思是，你找到了 1 种展示产品的路子，而且屡试不爽。检验标准很简单：你能不能把这套模板交给别人，让对方按自己的方式再做一条，结果照样有效。

![示意图「Find one format that works, then hand it to other people」（找到一种有效的形式，然后交给其他人）：Find outliers（找出异常值，every Monday，每周一）→ Test 3 hooks a day（每天测试 3 个开头钩子，most will miss，大多数不会成功）→ It works 3 times（连续有效 3 次，people ask for the app，人们询问这款应用）→ Hand it to creators（交给创作者，fresh accounts，新账号）→ Boost the winners（推广胜出的内容，ads come last，广告放在最后）；若未成功，则回到找出异常值，keep going until one works（一直继续，直到有一种有效）。](../../assets/images/one-person-ios-app-company-with-ai-agents/08-content-format.jpg)

Victor Guo（@victorgu0）在 Composio 负责创作者项目，累计斩获 20 亿次观看，他在 @startupideaspod 上把这一点讲得比我透彻多了。

![嵌入帖子中播客视频的截图：Greg Isenberg 戴着眼镜、身穿白 T 恤，坐在书架前对着麦克风讲话。](../../assets/images/one-person-ios-app-company-with-ai-agents/10-victor-podcast-video-thumb.jpg)

视频：[在 X 上观看原视频（约 48 分钟）](https://x.com/gregisenberg/status/2130059439503724777)

他把社交媒体看作供需关系：细分领域是行业，内容形式才是市场。所以你真正的对手，是采用同一形式的所有其他视频，比如所有「我离不开的 3 款应用」图文幻灯片。真正的机会在于：用户显然爱看、但还没多少账号在做的形式。

挖掘这种形式的方法是找爆款异常值。一个 10,000,000 粉丝的大号发一条 1,000,000 观看的视频说明不了什么；但一个只有 1,000 粉丝的小号拿到 1,000,000 观看，说明是内容形式本身立了功。

所以每周一，去拉取你所在细分领域的热门视频。Apify 有现成的 TikTok 抓取工具，而且支持 MCP 服务器，可以直接让 Agent 替你跑。

提示词：

```text
Use Apify's TikTok scraper to collect about 100 videos for [niche keywords] posted in the last 7 days. Check each post date yourself, because the search filter isn't always applied.

For each video get the views, likes, saves, shares and caption, plus the account's follower count. Look up the profile if the follower count is missing.

Find the outliers, meaning videos with far more views than the account has followers.

Group them by format and tell me which formats show up more than once from small accounts.

For each format, describe the first frame, the first 3 seconds and why you think it held people.

Then write 10 hooks for our app in those formats, each built on 1 complaint from complaints.md.

Write them the way a person texts a friend.
```

```caption
使用 Apify 的 TikTok 抓取工具，收集 [niche keywords] 在过去 7 天内发布的约 100 条视频。自己核对每条的发布日期，因为搜索筛选条件并不总是生效。

对每条视频，获取播放量、点赞数、收藏数、分享数和文案，以及该账号的粉丝数。如果缺少粉丝数，就去查看主页。

找出异常值，也就是播放量远高于账号粉丝数的视频。

按形式对它们分组，告诉我哪些形式在小账号中出现了不止一次。

对每种形式，描述第一帧、开头 3 秒，以及你认为它为什么能留住观众。

然后用这些形式为我们的应用写 10 个开头钩子，每个都基于 complaints.md 中的 1 个抱怨。

写得像一个人给朋友发短信那样。
```

接着把筛选出来的形式挨个测一遍，选择其实很多。第 2 部分里的 3 张图文幻灯片成本最低；你也可以做配音录屏、真人出镜反应视频，或者左右对比（老办法要点 6 次，你的只要 2 次）。直接念出真实差评再展示解决方案，对某些应用有效；朴素的「我被烦到了所以自己做了个应用」同样有效。在敲定账号定位之前，我会全都试一遍。

这里我很推荐 80/20 法则：大约 80% 的内容沿用细分领域里已被验证的形式，20% 用来做自己的新实验。如果每条都追求原创，摸清爆款规律的时间会拉长很多。

如果精力允许，每天发 3 条。Scratch AI 团队曾经靠几个账号，每天手动发 10 到 20 组图文幻灯片。绝大多数内容都会石沉大海，这很正常。

判断有没有达到契合，我看这几点：同一形式连续 3 次有效、评论区有人问这是什么应用，且发布当天的新增试用数随之上涨。如果空有播放量却不涨试用，说明你找到的是有娱乐性、却卖不动你应用的东西，那就继续找。

建个文件来追踪成绩。我会把它命名为 formats.md，让 Agent 每天更新开头钩子、内容形式、播放量、收藏数和安装数。一个月下来，你手里就会有一份关于什么对你的应用特别有效的记录，这是任何课程都给不了你的。

还有，第一秒千万别露应用名称和标志。先亮出痛点或结果，用户要是感兴趣，自然会问。

### 把形式交给创作者

一旦某种形式跑通了，我就不会再亲力亲为，而是让别人去做一模一样的那条视频。

找 10 位已经在你所在细分领域活跃的小创作者，每人给一份不高的月度底薪，再按每 100,000 次观看发放奖金，并要求他们每人新开一个只发你这款应用内容的账号。

我知道「开新号」听着有点反直觉。但 Victor 在 Composio 的团队就是靠这招，6 个月内撬动了超过 350,000,000 次观看：100 多位创作者共发布 20,000 多条视频，折合每 1,000 次观看成本仅约 1 美元。他们的创作者用全新账号每天发 1 到 3 条，每条报酬从 30 美元起，一旦爆火最高可达 2,500 美元。

他的解释是：大多数创作者多数时候都在哑火。哪怕每个人每 10 条里只有 1 条能火，100 个人凑在一起，依然能在同一形式上为你打出 10 条爆款。

这事根本不需要找名人。据报道，AI 笔记应用 Coconote 没投一分钱付费广告，光靠大约 30 位普通人帮他们发内容，4 个月就做到了年收入 1,000,000 美元。

开拍之前，我会把几件事写进协议里：奖金必须以对方后台截图核实的观看量为准；设置月度封顶，防止某条意外爆火的视频在观众转化付费前就把你账上的钱烧空；提前拿到把这些视频投作广告的授权，后面马上用得上。

为了防止创作者疲惫，可以让他们先拍 1 段干净的 15 秒产品演示主体，再补拍 6 到 8 个不同的 3 秒开头拼在前面。这样 1 次拍摄就能产出 8 条视频，而开头本身也正是你最需要测试的变量。

AI 演员留到最后再用。等真人把某个开头钩子验证跑通后，Arcads 和 HeyGen 就能把爆款脚本裂变成 50 个不同面孔、不同语言的版本，效果很好。但我不会一开始就用它们，否则放大的只是未经验证的脚本。所有内容的跨账号排期发布，都可以交给 Postiz。

逼真的 AI 视频要按 TikTok 要求做好标识，付费合作的内容也要让创作者标注清楚。账号一旦被封，上面的所有视频都会付诸东流。

### 为他们准备好 App Store 页面

每条视频最终都会把用户引向同一个地方：他们刷到应用，打开 App Store，输入名字（或者差不多的词）。当然也有人没看过视频，只是直接搜自己需要的功能。

所以商店页面背负着 2 项任务：一是有人搜索时能排出来，二是让他们点击「获取」。

能否搜到，要回到第 1 部分。你已经找到了赚钱品类里容易排上去的关键词，把最好的放进标题，次好的放进副标题，其余填进关键词字段。不要在其中任何一个里放另一款应用的名字，Apple 会将此视为抄袭，可能导致拒审。

能否转化，关键看截图。用户通常扫一眼前 2 到 3 张截图就做决定了，很少会去读文字简介。

这里再一次派上 complaints.md 的用场。每张截图用大号字体、寥寥数语，直接回应 1 个抱怨。

「没有广告。」

「可离线使用。」

「随时取消。」

浏览你页面的人，很可能刚从那款让人糟心的竞品退出来。连看 3 张截图，每一张都正中他之前的痛点。你甚至不需要提那款竞品的名字。

这些截图也不用你手动做。fastlane 旗下的 snapshot 能自动在各种尺寸的设备上打开应用并截图，frameit 则负责套上设备外壳并在上方加上标题。让 Agent 一次性配好，往后再出新截图只需 1 条命令。

```text
“Set up fastlane snapshot and frameit for this project.
Take screenshots of these 5 screens on every required device size.
Use these headlines, 1 per screenshot, each answering a complaint from complaints.md: [list].
Then translate the headlines, the subtitle, the description and the keywords into these 10 languages: [list].
Flag any translation you're unsure about so I can have a native speaker check it.”
```

```caption
「为这个项目设置 fastlane snapshot 和 frameit。
在每种必需的设备尺寸上，截取这 5 个界面的截图。
使用这些标题，每张截图 1 个，每个都回应 complaints.md 中的一个抱怨：[list]。
然后把标题、副标题、描述和关键词翻译成这 10 种语言：[list]。
标出任何你不确定的翻译，以便我请母语人士核对。」
```

我会尽早推进本地化，覆盖约 10 种语言。过去这是个大工程，现在只需 1 条提示词。每种语言都是另一组你能出现其中的搜索，而那里竞争的应用要少得多。

接着测试页面转化。Apple 提供的「产品页面优化」功能，会把不同版本的图标和截图随机展示给访客，并告诉你哪一版下载率更高。一次只跑 1 个测试，并从第一张截图开始。

此外，还有 2 个 App Store 功能非常值得用起来。

美区 App Store 会从 10 个不同的语言栏位抓取关键词。除了美式英语，还包括墨西哥西班牙语、法语、巴西葡萄牙语、韩语、俄语、阿拉伯语、越南语以及简繁中文。每个栏位都有独立的标题、副标题和关键词字段，因此填满全部栏位的应用，在美区搜索里的曝光空间大约是只填英语的应用的 10 倍。

如果使用它，有 2 条规则：关键词不会跨栏位组合，所以属于同一短语的词必须放在同一栏位里；另外，在美国将手机系统设为西班牙语的用户会直接看到西班牙语页面，因此主流大语种要认真撰写，关键词堆砌则留给美国当地极少人使用的语种。

另一个功能是自定义产品页面。Apple 允许你最多创建 70 个额外版本的商店页面，各配独立截图。以前它多用于广告投放，但从去年起，你也可以为每个页面绑定关键词，用户搜对应词时就会看到那一版页面。

把这招和 complaints.md 结合起来：搜「scanner no ads」（扫描 无广告）的人，会落到首图写着「没有广告」的页面；搜「offline scanner」（离线扫描）的人，则会看到首图写着「可离线使用」的页面。明明是同一款应用，每个人看到的却都精准击中了自己的痛点。

最后一块拼图是评分，它对这两项任务都很重要。和付费墙一样，挑用户刚完成一次成功操作时再弹评分请求，切忌在报错后或操作半途打扰。无论你怎么调用，Apple 每年对同一用户最多只弹 3 次评分窗口，所以务必把机会留给他们最满意的那一刻。

别忘了，你要取代的那款竞品评分还不到 3.5。如果搜索结果里你的应用就紧挨着它，评分却是 4.7，光凭这一点就能截走大批用户。

### 把钱投在已经奏效的东西上

在一条视频靠自己胜出之前，我不会花钱投广告。

当有一条胜出时，就使用 TikTok Spark Ads。拿到创作者给的授权码，就能直接以对方账号的名义把原视频投作广告，所有点赞和评论都会沉淀回原帖。

付费投放也是 Agent 团队大显身手的地方。头部手游工作室每月要测 3,000 到 5,000 条视频广告，背后养着整栋楼的人；而 heyyyy 靠 3 个人每月就能上线约 3,000 条，因为有一个 Agent 部门负责撰写、制作和测试这些广告。

起步时再回到 Meta Ad Library，把竞品和相邻品类的广告拉下来交给 Agent 分析。

```text
“Here are 40 ads from apps in and around our category, saved from the Meta Ad Library.
Tell me why each one works: the first second, the promise, who it's talking to.
Then act as a panel of 5 judges who are our customer. Our customer is [describe 1 real person from complaints.md].
Write 20 new ad ideas for our app, have the panel score each one, and give me the top 5 with the reasons.”
```

```caption
「这里有 40 条来自我们类别内外应用的广告，是从 Meta Ad Library 保存下来的。
告诉我每一条为什么有效：第一秒、承诺的内容、它在对谁说话。
然后扮演一个由 5 位评委组成的小组，他们就是我们的客户。我们的客户是 [describe 1 real person from complaints.md]。
为我们的应用写 20 个新的广告创意，让评委小组给每个打分，并给我前 5 名及理由。」
```

第一批素材往往很烂。先用小预算投出去，把哪条有效、为什么有效反馈给 Agent，后面的产出就会越做越好。

到了这个阶段，我还会补上几项配置：给每位创作者分配专属的 Apple 优惠码，精准追踪谁带来了付费用户（往往和播放量最高的那位不是同一人）；针对竞品词单开一个小预算的 Apple Ads 系列，并把这个广告指向回应那款应用最大抱怨的自定义产品页面；等你每月开始花真金白银时，接入 AppsFlyer 来归因每笔安装究竟来自哪条视频。

### 从网页建一个入口

最后一步是搭建网页端测验。用 Framer 做个简短问卷，问 3 到 4 个关于用户痛点的问题，给出对应结果，然后直接在网页上引导订阅，再把已经完成付费的用户导流回应用里。

测验能做到 App Store 页面做不到的用户预热。况且在美国，通过自家网站卖出的订阅只需付刷卡手续费，而应用内购要被 Apple 抽走 15% 到 30%。由于相关政策仍在变动，我会把省下的抽成当作额外红利，同时依然在应用内保留同样的订阅选项，以符合 Apple 的常规要求。

## 上线之后：把 Agent 团队变成部门

第 6 部分里的所有活儿，全压在 1 个人身上实在太重了：每周一抓取视频、每天写开头钩子、回复评论、盯着数据、更新截图。很多独立应用就是卡在了这里，因为创始人精力耗尽了。

这一块我会直接借鉴 Kenshi 团队的做法。heyyyy 只靠 3 个人，配合 9 个 Agent 部门就能运转起来：一个做客服，一个盯产品数据，一个每月制作并测试约 3,000 条广告；其余的分别负责品控、营销活动、创作者管理、SEO 与 App Store 搜索，以及监控 AI 模型成本；第九个部门只有 1 项职责，就是搭建新部门。它们全部驻扎在 Slack 里，各占一个频道，团队像跟同事聊天一样给它们发消息。模型调用每天耗费约 1,700 美元，但在他们看来，这相当于买到了将近 60 个人的产能。

每个部门都包含 5 个要素：写明工作指令的 skills、记忆系统、基于反馈自我改进的机制、量身挑选的模型（有的擅长写作，有的擅长代码），以及一套能自动触发任务的日程表。

记忆系统是我最舍得花心思打磨的部分，没有记忆，部门就无从进步。把它存成纯文本文件，分成 3 类：每次都会加载的「事实」、记录历史动作的「日志」，以及沉淀每次踩坑与复盘的「经验教训」。你不用从零造轮子，可以让 Agent 去参考 Garry Tan 开源的记忆项目 gbrain，看看有哪些设计值得借鉴。

给所有部门配 1 份共享记忆，它们就能互通有无。比如内容部门写开头钩子前，可以先翻看客服部门收集到的用户原话。当然，它们偶尔也会因为引用了不同数据源而意见冲突，这时就得由你来拍板以哪个来源为准。

你不需要一次建 9 个。上线之后，侦察员、研究员、构建者和测试者基本就闲下来了，所以对于一个新应用，我会保留 3 个部门持续运转。

一个负责阅读客户说的所有话。每天早上拉取最新的 App Store 评论、TestFlight 反馈和崩溃报告，把新内容加进 complaints.md，并拟好回复草稿等你批准。

一个是内容部门。每周一运行抓取，每天写好开头钩子、做好图文幻灯片，再根据前一天帖子的表现更新 formats.md。

还有一个是商店部门。负责监控关键词排名、提出新截图和自定义产品页面的建议，并把每次发版都准备妥当，你只需要点一下提交。

下面是我用来创建每个部门的提示词。它会先采访你，因为很多时候，在别人发问之前，你其实并没想清楚自己到底要什么。

```text
“I want to create a new agent department for my app. Interview me first, 1 question at a time, until you can write its spec. Cover:

1. Its mission, in 1 sentence.
2. What it's responsible for, and what it should leave alone.
3. The specific tasks it does.
4. Where its information comes from, and which source wins when 2 disagree.
5. The tools it needs.
6. How it makes decisions.
7. Its guardrails: what it can do alone, and what has to be a draft for me.
8. What it does on a schedule.
9. How we'll know it's doing a good job, and how it learns from my feedback.

Then write the spec, create a memory folder with 3 files (facts, logbook, lessons), and run its first task as a draft.”
```

```caption
「我想为我的应用创建一个新的 Agent 部门。先采访我，一次问 1 个问题，直到你能写出它的说明。涵盖：

1. 它的使命，用 1 句话说明。
2. 它负责什么，以及什么应该不去碰。
3. 它要做的具体任务。
4. 它的信息从哪里来，以及当 2 个来源不一致时以哪个为准。
5. 它需要的工具。
6. 它如何做决定。
7. 它的护栏：哪些事它可以独自做，哪些事必须先作为草稿交给我。
8. 它按日程要做的事。
9. 我们如何知道它做得好，以及它如何从我的反馈中学习。

然后写出说明，创建一个包含 3 个文件（事实、日志、经验教训）的记忆文件夹，并以草稿形式运行它的第一项任务。」
```

做好心理准备，最初的产出肯定不理想。解决之道是像带新人一样，在反馈里说清楚「错在哪」以及「背后的原则是什么」。在 heyyyy 团队，一般要磨合大约 6 轮才能拿到勉强及格的产出，大约 20 轮之后，一个部门在它的细分工作上才会比他们自己做得更好。

起步时每一步都由你把关，等部门逐渐赢得信任，再逐项放权。但凡涉及对外发布或花钱的操作，我始终会保留人工审批。

如果是单人运营，一天的节奏大概是这样的：早上花 20 分钟过一遍 3 个部门连夜准备好的草稿，该批的批，该改的改，并顺手告诉它们原因。剩下的时间，全部用来做它们替代不了的事：和客户聊天，以及决定这款产品最终要变成什么样。

![示意图「After launch, three departments keep working」（上线后，三个部门持续工作）：Customers（客户：reviews, feedback, crashes，评论、反馈、崩溃）、Content（内容：hooks, slideshows, results，开头钩子、幻灯片、结果）和 Store（商店：keywords, screenshots, releases，关键词、截图、发版）指向 You（你：20 minutes each morning，每天早上 20 分钟），标注 drafts in, feedback out（草稿进来，反馈出去）；你指向 Memory（记忆：facts, logbook, lessons，事实、日志、经验教训），记忆再回指三个部门，标注 the next run starts from what it learned（下一次运行从它学到的东西开始）。](../../assets/images/one-person-ios-app-company-with-ai-agents/09-departments.jpg)

你显然不会每天烧 1,700 美元，哈哈。先从你手头已经在付的订阅用起来就行。

Agent 本质上是放大器。它们非常擅长执行既定打法并日复一日微调优化，但它们仍然需要一个有品味、对在哪里取胜有自己看法的人。

## 开始

如果你想找 1 个最直接的起点，就在一个空文件夹里，把下面这段粘贴进 Claude、ChatGPT 或 Gemini。贴之前把这篇指南全文附在上面，效果最好。

```text
“I want to find, build and grow an iOS app. I'm not an engineer. Act as my partner and take me through these steps 1 at a time. Don't move to the next step until I say so.

0. Setup: check that Xcode's MCP bridge, XcodeBuildMCP and Maestro are connected, and that the SwiftUI Pro skill is installed. Give me the exact command for anything missing. Create AGENTS.md and an agents/ folder with 1 brief per job: scout, researcher, builder, tester, pricing, growth.

1. Find: ask whether I'm starting from an idea (I'll bring one from ideabrowser.com or a similar website) or from an existing app (tell me what to export from Appfigures or Sensor Tower). Shortlist options with real revenue, a rating under 3.5 and no update in 6 months. Tell me which one is probably a trap.

2. Validate: pull reviews for the top apps from the US, UK, Canada and Australia. Cluster the 1 and 2 star reviews into the top 5 complaints with real quotes, note what's missing from the 3 star ones, and save it all to complaints.md. Then draft 5 3 slide TikTok slideshows so I can test the hook before we build. Tell me honestly if the idea is too weak.

3. Build: one screen at a time, in SwiftUI with Apple's standard controls, each screen answering 1 complaint. Use Apple's on device model where it helps, with a fallback for older phones. Add App Intents and an import from the app people are leaving. After every change, run it in the simulator, look at the screenshot, and ask how to make it simpler.

4. Test: one Maestro flow per complaint, on the smallest and largest iPhone. Audit the project for the usual App Review rejections. Help me invite 20 testers.

5. Monetize: annual plan as the default, a paywall right after the first win, and a trial timeline with a reminder the day before billing.

6. Grow: every Monday, find this week's outlier videos in our niche and write 10 hooks from complaints.md. Track every post in formats.md until one format works three times in a row, then write the brief I'd give creators. Also write the App Store page with one screenshot per complaint, fill in the extra US language slots, and propose three custom product pages tied to our keywords.

7. After launch: interview me to set up three agent departments (customers, content, store), each with its own memory folder.

At every step, tell me what you did, what you're unsure about, and what you need from me. Never use another app's name, design or branding. Never delete files, spend money or submit anything to Apple without asking.

Start with step 0.”
```

```caption
「我想找到、构建并发展一款 iOS 应用。我不是工程师。请做我的搭档，一次 1 步地带我完成这些步骤。在我说可以之前，不要进入下一步。

0. 设置：检查 Xcode 的 MCP 桥接、XcodeBuildMCP 和 Maestro 是否已连接，以及是否已安装 SwiftUI Pro skill。对任何缺失的部分，给我确切的命令。创建 AGENTS.md 和一个 agents/ 文件夹，每项工作一份说明：scout、researcher、builder、tester、pricing、growth。

1. 寻找：问我是从一个想法开始（我会从 ideabrowser.com 或类似网站带来一个），还是从一款现有应用开始（告诉我要从 Appfigures 或 Sensor Tower 导出什么）。列出有真实收入、评分低于 3.5 且 6 个月没有更新的候选。告诉我哪一个很可能是陷阱。

2. 验证：从美国、英国、加拿大和澳大利亚抓取头部应用的评论。把 1 星和 2 星评论聚类成前 5 个抱怨，附上真实引用，记下 3 星评论中提到的缺失之处，并把这一切保存到 complaints.md。然后起草 5 组 3 张的 TikTok 幻灯片，让我在构建之前测试开头钩子。如果这个想法太弱，请如实告诉我。

3. 构建：一次一个界面，用 SwiftUI 和 Apple 的标准控件，每个界面回应 1 个抱怨。在有帮助的地方使用 Apple 的端侧模型，并为旧款手机提供后备方案。添加 App Intents，以及从人们要离开的应用导入的功能。每次修改后，在模拟器中运行，查看截图，并问问怎样才能让它更简单。

4. 测试：每个抱怨一个 Maestro flow，在最小和最大的 iPhone 上运行。审核项目中常见的 App Review 拒审原因。帮我邀请 20 位测试者。

5. 变现：年付方案作为默认，在第一次成功之后立刻出现付费墙，以及带有扣费前一天提醒的试用时间线。

6. 增长：每周一，找出本周我们细分领域中的异常值视频，并根据 complaints.md 写 10 个开头钩子。在 formats.md 中追踪每一条帖子，直到某种形式连续三次有效，然后写出我会交给创作者的说明。同时写好 App Store 页面，每个抱怨一张截图，填好美国区额外的语言栏位，并提出三个与我们关键词绑定的自定义产品页面。

7. 上线之后：采访我，建立三个 Agent 部门（客户、内容、商店），每个都有自己的记忆文件夹。

在每一步，告诉我你做了什么、你对什么不确定，以及你需要我提供什么。绝不要使用另一款应用的名称、设计或品牌。未经询问，绝不要删除文件、花钱或向 Apple 提交任何内容。

从第 0 步开始。」
```

## 临别之前

文章开头我说，一人应用公司的时代已经来了，我确实这么相信。不过我也想坦诚聊聊，这句话真正意味着什么。

我们中很多人或许做不出 8000 万美元的应用。做到这个体量的团队，之前已经有十多年的手游积累，Agent 放大的其实是他们原本就精通的能力。

我写这篇指南，是因为总看到那样的数字，却看不到背后的配置。现在你已经看到了整套配置，它其实平平无奇：无非就是一个文件夹、六份说明，外加一个装满用户抱怨的文件。

真正发生质变的，是试错的成本降到了多低。不久前，验证一个想法行不行得通，往往要搭上几个月时间和一个开发者；现在只需几个周末，外加一份你本来就在付的订阅。一年里哪怕连错五次，你依然有底气迎来第六次。

何况，好结果未必非得惊天动地。两千名用户每人每年付五十美元，在 Apple 抽成前就是十万美元，而这来自一款你用几个 Agent 加上每天早上二十分钟就能打理好的应用。在我看来，这是一门相当不错的生意，而且现在有更多人能做到。

Agent 可以帮你读评论、写代码、每天发三条视频；但挑出一个你在乎的问题，并示范给它们看「好的作品长什么样」，依然得靠你来做。反正我觉得，这才是整件事里最有趣的部分。

欢迎来到 iOS 应用的黄金时代，因为如今人人都能做出自己的应用。

你可以说我疯了，但我觉得假期里折腾这件事特别值。

祝你玩得开心。

我为你加油，

Greg Isenberg
