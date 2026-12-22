---
title: 我们如何在 ChatGPT 中构建 Intelligent UI
pubDatetime: 2026-12-18T00:00:00+08:00
author: Andrew Chen 和 Ethan Kay（OpenAI 技术团队成员）
sourceType: translation
translationOf: https://openai.com/index/how-we-built-intelligent-ui/
tags:
  - 工程实践
  - 译文
description: 翻译转载 OpenAI 工程师 Andrew Chen 和 Ethan Kay 原文：为了让 ChatGPT 能为每个回答生成专属的用户界面，OpenAI 构建了 Intelligent UI。文章介绍了团队为何走出 Markdown，如何设计一种结合 Markdown、JSX 与 JavaScript 的新回答格式，以及服务端编译器、客户端运行时和平台原生渲染器如何协同工作，把模型输出变成原生界面。
ogImage: ../../assets/images/how-we-built-intelligent-ui/00-hero.png
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How we built Intelligent UI in ChatGPT](https://openai.com/index/how-we-built-intelligent-ui/)，作者 Andrew Chen 和 Ethan Kay（OpenAI 技术团队成员），原文发布于 2026 年 12 月 18 日。

---

<em>我们的新回答系统为 ChatGPT 配备了更丰富的视觉传达形式，从而为每个回答构建合适的界面。</em>

![原文页面顶部的标题区：浅色圆角卡片，左侧标注「RESPONSE SOURCE，03 BLOCKS」（回答源码，3 个代码块），列出 Markdown「# How we built」、JavaScript「const [ui, build] = useState()」和 JSX「<Heading state={ui} />」三个代码块；中间是大标题「How we built Intelligent UI in ChatGPT」，上方标注「December 18, 2026」「Engineering」，副标题为「Our new response system equips ChatGPT with richer visual communication formats to build the right interface for each answer.」，署名为「By Andrew Chen and Ethan Kay, Members of Technical Staff」。](../../assets/images/how-we-built-intelligent-ui/00-hero.png)

人们向 ChatGPT 提出的问题与交办的任务，几乎没有类型限制。自 ChatGPT 推出以来的四年里，我们的模型在回答问题和完成任务方面变得强大得多，而这些大多是以文本形式完成的。最终，回答格式本身成了限制模型发挥更大效用的瓶颈。例如，理解了某个艰深概念的模型，理应能画一张图让人豁然开朗；理解了你想做什么的模型，理应能打造一个工具帮你付诸行动。

为了让 ChatGPT 兼顾表达自由与聊天的速度和原生体验，我们构建了 Intelligent UI。这套系统让 ChatGPT 能够用专为当前回答设计的用户界面来作答。在这篇文章中，我们将介绍我们如何构建 Intelligent UI：引入一种表达力更强的新回答格式，同时决定用户看到什么以及如何与之交互。为了支持这种格式，我们在 ChatGPT 的回答技术栈中构建了新的服务端编译器、客户端运行时以及平台原生渲染器。这些改动构成了 ChatGPT 回答系统自最初上线以来规模最大的更新之一。

![交互式展示的截图：六张彩色卡片组成的网格，分别对应六个提问。「Why do star trails curve?」（为什么星轨是弯曲的？）配星轨插画；「Plot my last eight 5Ks.」（画出我最近八次 5 公里跑的成绩。）配跑道插画；「What changed in this draft?」（这份草稿改了什么？）配文档插画；「Scale my recipe from 3 bagels to 7.」（把我的食谱从 3 个贝果的量换算成 7 个。）配贝果插画；「When are we both awake?」（我们俩什么时候都醒着？）配两个时钟；「Teach me to clap three against two.」（教我拍手打出三对二的节奏。）配节奏图。底部标注「Made with ChatGPT」。](../../assets/images/how-we-built-intelligent-ui/01-answer-shapes.png)

<em>如今，ChatGPT 的回答可以呈现许多不同的形态。</em>

## 走出 Markdown

在 ChatGPT 最初的几年里，Markdown 作为默认回答格式表现出色。它让模型能以紧凑、节省 token 的方式排版文本，简洁的语法也便于我们随流式输出逐步渲染。此外，预训练数据中包含大量 Markdown，模型天生就熟悉它的写法。然而，Markdown 仅限于纯文本以及表格、标题等基础排版。我们早就希望让回答更具视觉性和交互性：即便模型给出的答案很出色，单靠文字有时也难以让人理解信息或将其付诸实用。为了突破纯文本的局限，我们最初尝试了两种在 Markdown 基础上进行扩展的熟悉方案：1）让模型直接编写 HTML；2）让模型配置并插入我们预先设计好的回答卡片。

内联 HTML 是顺理成章的第一步。模型原本就会写 HTML，而且在浏览器或移动端 WebView 中展示也很直接，无需为此重写产品代码。我们曾上线一个版本，允许模型直接在 ChatGPT 回答中编写内联 HTML，赋予它相当大的自由度，能针对特定请求生成可视化内容或交互体验。不过，HTML 存在两个关键局限，使其无法被广泛用作 ChatGPT 回答的默认格式：

1. <strong>HTML 生成速度慢。</strong>哪怕是一个简单的内联体验，也往往需要消耗大量 token 来描述布局、样式和行为。我们只把 HTML 留给这样一类请求：用户可以先启动任务，离开去做别的事，之后再回来查看结果。
2. <strong>在移动端，我们不得不在 WebView 中渲染 HTML。</strong>这带来了性能瓶颈，同时打开多个 WebView 时应用偶尔会崩溃；而且即便显示正常，它也像是硬生生嵌在对话里的网页，HTML 与 ChatGPT 其余部分之间的割裂感非常明显。

事实证明，HTML 非常适合一次性小应用、网站搭建乃至部分内联图示，但我们无法接受把它放在每个回答的必经路径上。它太慢，也太违和。

![对比表格：列为「Dimension」（维度）、「Markdown」、「Prebuilt card」（预制卡片）、「HTML / JS」和「Intelligent UI」；行为「Model expressivity」（模型表达力）、「Range of requests」（请求覆盖范围）、「Response speed」（回答速度）、「Platform-native rendering」（平台原生渲染）和「Streaming」（流式输出）。每个单元格用圆圈表示 Limited（有限，空心）、Partial（部分，半实心）或 Strong（强，实心）。Intelligent UI 一列在五个维度上全部为实心。底部标注「Made with ChatGPT」。](../../assets/images/how-we-built-intelligent-ui/02-format-tradeoffs.png)

<em>我们在 ChatGPT 中用过的每种回答格式，都有各自的取舍。</em>

预制回答卡片则代表了另一种权衡。由团队提前设计和构建每张卡片，限定其展示内容与外观。对于查天气、看股价走势等格式可预期的常见请求，回答卡片既快又美观：模型只需几个 token 传入参数，客户端就能渲染出精致的原生界面。然而，只要用户需求稍有变动，回答卡片的实用性就会大打折扣。例如，预制天气卡片只能展示单个地点的预报；如果用户想对比两座城市的天气，ChatGPT 虽然可以连放两张卡片，却无法将两份预报并排呈现以便比较。针对每一种新请求单独设计、构建和测试卡片显然不现实。用户每天向 ChatGPT 发送[数十亿条消息](https://openai.com/global-affairs/new-economic-analysis/)，其多样性和规模所需的界面形态，远远超出我们所能合理预见并预先构建的范围。哪怕我们真的把这些界面全部建好（或许借助智能体），模型仍需耗费额外精力去判断请求是否适合用卡片呈现，以及究竟该选用哪一张。

![对比截图：顶部是用户提问「Compare Sunday's weather in Seattle and Portland」（比较西雅图和波特兰周日的天气）。左侧「Before · Prebuilt answer cards」（之前：预制回答卡片）显示一句简短的回答「两座城市周日都很凉爽，波特兰比西雅图暖几度」，下面是西雅图和波特兰各自的预制天气卡片，包含温度、天气状况、未来几天的预报和温度曲线。右侧「After · Intelligent UI」（之后：Intelligent UI）给出一段更完整的回答，并生成了一个「Seattle vs. Portland」的并排对比界面，列出两地的温度、天气、最低气温、降雨概率和最佳日照时段，下方还有「Which city wins?」（哪座城市更胜一筹？）的结论列表和「My recommendation」（我的建议）。底部标注「Made with ChatGPT」。](../../assets/images/how-we-built-intelligent-ui/03-weather-before-after.png)

<em>对于同一个问题，ChatGPT 分别用预制卡片和 Intelligent UI 给出的回答。</em>

在用 Markdown、HTML 和回答卡片打造更丰富回答的探索中，我们对 ChatGPT 回答的期望变得愈发清晰：

1. <strong>HTML 的表达范围</strong>，以便为每个回答创建合适的界面。
2. <strong>回答卡片的精致程度</strong>，这样即使是我们从未预料到的界面，在每个平台上也会让人觉得它本来就属于 ChatGPT。
3. <strong>日常聊天的响应速度</strong>，以用户已经习惯的速度提供丰富的回答。

Intelligent UI 的押注在于三者兼得：既保留 HTML 的强大能力，又让它在每个平台上都显得快速而精致，宛如生来就是 ChatGPT 的一部分。

## 创建一种新的回答格式

在设计新的回答格式时，我们秉持几项核心原则，最终通过一系列取舍，在表达力、速度、精致度、原生体验、语法熟悉度和 token 效率等多个彼此独立的目标之间取得了平衡。由此诞生的格式，能够以丰富而新颖的方式传递模型的智能。

![示意图：左侧依次是 Markdown 代码「## Bake sale」、JavaScript 代码「const [n, setN] = useState(10)」和 JSX 代码「\${n * 2} raised」以及一个「Sell a cookie」按钮；一个箭头指向右侧渲染出的卡片，卡片标题为「Bake sale」，显示「$24 raised」，下面是「Sell a cookie」按钮，光标正要点击它。底部标注「Made with ChatGPT」。](../../assets/images/how-we-built-intelligent-ui/04-bake-sale-format.png)

<em>一个最简单的 Intelligent UI 回答，可以由 Markdown、JavaScript 和 JSX 组合而成。</em>

### 这种格式支持表达力极强且可交互的回答

我们的北极星目标是：在需要时拥有 HTML 般的表达力，同时借助合理的默认设置，让哪怕复杂的界面在观感和交互上都自然融入 ChatGPT。简单的对话式提示可能只需要文本回答，而信息查询则可能需要图片、对比、图示或测验。新格式必须足够宽广，才能覆盖所有这些场景。

![交互式回答的截图：左侧，用户问「Can you show me how the main dimensions of a wristwatch are measured?」（你能给我展示一下腕表的主要尺寸是怎么测量的吗？），回答解释了表壳直径、表耳间距、表壳厚度和表耳宽度四个主要尺寸，并在「Wristwatch dimensions」（腕表尺寸）卡片中用一只手表的示意图标注出 40 mm 的表壳直径、48 mm 的表耳间距和 20 mm 的表耳宽度。右侧，用户问为什么在海边年中和年末看到的日落位置不同，回答解释了原因是地球 23.4° 的地轴倾角，并在「How the sunset moves throughout the year」（日落在一年中如何移动）卡片中画出十二月、三月/九月和六月的日落轨迹。底部标注「Made with ChatGPT」。](../../assets/images/how-we-built-intelligent-ui/05-watch-sunset-answers.png)

<em>滚动浏览每个回答，看看如何测量腕表，或者试试日落模拟器。</em>

Intelligent UI 通过让模型使用一组基于 JSX 语法的底层基础组件来拼装界面，并借助 JavaScript 实现交互，从而达成这种表达力。乍看之下它很像 HTML，只是标签不再是 `div` 和 `span`，而是我们打造的 `box`、`text` 等组件。组件粒度的把握至关重要：既要足够底层，让模型能够组合出我们未曾预料到的界面；又要适度抽象，避免模型每次都要从零搭建整套 UI 系统的细节。在交互层面，模型可以运用状态、绑定和回调等熟悉的 React 概念来编写 JavaScript。这里的粒度同样关键：我们需要功能完备的 JavaScript，以及足够强大且在所有平台上都适用、安全的状态原语。

### 熟悉的语法让我们能把训练重点放在判断力上

基于模型在预训练（即它们在文本和代码上进行的广泛初始训练）中早已熟知的语法与编程结构进行构建，对我们至关重要。这样一来，为 Intelligent UI 训练每个模型时，模型便能更多地依赖既有知识，让我们得以把精力花在培养它的审美与判断力上，而非灌输一套新语法。在最终全面拥抱 Markdown、JSX 和 JavaScript 这些现有标准之前，我们也曾尝试过更具定制性的语言等诸多方案；对现有标准的任何改动，都被严格限定在安全或延迟需求之内。最终成型的格式类似 MDX，但配套的是我们自己的组件库。

### 良好的默认设置让模型需要做对的决定更少

我们希望赋予模型充分的布局自由，同时确保最终结果一眼就能看出是 ChatGPT。部分视觉一致性源于后训练，但我们将 ChatGPT 的大部分设计风格直接固化进了组件的默认属性中。每个组件即便不配置任何属性，无论单独展示还是与其他组件组合，都必须足够美观。

对于 ChatGPT 这样既要求迅捷又追求精致的产品，默认设置尤为关键。工程师开发界面时，可以先运行预览，发现间距不协调便在上线前修正；通过工具循环构建产物的模型，大致也能如此。但 ChatGPT 的日常回答几秒内便开始流式输出，模型还在书写时，用户就已经看到界面了。组件默认提供的布局、样式和行为越完善，模型在单次生成中需要做对的决策就越少，消耗在细节上的 token 也越少。

### 丰富的回答也可以节省 token

延迟和计算成本都随模型生成的 token 数量增长，因此无论是从用户体验还是基础设施开销出发，我们都有必要让新格式尽可能节省 token。Markdown 和组件默认设置都起到了双重作用：模型在预训练中已熟悉 Markdown，且它本身相当节省 token；强大的组件默认设置则既能保证出色的 UI 风格，又能减少构建界面所需的 token。省下来的 token 可以集中投入到最关键的地方，即独特的布局与交互，同时让常见的回答和排版变得更加迅速。

### 回答在尚未完成时就能派上用场

为确保回答支持流式输出，我们会自动闭合 JSX 标签和 Markdown，使内容能够以小块形式持续送达，体验更加流畅。即便组件和布局只写了一部分，也能实时呈现出来。

在模型生成的 HTML 回答中，交互逻辑往往要等到末尾的 JavaScript 全部输出完毕才会生效，用户只能耐心等待。而在 Intelligent UI 中，我们让模型在 JavaScript 代码块周围写入特殊的分隔符，从而能在某个控件出现之前，先写出该控件所需的最精简代码。这样一来，当回答的其余部分仍在流式输出时，用户就已经可以与其中一部分进行交互了。

![时间线示意图：四行分别是「Markdown」「Site building」（网站搭建）、「Streaming HTML」（流式 HTML）和「Intelligent UI」，每行用横向时间条表示生成过程，图例包括 Content（内容）、Agentic work（智能体工作）、Model-authored UI code（模型编写的 UI 代码）、Content appears（内容出现）和 Control usable（控件可用）。右侧各有一个小窗口示意当时界面的状态。在 Intelligent UI 一行中，控件在生成过程的较早阶段就已可用。底部标注「Made with ChatGPT」。](../../assets/images/how-we-built-intelligent-ui/06-streaming-comparison.png)

<em>借助 Intelligent UI，你可以在回答流式输出的过程中看到它、使用它。</em>

### HTML 为模型提供了一条退路

最后，我们也清楚有些回答需要超出我们设计的格式能力范围的功能。例如，复杂的游戏可能需要功能完备的 3D 库，和弦探索工具或许需要用到 Web Audio API。遇到这类情况，我们允许模型编写内联 HTML，同时注入 ChatGPT 的共享样式，使其在观感上依然像是同一条回答的有机组成部分。

## ChatGPT 如何渲染一个回答

Intelligent UI 在 ChatGPT 的回答技术栈中引入了三大新组件：负责将模型输出编译为 JavaScript 程序的服务端编译器、负责执行程序并处理交互的客户端运行时，以及将程序输出绘制为用户可见可用界面的平台原生渲染器。

![流程图：顶部「MODEL」（模型）区域显示「Model output」（模型输出），包含 Markdown 标题、两个 checkbox 组件和进度文本「{done}/2 done」。向下箭头指向「SERVER」（服务端）区域的「Compiler」（编译器），说明文字为「Builds JS as tokens arrive.」（随着 token 到达构建 JS）。接着，「Partial JS program」（部分 JS 程序）向下传给「CLIENT」（客户端）区域的「Runtime」（运行时），说明文字为「Runs JS and reconciles the UI.」（运行 JS 并协调 UI）。运行时再通过「Render updates」（渲染更新）把界面绘制成「Launch tasks」清单，其中「QA pass」已勾选，「Draft notes」未勾选，显示「1/2 done」。右侧有「Server action」（服务端操作）、「Saved state」（已保存状态）和「User interaction」（用户交互）的箭头。底部标注「Made with ChatGPT」。](../../assets/images/how-we-built-intelligent-ui/07-response-stack.png)

<em>Intelligent UI 的回答技术栈把模型输出转换成原生界面。</em>

### 服务端编译器为每个回答构建一个程序

为了支撑模型的新表达能力，服务端会将模型的回答编译成一个 JavaScript 程序，供各个客户端运行并展示结果。

编译器让回答呈现得更快，并在流式输出期间保持灵敏响应。例如，一旦某个 JSX 开始标签闭合完整，编译器就会补上隐式的结束标签，使客户端在模型继续编写子内容的同时就能先渲染该组件。在服务端进行编译，还让我们能在模型提出需求的瞬间启动图片抓取等异步任务。比如，若模型想展示埃菲尔铁塔的照片，它只需在对应位置写入一段搜索查询；该标签一经完整，系统便会在模型继续生成文本的同时启动图片搜索，待结果就绪后再填入原位。

### 客户端运行时管理执行、状态和交互

编译器将程序下发至客户端后，需要一个执行环境来运行它。每个客户端都内置了一个 JavaScript 运行时，用于执行编译后的程序、追踪回答的本地状态并处理用户交互。每当程序或状态更新，运行时的自定义协调器便会计算出界面中发生变动的部分，并将更新发送给渲染器进行绘制。

由于执行的是模型编写的代码，运行时被置于隔离的沙箱之中。若直接在 [chatgpt.com](http://chatgpt.com) 页面环境中运行，这些代码就会获得页面本身的权限，包括修改自身回答之外内容的能力。代码在沙箱中运行，通过运行时把安全的 UI 更新发送给渲染器，由渲染器把它们应用到回答上。代码也可以通过一个受限的 API 执行操作。

在模型流式输出程序的过程中，用户可能已经开始操作界面并改变其状态，这些改动必须在后续内容陆续到达时得到保留。例如，如果用户在回答尚未输出完毕时拖动了滑块，程序的下一个更新版本绝不能让滑块弹回初始位置。为了确保流式输出期间的交互连贯性，运行时会在多次更新间保留组件的身份与状态，让滑块在界面其余部分逐步加载时始终停留在用户拖放的位置。

![架构图：左侧「ISOLATED RUNTIME」（隔离运行时）区域中有「Model-authored JS」（模型编写的 JS，代码和本地状态），它通过「Host bridge」（宿主桥接）与右侧「APPLICATION HOST」（应用宿主）中的「Native app」（原生应用，应用 UI 更新，处理允许的操作）双向交换「UI updates and allowed actions」（UI 更新和允许的操作）。一条标为「Direct network request」（直接网络请求）的虚线在边界处被拦截，标注「Blocked at the boundary」（在边界处被拦截），说明「No direct access to external endpoints」（无法直接访问外部端点）。底部标注「Made with ChatGPT」。](../../assets/images/how-we-built-intelligent-ui/08-sandbox.png)

<em>模型编写的代码在沙箱中运行。</em>

### 平台原生渲染器让同一个回答适配每个平台

大多数 ChatGPT 对话都发起于移动端，用户对回答的精致度有着极高期待。Intelligent UI 必须延续这一水准。因此，在移动端客户端上，这些组件会被直接渲染为原生视图，从而与平台的手势、动画、导航模式、浮层、地图、图片查看器以及其他系统级体验无缝融合。每个客户端都会接收来自运行时的更新，并在对话流中直接绘制界面。

借助运行时和渲染器执行模型编写的代码，也带来了新的安全边界，需要我们去守护。例如，若允许模型在运行时中发起 `fetch` 请求，数据就可能被外泄到 ChatGPT 之外。为了加固系统，我们动用启用了 [Daybreak](https://openai.com/daybreak/) 的模型开展大规模自动化红队演练，测试目标包括尝试将合成数据发送至我们控制的蜜罐（诱饵）端点。针对每一次得手的攻击路径，我们都逐一进行加固，直至最先进的模型也无法突破。得益于模型的网络防御能力与持续不懈的测试，尽管能力面有所扩大，Intelligent UI 如今依然是我们经过最充分验证的代码库之一。

![示意图：与沙箱图类似的结构，左侧「ISOLATED RUNTIME」中的「Model-authored JS」经「Host bridge」连接右侧「APPLICATION HOST」中的「Native app」，下方新增了一个「Honeypot」（蜜罐）框，标注「Listening」（监听中）。左下角「Daybreak，Automated red team」（Daybreak，自动化红队）发出的红色探测线分别沿宿主桥接路径和直接网络请求路径前进，直接网络请求在边界处被拦截。下方标注「01 / ISOLATED RUNTIME，Probing both routes」（01 / 隔离运行时，探测两条路径），旁边有「Replay」（重播）按钮。底部标注「Made with ChatGPT」。](../../assets/images/how-we-built-intelligent-ui/09-daybreak-red-team.png)

<em>Daybreak 帮助我们规模化地开展红队测试。</em>

我们还利用 Codex 优化了这套新回答技术栈的性能。Intelligent UI 需要在每个 ChatGPT 请求的关键路径上引入编译器、运行时和渲染器，但在早期压测中，启用这些组件后，各类工作负载的服务端 CPU 使用率均翻了一倍多。借助 Codex 智能体并行剖析技术栈的各个环节，我们的工程师在短短几天内落地了数十项优化，其中不少颇为精妙。到正式上线时，新增的 CPU 开销已被压低至较低的个位数百分比。

## 软件的新愿景

Intelligent UI 揭示了一种新的可能：软件能够即时适应用户。ChatGPT 可以生成针对每位用户量身定制、贴合当前任务，并响应其交互方式（文本、语音或触控）的界面。

这项技术也在重塑 OpenAI 的产品开发模式。过去，由我们的团队设计、构建并打磨一批现成界面供模型选用；有了 Intelligent UI，模型一旦理解了你的意图，就能自行设计界面。这从根本上转移了我们的产品研发重心：如今，我们着力打造并塑造的是能够生成界面的底层系统，向模型传授优秀设计与工程的原则，让它们在各种未曾预料的场景中灵活运用。

展望未来，随着模型持续进化，它们创建的界面也将同步跃升。假以时日，模型会发掘出比人工设计更加个性化、也更为高效的用户沟通方式。Intelligent UI 是迈向这一通往 AGI 的界面的第一步，让我们得以在 ChatGPT 中更好地表达模型智能的全部广度。
