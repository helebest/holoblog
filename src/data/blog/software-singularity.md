---
title: 我们正在进入软件奇点
pubDatetime: 2026-12-21T00:00:00+08:00
author: Boris Cherny
sourceType: translation
translationOf: https://borischerny.com/ai/2026/12/21/software-singularity.html
tags:
  - 工程实践
  - 译文
description: 翻译转载 Boris Cherny 原文：从机器码、高级语言到用提示词让 AI 生成代码，软件编程的「摩擦」一再下降一个数量级，开发速度随之加快。作者提出，我们正在进入软件奇点，即构建软件比规划软件更快的那个时刻，而接下来会发生什么，取决于我们所有人。
ogImage: ../../assets/images/software-singularity/01-dots.png
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[We are entering the software singularity](https://borischerny.com/ai/2026/12/21/software-singularity.html)，作者 Boris Cherny，原文发布于 2026 年 12 月 21 日。

---

1948 年，软件时代开始了。从机器码起步，我们开始把虚拟指令加载进计算机内存来编程，而不再像此前几十年那样使用实体的打孔卡和开关。随后，我们构建了第一批高级语言，它们在此后几十年间日趋成熟：从 COBOL 到 Prolog，再到 Python、Haskell、Java，以及介于其间的每一个语言家族。如今，我们写下提示词，由模型据此生成源代码。

如果[按语言绘制出程序全貌](https://claude.ai/code/cshk_01VZTty4Yxz4ZChr33PmboDWT8MSEt2pkYuJSayKAV7jby)，就能比较随着时间推移，表示同一个程序需要多少代码。横轴表示该语言问世的年份。

![散点图：纵轴为「Characters per program (log scale)」（每个程序的字符数，对数刻度），横轴为「Year」（年份），从 1950 年到 2020 年代。每个点代表一个程序，按语言聚成一列，标注了 Machine code（机器码）、Assembly（汇编）、ALGOL 60、COBOL-60、Simula 67、LISP 1.5、Forth、APL、Prolog、Pascal、Scheme、C、FORTRAN 77、ML、Smalltalk-80、Haskell、Ada 83、C++、Erlang、Perl、JavaScript、Java、Ruby、Python、Go、Rust 等语言。随着语言越来越高级，每个程序所需的字符数总体呈下降趋势；最右侧橙色的一列标注为 Prompting（提示词），集中在 2020 年代中期，多数落在几十到几千个字符之间。](../../assets/images/software-singularity/01-dots.png)

这是我所说的<em>摩擦</em>（经济学家或许会称之为<em>交易成本</em>）的一个并不完美的替代指标：即人的意图与机器执行之间的额外开销。从这个角度看，软件编程可以分为三个截然不同的时代：

1. 机器码与汇编（1948–1957）
2. 高级语言（1957–2024）
3. 向 AI 发出提示（2024 年至今）

高级语言比计算机硬件的 0 和 1 更接近英语。与汇编相比，把一个程序从构想化为现实所需的摩擦下降了一个数量级：不仅构建可运行软件所需的按键次数更少，所需的专门教育和领域专业知识也更少。通过把一部分繁重的工作交给编译器，程序员的效率提高了。与此同时，更高层次的抽象也让更多人得以进入这个领域。这增加了对程序员的需求，使世界上的软件总量迅速膨胀，进而让人们更容易把软件当作解决方案，去应对范围广得多的问题。在大半个世纪里，软件从一门聚焦于政府和科研的小众技术，发展成为支撑现代生活大部分运转的技术，涵盖交通、金融、医疗、商业和娱乐。然而，绝大多数本可以用软件解决的问题却并未得到解决，因为世界上的程序员仍然相对稀少。很多时候，成本实在太高，得不偿失。

![插图，标题为「People who can write software」（会写软件的人）。左上方是一个很小的灰色星球，标注「1,200 people，Machine code and assembly, 1955」（1,200 人，机器码与汇编，1955 年）；右上方是一个较大的灰色星球，标注「47 million people，High-level languages, 2025」（4,700 万人，高级语言，2025 年）；下方是一颗巨大的橙色星球的弧形边缘，占据画面下半部分，标注「8.3 billion people，Prompting, potentially」（83 亿人，提示词，潜在）。](../../assets/images/software-singularity/02-planets.png)

几年前，随着大语言模型变得足够强大，使我们能够通过提示词而非亲手编写源代码来创建程序，摩擦开始<em>再次</em>下降，又降低了一个数量级。这一摩擦仍在持续下降：如今写出一个程序所需的提示词，比一年前更少了。以熟练人类所需的时间来衡量，模型能够独立完成的任务长度，在 2025 年 3 月[约为五十分钟](https://arxiv.org/html/2503.14499v1)，如今则[大约为三十到四十小时](https://metr.org/blog/2026-11-20-q4-2026-capability-update/)，而且在实践中往往还要长得多。我们从硬件一路走到机器码、高级语言、智能体，再到[管理智能体的智能体](https://code.claude.com/docs/en/claude-projects)。

模型越来越擅长写代码，因此在整个行业中，它们所写代码的占比也越来越高。2025 年 2 月 Claude Code 发布时，在 Anthropic 合并的代码中，Claude 编写的只占个位数百分比中偏低的比例。十五个月后，这一比例超过了 80%。如今已接近 [100%](https://www.youtube.com/watch?v=Ghu6Od2nCuA)，而我已经一年多没有亲手写过一行代码了。在 Google，AI 编写的新代码占比在大约一年半里[增至原来的三倍，达到四分之三](https://www.semafor.com/article/04/24/2026/google-ceo-says-75-of-companys-new-code-is-ai-generated)。大语言模型编写越来越多的代码，已[日益](https://techcrunch.com/2026/02/12/spotify-says-its-best-developers-havent-written-a-line-of-code-since-december-thanks-to-ai/)[普遍](https://www.fool.com/earnings/call-transcripts/2026/05/05/shopify-shop-q1-2026-earnings-transcript/)地出现在[整个](https://techcrunch.com/2026/05/08/airbnb-says-ai-now-writes-60-of-its-new-code/)[行业](https://cointelegraph.com/news/over-95-of-coinbases-code-is-now-written-with-ai)[之中](https://www.carscoops.com/2026/04/gm-ai-autonomy-code/)。

随着编写代码的摩擦下降，软件开发的速度也随之加快。在 Anthropic，一名产品工程师如今的产出，相当于几年前 [10-100](https://www.sec.gov/Archives/edgar/data/2130357/000162828026068676/anthropicpbc-sx1ax1.htm#:~:text=the%20preceding%20quarter.-,Operating,-Efficiency) 名工程师的产出，而且产出增速本身也在加快（这并不是说[模型研究](https://www.anthropic.com/institute/recursive-self-improvement)在加速，而是指我们为自己和客户构建的产品的开发速度）。尽管我们产出了更多代码，上线后的缺陷却[大幅减少](https://claude.dev/blog/solving-code-review-at-anthropic/)，可靠性和性能也随之提升。过去一年，我们中的许多人已经不再手动编写、调试和优化代码；我们也越来越多地将代码交付至生产环境的流程自动化。Claude Code 是用 Claude 写成的，我们用于把代码发布到生产环境的工具也是如此。

走到这一步并非一帆风顺。3 月，我曾上线过一个 bug，让 [Claude 变得健忘](https://www.anthropic.com/engineering/april-23-postmortem)长达两周；这项改动通过了我们所有的人工和自动化检查。事后，我们在完整呈现全部代码的情况下重新进行了那次评审，Opus 4.6 仍然漏掉了它，而十周后发布的 Opus 4.7 则发现了它。在从高级语言走向提示词的路上，我经历过许多这样的错误；每一次失败都是一个测试用例，我会仔细审视、反复迭代，并将解决方案自动化，以防重蹈覆辙。

![插画：四个人形剪影并排站立，各自头顶长出一棵树，树枝末端结着圆点状的果实，从左到右树越来越大、果实越来越多。依次标注为「Speech，Prehistory」（语言，史前时期）、「Printing press，c. 1450」（印刷机，约 1450 年）、「Software，1948」（软件，1948 年）和「AI，2024」（AI，2024 年）。](../../assets/images/software-singularity/03-leverage.png)

产品开发的加速，部分源于我们反复识别并消除各个环节的瓶颈，涉及[设计](https://claude.com/product/design)、[编码](https://claude.com/product/claude-code)、[权限提示](https://claude.com/resources/articles/auto-mode-default-in-claude-code)、[代码评审](https://claude.com/product/code-review)、[代码合并](https://code.claude.com/docs/en/approvals)、[安全审查](https://support.claude.com/en/articles/11932705-automated-security-reviews-in-claude-code)以及其他流程。由于我们的基础设施是用代码表达的，模型获得了双重杠杆：它既负责编写代码，又通过更好的基础设施，让把这些代码交付给用户的过程变得更快、成本更低。速度的提升在很大程度上也源于文化：在 Anthropic，个人被赋予自主权去试验新想法，提出并负责大型产品领域和业务线，在尽量少受不必要的繁文缛节和官僚流程束缚的情况下开展工作。因此，单个人的职责范围正在迅速扩大：往往只需一两名工程师，就能负责此前需要数十甚至数百名工程师才能承担的产品和功能。规模非常小的团队，有时只有一两个人，正在构建新的[编程语言](https://github.com/anthropics/rattle)、[浏览器](https://github.com/senko/swb)和[操作系统](https://omarchy.org/)（这些是我们整个行业构建过的最复杂的几类软件）。在越来越多的领域，我们不得不持续寻找更难的问题交给模型。

随着构建软件遇到的摩擦减少，完成工作所需的时间正急剧缩短。过去，我参与过以周、月和年来衡量的软件项目。大型新产品、重大的基础设施迁移和新系统，这些有时需要数百甚至数千名工程师花费许多年才能完成。如今，一个项目需要这么长时间的情况已经极为罕见。过去需要数百名工程师耗时几年的工作，如今只需寥寥数名工程师花上几个[月](https://www.anthropic.com/research/migrating-api-to-rust)。从想法到上线的距离仍在不断缩短。我在自己和同事的工作中亲眼目睹了这一点，也在与朋友、[客户](https://www.salesforce.com/news/stories/how-engineering-became-agentic/)和 [CTO](https://claude.com/office-hours) 的交谈中听到了这一点。

当然也有例外：一些大型基础设施项目仍需许多个月才能完成；涉及众多用户或需要多团队协同的重大产品变更，仍可能耗时良久。大多数情况下，进度放缓源于与非工程职能、其他团队和组织，或公司自身流程之间的协调造成的。在某些情况下，仍需投入大量人力来引导模型产出正确的代码、连贯的系统和可用的产品，这也是我自己在努力克服的难题，预计很快会因更先进的模型而得到改善。

![黑白插画：一个小人形剪影站在画面中央，周围是强烈的黑白光带，呈漩涡状向中心汇聚，中心是一片耀眼的白色光晕，仿佛正在逼近事件视界。](../../assets/images/software-singularity/04-inside.png)

前方变得越来越难以看清。我刚组建 Claude Code 团队时，我们会制定六个月的路线图，来规划产品的发展方向。我们的第一份路线图花了 4-6 个月才完成；下一份花了 2-3 个月；再下一份是一个月；此后，我们已经放弃了长期路线图规划，转而专注于改进迭代与明确下一步构建方向的<em>流程</em>。作为一个团队，我们设定一个目标，就共同的做法达成一致，然后把如何实现目标交给个人和子团队去决定。我越来越发现，构建软件所需的大部分工作已经不再是编码，而是<em>阐明</em>应当构建什么：产品问题、高层次的系统设计，以及验证假设的流程。一旦我们能把这些清楚地表述出来，便把执行交给 Claude 去构建，而我们则去构想下一个大想法。

我常常问自己，未来的软件会是什么样子。试想向 1950 年的程序员解释 Chromium，或向 20 世纪 70 年代的游戏开发者解释《侠盗猎车手》：由于抽象层次尚未积累到足够的高度，也由于创建软件是一个缓慢而繁琐的过程，当时很难想象这样的大规模应用，更不用说市场会需要更多的互联网应用和家用电子游戏了。我也会想到，该如何向我的祖父（他是六七十年代的一名程序员）解释，如今提示词如何让非工程师也能在转瞬之间写出自己想要的软件。随着我们沿着抽象的阶梯向上攀登，我们有了一种新的、更高层次的语言来表达代码，而事实证明，这种语言就是英语（或者日语、西班牙语……）！几十年前，这两个想法听起来无疑都是天方夜谭。那么十年之后，又会出现什么在今天的我们听来不可能的事情呢？

作为程序员，很容易陷入日常琐事之中；但退后一步看，过去几年已然标志着一次相变。一个小团队如今能够以快一个数量级的速度，完成多一个数量级的工作，去攻克那些最艰难的软件项目。而在过去，只要团队规模太小，或是缺乏相应的教育背景与经验，这些项目便遥不可及。前方变得越来越难以看清，因为等到我们能够想象出它时，我们便已可以直接将它构建出来。每一天，我都感到限制不再是代码，而是我自己想象下一步的能力。

我们正在进入软件奇点：也就是构建软件变得比规划软件更快的那个时刻。与 [Good](https://gwern.net/doc/ai/1966-good.pdf)、[Vinge](https://edoras.sdsu.edu/~vinge/misc/singularity.html)、[Kurzweil](https://www.thekurzweillibrary.com/images/SingularityisNear_Chapter1.pdf) 和 [Hanson](https://spectrum.ieee.org/economics-of-the-singularity) 所说的奇点相比，这是一个更为狭义的概念。它并不要求机器比我们更聪明，只要求它们将想法化为可运行软件的速度，快过我们决定下一步做什么的速度。而这，或许正是一场普遍意义上的奇点正在酝酿的第一个证据。

接下来会发生什么？这取决于我们所有人。
