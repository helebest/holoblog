---
title: 给你的 UI 去 AI 味：我如何用 AI 做设计，又不让它看起来像 AI
pubDatetime: 2026-11-28T14:14:00+08:00
author: Elia Kuratli（@eliakuratli）
sourceType: translation
translationOf: https://x.com/eliakuratli/status/2124850779639181567
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 翻译转载 Elia Kuratli（@eliakuratli）原文：模型没有品味，只有平均值，所以默认出来的 UI 总是紫色渐变加发光。作者的去 AI 味做法：用一份以禁令为主的 DESIGN_RULES.md、只给语义 token 不写色值、从好组件出发、把动效写成具体数字、让 Agent 截图自检，最后再删减。
ogImage: ../../assets/images/unslop-your-ui/01-cover-2124850746416058368.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[Unslop your UI: how I design with AI without it looking like AI](https://x.com/eliakuratli/status/2124850779639181567)，作者 Elia Kuratli（[@eliakuratli](https://x.com/eliakuratli)），发布于 2026 年 11 月 23 日 21:01（北京时间）。

---

![封面「Unslop your UI」（给你的 UI 去 AI 味），副标题「How I design with AI without it looking like AI」（我如何用 AI 做设计，又不让它看起来像 AI）。下方是几张浅色风格的产品界面截图：左侧是带文件树的代码编辑器，中间是项目看板（积压、待办、进行中、评审中四列任务卡片），右侧是部署列表与构建详情](../../assets/images/unslop-your-ui/01-cover-2124850746416058368.jpg)

这种味道你现在肯定认得出来。

紫色渐变。标题里夹着闪光 emoji。三张卡片，图标套在发光圆圈里，每个标题上方还有一行没人看的全大写小标签。不知怎么的，连按钮都在发光。

从 9 月底开始，我在 uiarc.dev 上每天交付一个组件，几乎每一个都从 Claude 起步（现在做设计我最喜欢用 Opus 5.5）。所以这种味道我见得很多，而且多半就出现在我自己的第一稿里。

下面是我的做法。

![一个名叫 SynergyAI 的虚构落地页反面教材，紫色深色渐变背景。标题「Unlock the power of AI-driven productivity」中的「AI-driven」是渐变文字，上方有全大写的「INTRODUCING THE FUTURE」标签，副标题满是「seamlessly elevate」之类的空话，一个发光的「GET STARTED FREE」按钮，下面是三张带发光圆圈图标的卡片（Lightning fast、Enterprise secure、Seamless）。白色气泡逐一标出问题：Purple, always（总是紫色）、All caps eyebrow（全大写 eyebrow 标签）、Gradient text（渐变文字）、Unlock, seamless, elevate（陈词滥调）、Glowing button（发光按钮）、Icon in a circle（圆圈里的图标）、Three feature cards（三张功能卡片）](../../assets/images/unslop-your-ui/02-body-2124850750547476480.jpg)

## 为什么会这样

模型没有品味，它只有平均值。你让它做「一个现代的落地页」，得到的就是它见过的所有落地页的中间值，而所有落地页的中间值，看来就是紫色的。

「现代」「简洁」「流畅」这类词不管用，它们只会被默认值填满。你得把它们换成具体的决定。

## 我留着一份规则文件

这是对我改变最大的一点。仓库里有一份 DESIGN_RULES.md，每个 Agent 在被允许碰 UI 之前，都必须先读它。

里面大部分都是禁令。模型出奇地擅长遵守「不要」，却不太擅长「做得优雅些」。

- 统一使用句首大写（sentence case）
- 不用全大写，不用 eyebrow 标签
- 只用常规和中等字重
- 不要把图标放进圆角方框里
- 不用渐变，不用发光，不嵌套卡片
- 只有悬浮的东西才有阴影

这里面没有一条是事先规划好的。每一行，都是曾经让我不爽过的东西。

Claude 总爱在悬停时把堆叠的头像扇形展开，所以现在禁了。被选中的行左边会冒出一根彩色竖条（我的说法是：AI 味很重）。每次返回的列表都带着 01 02 03 的编号。每个状态都配一个套在圆圈里的绿色对勾。每个假的公司 logo 都是圆角方块里塞个字母。统统禁掉。

我最喜欢的一条，也是最无聊的一条：用 oklch 调出来的带色调灰色，在生产构建后会变成粉色，而且只有生产构建会这样。现在这也成了文件里的一行，旁边附着原因。

![编辑器截图，打开的是 DESIGN_RULES.md（另有 AGENTS.md 和 foundation.css 两个标签页）。内容为「Design rules」：Never（禁止）：不用渐变、不用发光；不要把图标放进圆角方框；不用全大写、不用 eyebrow 标签；不嵌套卡片、不用装饰性药丸；不用粗体，只用常规和中等字重。Always（必须）：处处使用句首大写；使用语义化 token，绝不写十六进制色值；阴影只用于悬浮的东西；动效不超过 300ms 且不要弹跳；检查 390px 宽度、深色模式和键盘操作。右下角的提示条写着「Read DESIGN_RULES.md before touching UI」（碰 UI 之前先读 DESIGN_RULES.md）](../../assets/images/unslop-your-ui/03-body-2124850754611818497.jpg)

## 不写十六进制色值

如果 AI 在某处写下了 #7C3AED，那就已经完了。

它能拿到的只有几个语义化的 token，仅此而已：background、surface、foreground、text-secondary、border、accent。表面色保持中性，强调色只在元素真正处于激活或选中状态时才出现。光是这一条，大概就能去掉一半的 AI 味。

字体也一样。一套字号阶梯，两种字重。否则你就会莫名其妙冒出个 19px 的半粗体标题。

![图「Everything the AI is allowed to use」（AI 允许使用的一切），副标题「If it's not on this sheet, it doesn't go in the UI」（不在这张表上的，就不进 UI）。三栏：颜色，包括 background（页面）、surface（卡片、菜单）、foreground（文字）、text-secondary（次要文字）、border（1px 线条）、accent（激活、选中）六个语义 token；字号阶梯，Heading 40、Section title 28、Card title 20、Body text 17、Labels and controls 15、Meta 13；字重，Regular 400、Medium 500，Bold 700 被划掉，下方还有 14、20、24 三档圆角](../../assets/images/unslop-your-ui/04-body-2124850758000779264.jpg)

## 别让它从零开始

如果 Claude 从零开始做一个日期选择器，你得到的就是平均水平的日期选择器。如果它从一个好的出发，大多数时候就能保持住好。

说实话，这就是我把 Arc 做成现在这样的原因。每个组件都有写给 Agent 的文档（什么时候用，什么时候不该用），还有一个 MCP 服务器，这样 Claude 或 Cursor 就能搜索组件库，拉取真实的代码，而不是凭空编一个。

不过也不一定非得用我的。你自己做得最好的界面可以，你喜欢的应用截图也可以。只要别从一张白纸开始就行。

## 动效会暴露一切

AI 爱让所有东西都动起来。淡入、上滑、弹跳，600ms，外加错开的依次出现。

手感好的产品都很快。以下是我用的数字：

- 界面动效不超过 300ms
- 退出比进入更快
- 不要弹跳
- 按钮按下时缩放到 0.97
- 键盘高亮瞬间切换，只有鼠标操作才带滑动效果

把具体的数字写进规则里。你只写个「流畅」，每次拿到的都是 800ms 的 ease-in-out。

![条形图「Interface motion lives under 300ms」（界面动效控制在 300ms 以内），副标题「The more often something happens, the less it animates」（越常发生的事，动画越少）。各项时长：键盘高亮，瞬间；按钮按下（0.97），100ms；菜单关闭，140ms；悬停，150ms；菜单打开，200ms；面板或高度变化，300ms 且不要弹跳；300ms 处有一条蓝色虚线标出上限。最下方用红色斜纹条标出「Typical AI default」（典型的 AI 默认值）：600ms 淡入加错开](../../assets/images/unslop-your-ui/05-body-2124850761540706304.jpg)

## 让它看看自己做出来的东西

大多数人从不让 AI 看一眼自己做出来的东西。它盲写代码，最后眯着眼睛去看的人就成了你。

我的 Agent 在宣布「完成」之前，会先用无头模式的 Playwright 截图（涵盖浅色、深色模式以及手机宽度），并对照规则逐一检查。它们现在自己就能揪出被裁掉的文字、坏掉的深色模式，还有偶尔偷偷溜回来的渐变。

我自己还是会把所有东西都过一遍。只不过我看的是第三版，而不是第一版。

![四步流程图。第一步「Read the rules」（读规则）：每个 Agent 先打开规则文件；第二步「Pull real components」（拉取真实组件）：在组件库里搜索 search_components("picker")，得到 Date picker、Date range field、Calendar sheet，永远不从空白开始；第三步「Build」（构建）：只用 token 和动效预设，示例代码用 var(--surface)、var(--foreground)、var(--border) 等变量，transition 为 snappy，font-weight 为 500；第四步「Screenshot and check」（截图并检查）：浅色、深色和手机宽度三种截图，检查间距与字体通过、文字在 390px 下被裁切则未通过；失败时虚线箭头回到构建步骤，标注「Fix and run it again」（修复后重跑）](../../assets/images/unslop-your-ui/06-body-2124850765521203200.jpg)

## 然后删东西

最后一轮永远是删东西。把标题重复说一遍的副标题、没人要求的徽章、第二层阴影、每个标签旁边的图标。

AI 只会往里加东西。删减得靠你自己。

一个安静的界面，配上一个出色的交互，每次都胜过五个互相打架的效果。

现在 uiarc.dev 上的所有东西都是这样做出来的。全用上了 AI，但愿没有哪一处看起来像 AI 做的。

![两个浅色风格的产品界面叠放在一起。后方是名为 shipyard-web 的部署管理界面（Deployments、Runtime logs、Domains、Environment variables 等侧栏，部署列表和构建日志）；前方是名为 Larkspur 的项目看板，标题为 Checkout v3，分为 Backlog、Todo、In progress、In review 等列，每张任务卡片带有编号、标签、日期和头像，左下角显示 Cycle 24 的进度](../../assets/images/unslop-your-ui/07-body-2124850769912627200.jpg)
