---
title: 用 GPT-6.3 Astra 执导发布视频是怎样的体验
pubDatetime: 2026-12-12T06:52:52+08:00
author: dominik kundel（@dkundel）
sourceType: translation
translationOf: https://x.com/dkundel/status/2131522632688291959
tags:
  - AI 智能体
  - 译文
description: 翻译转载 dominik kundel（@dkundel）原文：作者用 GPT-6.3 Astra 制作它自己的发布视频，几乎全部工作都在同一个 Codex 线程中完成。文章拆解了从构思、让 Astra 从 Slack 对话中寻找演示、借助动效库制作第一版剪辑，到使用 Persistent 模式长时间迭代、通过 Codex remote 和内部视频审阅工具引导模型、用其他线程并行探索，以及让 Astra 挑选配乐的全过程。
ogImage: ../../assets/images/directing-a-launch-video-with-gpt-6-3-astra/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[What it’s like to direct a launch video with GPT-6.3 Astra](https://x.com/dkundel/status/2131522632688291959)，作者 dominik kundel（[@dkundel](https://x.com/dkundel)），发布于 2026 年 12 月 12 日 06:52（北京时间）。

---

![封面图：深蓝色星空背景上横贯一道闪烁的星尘光带，中央是白色大字「GPT-6.3 Astra」，四周漂浮着多个画面：左上是视频剪辑软件里的缆车画面，右上是写着「Casa Lido」的插画卡片和一部手机界面，左下是机械臂工作台，中间是一辆红色跑车在雨夜赛道上行驶的游戏画面（显示「LAP 2/3」「0:46.731」「120 km/h」），右下是钢琴上发光的双手。](../../assets/images/directing-a-launch-video-with-gpt-6-3-astra/01-cover.jpg)

<!-- prettier-ignore-start -->

今年早些时候，我开始尝试在 Codex 里做些小动画。每换一代模型，都能看到一点进步。但 GPT-6.3 Astra 最初给我的几个画面，简直有种魔力。于是我想，何不就用 GPT-6.3 Astra 来制作它自己的发布视频？

你在这里看到的几乎所有内容，都出自同一个 Codex 线程。Astra 编写 Python 来驱动界面动画，3D 镜头则用 Blender 完成。下面拆解一下我是如何制作这支视频的。

> **嵌入的帖子：OpenAI Developers（[@OpenAIDevs](https://x.com/OpenAIDevs)）**
>
> GPT-6.3 Astra 是我们面向编程、专业工作和设计的全新旗舰模型。
>
> 它更善于理解你的意图、遵循你的指令，并解释自己的工作。它还能原生理解音频和视频。
>
> GPT-6.3 Astra 是我们迄今最快的前沿模型，现已在 Codex 和 API 中上线。

![视频截图：GPT-6.3 Astra 发布视频的标题画面。深蓝色星空背景上横贯一道闪烁的星尘光带，中央是白色大字「GPT-6.3 Astra」，四周漂浮着多个画面：缆车上山、写着「Casa Lido」的插画卡片、手机界面、钢琴上发光的双手、机械臂工作台，以及一辆红色跑车在雨夜赛道上行驶的游戏画面（显示「LAP 2/3」「0:46.731」「120 km/h」）。](../../assets/images/directing-a-launch-video-with-gpt-6-3-astra/02-launch-video-screenshot.jpg)

视频：[在 X 上观看原视频（约 1 分钟）](https://x.com/OpenAIDevs/status/2131467777986945381)

## 构思

每次模型发布，我最喜欢的环节之一，就是 OpenAI 的同事和一些抢先体验的测试者开始分享自己一直在做的东西。有那么几天，我的 Slack 基本上就变成了一场大型作品展示会。

我对视频想怎么展开已经有了大致的想法，于是把这个构思交给 Astra，让它去翻看那些 Slack 对话，找出合适的演示。下面是我当时对开场的描述。

> 视频的整体构思是这样的：一开始，我们停在 [launch film channel] 里正在制作的那段视频的某一帧上。接着出现一个 CUA 光标，画面上出现视频播放界面，我们拉远镜头，展示更多制作这段视频的 Codex 线程界面；我们切换到新对话，点击模型选择器，一段动画效果把 6.2 Astra 变成 6.3 Astra。然后我们在提示框里发起一个任务（这里我们想看到一个示例），接着再从应用侧边栏里挑出另外两个示例，它们应该展示模型不同的优势。我们甚至可以让其中一个是 3D 打印设计，然后展示它被 3D 打印出来的画面。最后一件事，是在模型选择器里为一个任务切换到 persistent 模式并把它发出去。所以我们也需要为这个准备一个示例用例。

英文原文：

> the overall concept of the video will be that we are starting on a frame of the video that we are creating in the [launch film channel]. Then a CUA cursor appears and the video playback UI appears on the frame, we zoom out and show more of the Codex thread UI where the video was created, we switch to new chat and the model selector gets clicked and an animation effect changes the 6.2 Astra to 6.3 Astra. From there we fire of a task in the prompt box (this is where we want to see one example), then we have two more examples that we pick from the sidebar of the app that should show different strengths of the model. We could possibly even have one that's a 3D printing design and then we show footage of it being 3D printed. The last thing will be switching for a task in the model picker to persistent mode and fire it off. So we'll need an example use case for that as well.

可以看到，在反复迭代的过程中有几处发生了变化，但它为我打下了正确的基础。

### 开始制作视频

Astra 在 18 分钟内给出了 14 个想法。

我们的创意团队一直在做一个红色汽车在雨中行驶的镜头。在另一个 Slack 频道里，一位抢先体验的测试者分享了他在另一个频道里做的一款赛车游戏。Astra 建议我们用这条提示词把两者连起来。

> 把这个镜头变成一款赛车游戏。保留雨。

英文原文：

> Turn this shot into a racing game. Keep the rain.

我让 Codex 把暂停的那一帧作为附件。前一刻你还在看一辆车在雨中行驶，几秒之后，你已经坐在方向盘后面，挡风玻璃上的雨刷来回摆动。

我用<em>批注（Annotations）</em>功能，在回复中选中几个想法并留下评论，以此来提供反馈。我给四个想法留了评论，然后让 Codex 去做视频。我向它开放了 Codex 应用、应用源代码以及我们的动效库。

「动效库」听起来比实际要高级得多。它就是我从 GPT-6 Astra 开始陆续收集的少量 HyperFrames 组件。这些组件几乎都是这么做出来的：把我们以前制作的动效视频作为参考交给模型，让它拆解成一个个独立的场景组件。事实证明，给 Codex 看我们过去是怎么让光标动起来的，比描述我想让光标怎么移动要容易得多。

![「OpenAI Motion」动效库页面截图。左侧边栏列出组件分类及数量：All components 226、Typography 14、Product UI 49、Creation 9、Camera 1、Deliverables 11、Layouts 5、Brand 11、Continuity 3、Backgrounds 1、Data & diagrams 1、Composition 8、Dots 12、Tier 1 titles 24、Terra 7、Education 60、Audio and video perception 12、Sound effects 32、Build a film、How scenes fit together。顶部导航为 Components、Films、Build、Brand、Zooms、Guide，右上角是「Developer files」。主区域以网格展示组件卡片，上方有标题动画「Introducing ChatGPT Work」「You can just keep the work moving」「Chat」；中间一行是 Typed title（4.5s）、Accent word swap（4.8s）、Reverse typing（3.6s）、「Tag in a new kind of teammate」、Chat / Work 切换开关和一个任务输入框；下一行是 Invitation with cursor（2.7s）、Chat → Work（3.6s）、Tool invocation（3.2s）；底下一行是 Sketch workflow（6.3s）、Drawing canvas（3.8s）、Type into handwriting（1.9s），以及「Create anything with just your finger」。](../../assets/images/directing-a-launch-video-with-gpt-6-3-astra/03-motion-library.jpg)

### 完整提示词：制作第一版剪辑

> 我们开始做真正的视频吧。它应该是一支引人入胜的精彩集锦式视频（把这个库作为参考 [motion library URL]）。尤其要以最近的音频 / 视频感知组件为灵感。要有逼真的 Codex 应用界面，但不用重建整个界面。dots 场景就是更简约界面的好例子。你可以只关注必要的关键组件。遵循完整的构思。提醒一下，构思如下：

英文原文：

> Let's go and create the actual video. It should be an engaging sizzle style video (leverage this library as references [motion library URL]). Use especially the more recent Audio / Video perception components as inspiration. with realistic Codex app UI without rebuilding the entire UI though. The dots scenes are a good example of more minimal UI. You can focus on the key components that are necessary instead. Follow the full concept. As a reminder here it is:

> 视频的整体构思是这样的：一开始，我们停在 [launch film channel] 里正在制作的那段视频的某一帧上。接着出现一个 CUA 光标，画面上出现视频播放界面，我们拉远镜头，展示更多制作这段视频的 Codex 线程界面；我们切换到新对话，点击模型选择器，一段动画效果把 6.2 Astra 变成 6.3 Astra。然后我们在提示框里发起一个任务（这里我们想看到一个示例），接着再从应用侧边栏里挑出另外两个示例，它们应该展示模型不同的优势。我们甚至可以让其中一个是 3D 打印设计，然后展示它被 3D 打印出来的画面。最后一件事，是在模型选择器里为一个任务切换到 persistent 模式并把它发出去。所以我们也需要为这个准备一个示例用例。

英文原文：

> the overall concept of the video will be that we are starting on a frame of the video that we are creating in the [launch film channel]. Then a CUA cursor appears and the video playback UI appears on the frame, we zoom out and show more of the Codex thread UI where the video was created, we switch to new chat and the model selector gets clicked and an animation effect changes the 6.2 Astra to 6.3 Astra. From there we fire of a task in the prompt box (this is where we want to see one example), then we have two more examples that we pick from the sidebar of the app that should show different strengths of the model. We could possibly even have one that's a 3D printing design and then we show footage of it being 3D printed. The last thing will be switching for a task in the model picker to persistent mode and fire it off. So we'll need an example use case for that as well.

### 第一轮之后

![第一版剪辑视频截图：一辆复古风格的红色汽车停在雨中的湿滑路面上，车身和挡泥板上挂着雨珠，车轮带有白色胎壁，轮毂中央有一颗星形标志，背景是偏蓝绿色调的建筑。](../../assets/images/directing-a-launch-video-with-gpt-6-3-astra/04-first-cut-screenshot.jpg)

视频：[在 X 上观看原视频（约 1 分钟）](https://x.com/dkundel/status/2131522632688291959)

在这第一版剪辑的 0:46 处，有一个我很喜欢的小细节。留意「Profiling the rain shader.」旁边的那个圆点。

我曾让 Astra 为 Persistent 模式想一个演示（关于这个新功能，下一节会详细讲！）。它重新拿出了那个赛车游戏，并写了一条提示词，让 Codex 在夜里优化雨的效果并测试每一条赛道。然后，那个表示 Codex 正在工作的小圆点，变成了 GPT-6.3 里的小数点。

我原本以为要花很多时间琢磨怎样从一个演示过渡到下一个。以前的模型在把内容串起来这件事上确实很吃力。而 Astra 总能自己想出这样的衔接。

这版 52 秒的剪辑已经包含了音效。23 分钟后，我就把它分享给了团队。

第一版剪辑用了 **3000 万 token**，算上调研则是 **4000 万**。整个工作都是在 **「Persistent」模式下**完成的。

## 使用 Persistent 模式

[Persistent 模式](https://learn.chatgpt.com/docs/long-running-work?surface=app#app-use-persistent-mode)是我们随 GPT-6.3 Astra 推出的新模式，帮助模型在更长的时间跨度上处理更难的任务。它还能感知时间，并且非常擅长在过程中接受引导。

这一点在很多方面都帮了大忙。出于某些「原因」™，我一直在自己的笔记本电脑上迭代和渲染这支视频，但这也意味着，繁重的渲染任务有时会不太方便。有了 Persistent 模式，我可以让模型先完成某个繁重任务的初步渲染，比如宇航员在太空中的场景，等到当晚晚些时候再继续。与此同时，我还可以继续用这个线程迭代其他内容。

![Codex 对话截图。右侧浅蓝色气泡里是用户消息：「maybe we can skip some frames originally or something and do another render tonight」（也许我们可以先跳过一些帧之类的，今晚再渲染一次）。下方是 Codex 的回复：「I'll pause the heavy render and make a watchable D now. We already have all 60 frames per second in the preview, so I can use those for the unfinished few seconds and keep the motion smooth. I'll resume full quality at 9 PM Pacific with an eight-worker limit.」（我先暂停这次繁重的渲染，马上做一个可以观看的 D 版。预览里已经有完整的每秒 60 帧，所以我可以用这些帧补上尚未完成的几秒，并保持动作流畅。我会在太平洋时间晚上 9 点恢复全质量渲染，并把 worker 数量限制为八个。），其中「9 PM Pacific」加粗显示。](../../assets/images/directing-a-launch-video-with-gpt-6-3-astra/05-pause-render.jpg)

总的来说，即使任务接连到来、还伴随着反复的引导，GPT-6.3 Astra 也非常擅长同时处理多项任务。

### 迭代、引导、再迭代、再引导

这段时间里，我会不断迭代视频的各种想法。从这里开始，我更积极地迭代视频本身，起初先做了一些大的改动，比如更换其中一些演示。

当时模型正在对视频做一些调整，但我想要一个更有意思的 3D 用例，不只停留在 3D 打印，而是更偏向物理工程领域。我一时想不出好点子，于是决定出去办点事，让模型继续处理其他反馈。

等灵感终于来了，我在手机上打开 Codex remote，用语音快速口述了一段，引导了这次会话，然后接着去忙别的。不需要另外排队。对视频来说这一点尤其重要，因为渲染可能很耗时，既然已经知道想改什么，就不想把时间白白花在没必要的渲染上。

> 对于 3D 示例，我们能不能试一个多用一点物理、物理工程的？所以我在想，让它设计一个新的，比如说部件，我也不知道，比如机械臂之类的。然后，或者基本上提示词就是，我们需要设计一个新的手臂之类的。也许是一个多材料的手臂，就是在机械臂末端抓取的那种，就是爪子那部分。然后我们看到 Codex 真的去运行一个物理仿真，看看它根据材料之类的，是不是有合适的抓握力。然后我们看到 3D 打印机用这种多材料把它打印出来。然后我们再进入看到它实际运作的画面。而且这一切都应该超级写实

英文原文：

> For the 3D example, can we try one that uses a bit more physics, physical engineering? So I'm thinking about having it design a new like component for, I don't know, like a robotics arm or something. And then, or like basically the prompt being like we need to design like a new arm or something. Maybe like a multi-material arm that like grasps at the end of like the robotic arm, like the claw part. And then we see Codex actually like run a physics simulation to see if it has like the right grip strength based on the materials and stuff. And then we see the 3D printer printing it out with like the multi-material. And then we go into seeing it live in action. And it all should be like super photorealistic

由于渲染时间很长，我还常常在晚上收工前一口气发出一堆反馈，让模型慢慢处理。而且因为 **Persistent 模式**能感知时间，我可以给它设一个截止时间。有一天晚上，Codex 已经在 Persistent 模式下处理着两版剪辑，我在八分钟内给它发了五条消息。从赛车游戏到实验室，每个部分我都有反馈。下面是我最后的收尾。

> 你可以用子 Agent 来分头推进。所有事情加起来，你总共有 6.5 小时

英文原文：

> You can use subagents to divide and conquer. In total for all things you have 6.5h

大约 45 分钟后，我通过 Codex remote 看了看正在进行的工作，决定再引导一下。

> 对于 3D 演示结尾处工作室里的机械臂，如果需要，可以用 imagegen 生成一个更逼真的参考，然后再完美地实现出来。另外也考虑一下更逼真的景深

英文原文：

> For the robot arm in the studio at the end of the 3D demo use imagegen if you need to create a more realistic reference to then implement perfectly. Also consider a more realistic depth of field

Codex 用 ImageGen 为实验室生成了一张参考图，然后回到 Blender 里，匹配从窗户透进来的光线。它甚至推算出，相机的焦点落在砝码上「1 kg」刻字后方大约一厘米处。

看看机械臂举起砝码时，刻字是如何始终保持清晰的。

![视频截图：画面左上角标注「Before · V11」（修改前 · V11）。一个金属机器人夹爪悬在一只圆柱形金属砝码上方，砝码侧面刻着「1 kg」，放在带孔的金属工作台上，夹爪内侧是橙色的多材料防滑垫，背景是实验室里模糊的设备。](../../assets/images/directing-a-launch-video-with-gpt-6-3-astra/06-robot-arm-weight-screenshot.jpg)

视频：[在 X 上观看原视频（约 12 秒）](https://x.com/dkundel/status/2131522632688291959)

运行到五个半小时的时候，两版剪辑连同我要求的所有其他改动都已准备好，可以审阅了。全都准时完成。

## 我是如何引导 Codex 的

我的很多提示词都相当模糊，但我会尽量给 Codex 留出足够的空间去收集更多上下文。这意味着在合适的地方给它参考，比如博客页头的实现，让它理解 Codex 的视觉风格。

或者让它去看设计团队提供的参考，以及当前的 Codex 代码库。这样一来，要让视频里的界面组件保持准确就容易多了。

![设计稿页面截图：浅色网格背景上，上方隐约可见一个浏览器窗口，里面是网页界面。画面中央是 Chrome 图标，下方有标题「Locked Persistent · Model strength」（锁定的 Persistent · 模型强度）。再下方是一个浅蓝色的提示词气泡：「Can you update the persistent mode UI based on the latest designs on this page. Let's update the picker to be accurate on this and update the purple on the text splash screen」（你能根据这个页面上的最新设计更新 persistent 模式的界面吗。我们把选择器更新得与之一致，并更新文字启动画面上的紫色）。](../../assets/images/directing-a-launch-video-with-gpt-6-3-astra/07-design-reference.jpg)

不过，有些情况下光靠提示词还不够精确，于是我把这个线程接到了我们内部的视频审阅工具上，这样我就能针对具体时间点发表评论，甚至在画面上圈出部分反馈。我常常在晚上留下这些更详细的反馈，收工前再发起一轮运行。

视频感知能力也带来了巨大的改变，模型在把东西交给我之前，就能发现很多问题。一段动画的每一帧单独看可能都很棒，但整体感觉仍然不对。Astra 观看钢琴演示时，发现并修复了一处卡顿。在一段 60 fps 的视频里，那双手是按每秒 24 帧在动的。

### 使用其他线程

大部分工作是在同一个线程里通过反复引导完成的，但有些时候，我还是会切换到 /side，或者另开新的线程。

以前用旧模型时，尤其是遇到长时间运行的任务，我会用 /side 快速查看进度。有了 Persistent 模式，我基本不再需要这样做了。像「还要多久？」这样的简单问题，我直接在线程里问就行，Codex 会一边回答一边继续工作。

侧边对话反而成了我快速尝试其他想法的地方。比如，开一个侧边对话来渲染几种不同的开场方案，而不会干扰仍在制作主视频的 Agent。

接近最终成品时，我还让 Codex 在其他机器上开一些线程，并行探索不同的构思，或者统筹渲染发布用的最终 4K 片段。比如，我让 Codex 在其他机器上启动了两个并行任务，渲染几种替代方案，用来替换钢琴的骨架场景。

## 挑选配乐

我单独开的另一个线程，是用来挑选音乐的。说实话，这件事我本来也可以在主线程里做，但我想让这些探索和视频收尾工作并行进行，所以另开了一个新线程，并 @ 了另一个线程。这样，每当有新的剪辑改动时，两个线程甚至可以互相沟通。

接下来的思路是，让 Astra 根据创意团队对合适音乐的简报，来挑选几首曲子。Astra 通过 Computer Use 去我们的音乐库里浏览可选的曲目。然后，它运用音频和视频理解能力，评估哪些曲子能很好地契合视频的节奏、与音效相配，甚至匹配 BPM，并调整进入钢琴场景的过渡。

## 试着拓展你的创造力

这个过程中我最喜欢的一点是，GPT-6.3 Astra + Persistent 模式 + 音频 / 视频理解的组合，让我从未如此有底气去探索自己的创意想法。

即便是我最天马行空的想法，模型也能接得住，同时它自己也带来了大量打磨，比如想出巧妙的视频转场，运用恰到好处的动画和节奏，甚至提出很棒的叙事点子。这感觉像是一场真正的协作，也促使我不断拓展自己的想象力和创造力。

你想用 GPT-6.3 Astra 尝试些什么？

<!-- prettier-ignore-end -->
