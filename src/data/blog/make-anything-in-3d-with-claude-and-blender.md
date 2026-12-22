---
title: 如何用 Claude 和 Blender 制作任何 3D 内容（完整教程）
pubDatetime: 2026-11-27T21:55:22+08:00
author: Rhino（@0xRhinoX）
sourceType: translation
translationOf: https://x.com/0xRhinoX/status/2126313938870522306
tags:
  - AI 智能体
  - 译文
description: 翻译转载 Rhino（@0xRhinoX）原文：一份面向 2027 年的完整 3D 教程，介绍如何通过 Blender MCP 或 Claude Code 把 Claude 接入 Blender，由 Claude 编写 Python 代码来建模、检查渲染并修正问题。文章给出一条核心原则（能测量的用代码，要雕刻的用 3D 生成器，审美由你决定），并按参考图、硬表面物体、建筑与街道、角色、材质与灯光、动画和导出等步骤，附上每一步的提示词。
ogImage: ../../assets/images/make-anything-in-3d-with-claude-and-blender/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How to Make Anything in 3D With Claude and Blender (Full Course)](https://x.com/0xRhinoX/status/2126313938870522306)，作者 Rhino（[@0xRhinoX](https://x.com/0xRhinoX)），发布于 2026 年 11 月 27 日 21:55（北京时间）。

---

![封面图：米色背景上，左侧写着「FULL 3D COURSE」「Claude Code」「+ Blender」，右侧是一枚国际象棋马的棋子，一半是橙色线框，一半是绿色透明玻璃质感。](../../assets/images/make-anything-in-3d-with-claude-and-blender/01-cover.jpg)

<strong>面向 2027 年的完整 3D 教程：环境搭建、7 类 3D 工作以及全部提示词。建议收藏。</strong>

每个打开过 Blender 的人都知道那是什么体验：几百个快捷键、一个甜甜圈教程，一整个周末过去了，屏幕上的东西还是不像你脑海里想的样子。

现在，这些大多可以跳过。Claude 本来就懂 Blender：它的 Python API、每一个修改器、两种渲染引擎。你描述物体，Claude 编写代码，Blender 把它建出来，然后 Claude 查看渲染结果，修正不对的地方。

下面就是实际效果。Arafune 允许 Opus 5.5 使用 Tripo 生成模型，而它只用 Tripo 生成了场景中约 5% 的内容，其余部分都由它自己建模，并编写了大部分着色器：

![视频截图：一个用 Blender 和 Claude Opus 5.5 制作的日本火车站台场景。站台上空无一人，头顶悬挂着写有「2 横浜 新横浜 方面」「1 川崎 品川 方面」的指示牌和显示列车时刻的电子屏，两侧是铁轨，远处是城市天际线，光线呈黄昏色调。](../../assets/images/make-anything-in-3d-with-claude-and-blender/02-arafune-station.jpg)

视频：[在 X 上观看原视频（约 36 秒）](https://x.com/arafune/status/2118582485412131107)

你仍然需要一双能看出哪里不对的眼睛，但不需要记住那些快捷键。

这份指南会带你从空场景出发，做出一张成品渲染图、一段短动画，或者一个可用于游戏、网站或 3D 打印的文件，每一步都附有提示词。

---

## 简要版

```text
YOU      describe the object
 │
 ▼
CLAUDE   writes Python
 │
 ▼
BLENDER  builds it, renders
 │
 ▼
CLAUDE   compares with the reference
 │       wrong? fixes, max 3 rounds
 ▼
YOU      OK → next part
```

- 一次性完成环境搭建：如果你想看着 Claude 在 Blender 窗口里工作，就用 Blender MCP；大型项目则用 Claude Code，让 Blender 在后台运行。
- 凡是能用尺子量的东西，都用代码来做；凡是需要你亲手雕刻的东西，都用 3D 生成器。
- 先给 Claude 数字，再让它做几何体；每条提示词只做一个部件；每次修改后都给它一张渲染图用于对比。
- 灯光、渲染、动画和导出，同样都可以通过提示词完成。

---

## 从这里开始：一次性完成环境搭建

把 Claude 连接到 Blender 有两种方式。大多数人最终两种都会用。

```text
ROUTE 1 · BLENDER MCP
Claude ──▶ Blender window
   ▲             │
   └─ screenshot ┘
you watch every step
best for learning and fixes

ROUTE 2 · CLAUDE CODE, NO WINDOW
Claude Code ──▶ build.py
     ▲             │
     │        blender -b
     │             │
     └─ render.png ┘
runs for hours on its own
best for big builds and renders
```

<strong>路线 1：Blender MCP。</strong>Claude 操控你已经打开的 Blender 窗口。你会看到每个物体依次出现，Claude 还会截取视口截图来检查自己的工作。

1. 安装 Blender（免费），以及 Claude Code 或 Claude Desktop。
2. 从 github.com/ahujasid/blender-mcp 安装 Blender MCP 插件：在 Blender 中依次打开 Edit > Preferences > Add-ons > Install from Disk，选择 addon.py。
3. 用下面的命令把服务器添加到 Claude Code。
4. 在 Blender 中按 N，打开侧边栏中的 BlenderMCP 标签页，点击 Connect。
5. 问 Claude：「List the objects in the open scene.」如果它回答出默认的立方体、摄像机和灯光，就说明已经连接成功。

```text
claude mcp add blender uvx blender-mcp
```

这个插件会运行 Claude 发来的任何 Python 代码，所以每次开始前都先保存文件。

<strong>路线 2：Claude Code 配合在后台运行的 Blender。</strong>Claude 编写一个 Python 脚本，在无窗口模式下运行 Blender，进行渲染，然后打开图片进行检查。整个过程不依赖窗口一直开着，所以这条路线适合耗时较长的任务。

把下面的内容一次性写进项目文件夹的 CLAUDE.md：

```text
# Blender
- Blender path: /Applications/Blender.app/Contents/MacOS/Blender (Mac). Change it for Windows or Linux.
- Run scripts as: blender -b scene.blend --python script.py
- Keep every step as its own .py file so it can be rerun after any change.
- Units: metres, real size. Origin at the base centre. Z is up.
- After every change: render a 768 px preview, open it, list what is wrong.
- Max 3 fix rounds per part, then stop and show me.
```

```caption
# Blender
- Blender 路径：/Applications/Blender.app/Contents/MacOS/Blender（Mac）。Windows 或 Linux 请相应修改。
- 脚本运行方式：blender -b scene.blend --python script.py
- 每一步都保存为单独的 .py 文件，这样任何修改之后都能重新运行。
- 单位：米，真实尺寸。原点位于底部中心。Z 轴朝上。
- 每次修改后：渲染一张 768 px 的预览图，打开它，列出有问题的地方。
- 每个部件最多修正 3 轮，然后停下并给我看。
```

该用哪个 Claude：

```text
MODEL       USE IT FOR
──────────  ─────────────────────────
Opus 5.5    almost everything
Fable 5.2   long jobs, whole scenes,
            leading Opus agents
Sonnet 5.5  simple parts, variants
```

有一些免费工具能让 Claude 在下面的每一步都做得更好，从重拓扑到 UV 和 LOD 都有涉及。这份清单是一个不错的起点：

![视频截图：Blender 视口中，一个身穿蓝红相间盔甲、披着红色披风的超级英雄角色站在灰蓝色背景前；右上角是同一角色双臂平举的参考图。](../../assets/images/make-anything-in-3d-with-claude-and-blender/03-kensei-tools.jpg)

视频：[在 X 上观看原视频（约 25 秒）](https://x.com/0xKense1/status/2123879132090245223)

---

## 唯一的原则：代码、生成器，还是你自己

在写任何提示词之前，先决定形状从哪里来。

```text
Could you measure it with a ruler?
  YES → CLAUDE + CODE
        consoles, phones, furniture,
        cars, buildings, weapons
  NO
  ▼
Would you have to sculpt it?
  YES → 3D GENERATOR
        faces, animals, monsters,
        cloth folds. Then Claude
        cleans, rigs and animates it
  NO
  ▼
Is it about the look or feel?
  → YOU
    which version, the light,
    when it's done
```

Claude 不擅长照着图片还原雕刻出来的形状：用代码构建的角色，做出来看起来像个玩具机器人。大多数好的场景会把三者结合起来，比如在一个用代码搭建的房间里放一个生成的角色，再由你来决定镜头怎么拍。

---

## 1. 给 Claude 一份它能测量的参考

大多数人的第一次尝试就是在这里失败的。AI 生成的产品图带有透视和阴影，而且各个视图之间互不一致。Claude 能看到这张图，却没法测量它，于是只能靠猜，结果部件就悬在半空中。

先拿到平面视图。可以让任何图像工具生成，也可以使用正面直拍的真实照片：

```text
Orthographic front view of [object], exactly front-on, no perspective.
Plain white background, flat light, no shadows, no reflections.
Same scale as the side and top views. Nothing cut off at the edges.
```

```caption
[object] 的正交前视图，完全正面，无透视。
纯白背景，平光，无阴影，无反射。
与侧视图和顶视图保持相同比例。边缘处不要有任何部分被裁掉。
```

然后让 Claude 在开始构建任何东西之前先写出数字：

```text
Read front.png, side.png and top.png. Before modelling anything, write parts.json:
every part of the [object] with its size in cm, its position from the base centre,
its colour and material, and which part it attaches to.
Show me the list and wait for my OK.
```

```caption
读取 front.png、side.png 和 top.png。在建模之前，先写出 parts.json：
列出 [object] 的每一个部件，包括其尺寸（单位：厘米）、相对于底部中心的位置、
颜色和材质，以及它连接到哪个部件。
把这份清单给我看，等我确认。
```

这份清单要亲自检查。这里的数字要是错了，只需改一行就能修正；等到建模之后，就要推倒重做。

如果你知道任何一个真实尺寸，就告诉 Claude：一张银行卡是 85.6 × 54 mm，一扇门大约 2 m 高。其他一切都可以据此按比例推算。

---

## 2. 硬表面物体，逐个部件来做

```text
reference
    ▼
parts.json ── you check the numbers
    ▼
build one part ◀───────┐
    ▼                  │
render, compare        │
    ├── wrong: fix ────┤ max 3
    ▼ right            │
next part ─────────────┘
    ▼ all parts done
assembly check by numbers
```

每条提示词只做一个部件，而且每次都开一个新会话。如果用一条提示词做整个物体，每次修正都会重新渲染所有东西，截图会塞满 Claude 的上下文，直到它开始忘记最开始做的那些部件。

```text
Build part "[name]" from parts.json in a Blender script.
Use primitives and modifiers: bevel the hard edges, mirror what is symmetric,
array what repeats. No downloaded models.
Render it next to the reference from the same angle and list the differences in cm.
Fix and rerender, max 3 rounds.
```

```caption
在 Blender 脚本中，根据 parts.json 构建部件「[name]」。
使用基本体和修改器：硬边加倒角，对称部分用镜像，重复部分用阵列。不要使用下载的模型。
从相同角度把它和参考图并排渲染，并用厘米列出差异。
修正后重新渲染，最多 3 轮。
```

所有部件都做好之后，除了用眼睛看，还要用数字检查装配结果：

```text
Load all parts. For every part print the gap to the part it attaches to
(must be 0, nothing floating), any overlaps, the total triangle count
and the overall size against parts.json.
Render front, side and 3/4 views and open them.
```

```caption
加载所有部件。对每个部件，打印它与所连接部件之间的间隙
（必须为 0，不能有悬空）、是否有重叠、三角形总数，
以及对照 parts.json 的整体尺寸。
渲染前视图、侧视图和 3/4 视图，并打开查看。
```

至于爆炸图，这种镜头最能让人停下滑动的手指：

```text
Make an exploded view: move every part outward along the axis it was assembled on,
in assembly order, with even gaps. Keep the camera fixed. Render it.
```

```caption
制作爆炸图：按装配顺序，将每个部件沿其装配轴向外移动，
间距保持均匀。摄像机固定不动。然后渲染。
```

更大的物体也是同样的思路，只是需要更多帮手。下面这个例子中，Fable 5.2 带领三个 Opus 5.5 智能体，用大约 7 小时从零做出了一把玻璃键盘：

![视频截图：一把透明玻璃键盘的爆炸分解效果，紫色背景前，各层部件悬浮分离，包括透明键帽、带金色触点的电路层、半透明底板和金属框架，右下角有「𝕏 @MrTacticalX」水印。](../../assets/images/make-anything-in-3d-with-claude-and-blender/04-glass-keyboard.jpg)

视频：[在 X 上观看原视频（约 32 秒）](https://x.com/MrTacticalX/status/2121671659371585638)

同样的思路还可以扩展到一个 100 英尺高的行走机器人，它是根据一张参考图完全用代码构建的：

![视频截图：黑色背景中，一个深色的多足机械机器人剪影，机身带有多条细长的腿和机械臂。](../../assets/images/make-anything-in-3d-with-claude-and-blender/05-walking-robot.jpg)

视频：[在 X 上观看原视频（约 87 秒）](https://x.com/apekshik/status/2122464141990588795)

---

## 3. 建筑与整条街道

不要去建十栋房子。让 Claude 写一个生成器，想要多少就能生成多少：

```text
Write buildings.py: one function per building type (house, shop, tower) with
width, depth, floors, roof type and colour as parameters. Windows and doors placed
by rule, flat colours. Build 10 variants from different seeds, line them up,
render the row and open it.
```

```caption
编写 buildings.py：每种建筑类型（住宅、商店、塔楼）对应一个函数，
参数包括宽度、进深、楼层数、屋顶类型和颜色。门窗按规则放置，使用纯色。
用不同的随机种子生成 10 个变体，排成一排，
渲染这一排并打开查看。
```

然后是一条街道：

```text
Write street.py: a 200 m street with pavements, kerbs, lamp posts every 25 m,
parked cars and trees. Place buildings from buildings.py along both sides
with random seeds, no two neighbours the same. Add a sun and render from eye height.
```

```caption
编写 street.py：一条 200 m 长的街道，带人行道、路缘、每隔 25 m 一根的路灯、
停放的汽车和树木。用随机种子将 buildings.py 中的建筑沿街道两侧摆放，
相邻的两栋不能相同。加上太阳，从人眼高度渲染。
```

```text
buildings.py  one function per type
    ▼
10 variants   different seeds
    ▼
street.py     200 m, props, 2 sides
    ▼
district.py   streets on a grid
```

建筑和街道道具要用代码来做。图生 3D 的生成器返回的几乎都是接近正方体的形状，所以一辆公交车或一段围栏被拉伸到真实长度后，会变得扁平而模糊。

看看生成器方法能做到什么程度：一座拥有 2,538 个资产的完整迈阿密风格小镇：[原帖](https://x.com/i/status/2123905539063336984)

---

## 4. 角色与生物

在这里，形状由生成器来做，之后的一切都交给 Claude。

```text
1  turnaround sheet  A-pose, empty hands
2  3D generator      Tripo, Hunyuan3D
3  import, clean     scale, normals
4  joints            on a 5 cm grid
5  armature, weights
6  pose test         find the stretch
7  animations
8  export
```

画一张生成器能读懂的设定图：

```text
Character turnaround sheet: front, side, back. Orthographic, same height,
A-pose with arms away from the body, legs apart, empty hands.
Light grey background, flat even light, no shadows.
```

```caption
角色三视图设定图：正面、侧面、背面。正交视图，高度一致，
A 字姿势，双臂离开身体，双腿分开，双手空着。
浅灰色背景，均匀平光，无阴影。
```

在 Tripo、Hunyuan3D 或其他工具中生成模型，然后把它导入 Blender：

```text
Import model.glb. Face it forward, feet on the floor, height [1.8] m, apply transforms.
Merge duplicate vertices, recalculate normals, list holes and loose parts.
Make a copy reduced to [20,000] triangles that keeps the textures.
Render front and back and open them.
```

```caption
导入 model.glb。使其面朝前方，双脚踩地，身高 [1.8] m，应用变换。
合并重复顶点，重新计算法线，列出孔洞和游离部件。
复制一份，在保留贴图的前提下减面到 [20,000] 个三角形。
渲染正面和背面，并打开查看。
```

然后是骨骼和第一次测试：

```text
Find the joints on front and side renders with a 5 cm grid: hips, spine, neck, head,
shoulders, elbows, wrists, knees, ankles. Build an armature on them with standard
bone names and bind the mesh. Pose test: arms up, a step, head turned.
Render each pose and show me where the mesh stretches.
```

```caption
在带有 5 cm 网格的正面和侧面渲染图上找出关节：髋部、脊柱、颈部、头部、
肩、肘、腕、膝、踝。在这些位置用标准骨骼名称搭建骨架，并绑定网格。
姿势测试：双臂上举、迈一步、转头。
渲染每个姿势，并向我展示网格被拉伸的地方。
```

手臂移动时衣服被拉伸，是生成角色最常见的问题。解决办法是按身体部位设定权重规则，[@0xKense1](https://x.com/0xKense1) 对此有一步步的讲解：

![嵌入文章的封面图：左侧写着「OPUS 5.5 + BLENDER」「3D Models: Full Course」「by Kensei」；右侧是一个角色模型和一只猫的模型，各自一半为原始贴图，一半叠加了骨骼和彩色的部件分割线。](../../assets/images/make-anything-in-3d-with-claude-and-blender/06-kensei-article-cover.jpg)

[Create 3D Game Models for Free: Opus 5.5 + Blender + Tripo (15 Steps)](https://x.com/0xKense1/status/2118717647357395170)

---

## 5. 材质、灯光与产品图

好模型配上糟糕的灯光，看起来也会很廉价。这一步能让渲染图看起来像照片。

```text
Give every part a procedural material: matte plastic, brushed metal, glossy black,
rubber, glass. No image textures. Small roughness variation so nothing looks
perfectly clean.
```

```caption
给每个部件赋予程序化材质：哑光塑料、拉丝金属、亮面黑、
橡胶、玻璃。不使用图像贴图。加入细微的粗糙度变化，让一切看起来
不至于完美无瑕。
```

```text
         RIM (behind)
              │
              ▼
KEY ──▶   OBJECT   ◀── FILL
big, soft,    ▲        half the
45° left      │        key, right
         CAMERA 85 mm
```

```text
Set up a studio product shot: dark grey seamless background, one large soft key light
at 45 degrees, a fill light at half strength on the other side, a rim light behind.
Camera at 85 mm, slight depth of field on the hero part.
Render in Cycles on the GPU with denoising, 1920x1080. Open it.
```

```caption
搭建摄影棚产品图：深灰色无缝背景，一盏位于 45 度角的大型柔光主灯，
另一侧放一盏强度为主灯一半的补光灯，背后放一盏轮廓光。
摄像机使用 85 mm 镜头，对主体部件略加景深。
在 GPU 上用 Cycles 渲染并开启降噪，分辨率 1920x1080。打开查看。
```

如果渲染图看起来很平，每次只要求改一处（比如「主灯更大、更近一些」「轮廓光更暖一些」），而不是重新搭一套。

对于你喜欢的电影或游戏场景，同样适用。把那一帧画面交给 Claude，让它重建出来：

![视频截图：一条狭窄昏暗的砖墙小巷，一个骑摩托车的人亮着车灯从巷中驶来，天空中有一个发光的绿色螺旋图案，整体呈像素化的复古游戏画风。](../../assets/images/make-anything-in-3d-with-claude-and-blender/07-scene-recreation.jpg)

视频：[在 X 上观看原视频（约 32 秒）](https://x.com/isupportaiart/status/2114321001672831048)

至于转盘展示，这是最简单、而且每次都有效的视频：

```text
Turntable: rotate the object 360 degrees over 240 frames at 30 fps, smooth start
and stop, camera fixed. Render an Eevee preview first. If I approve it, render
the final in Cycles.
```

```caption
转盘展示：在 240 帧内让物体旋转 360 度，帧率 30 fps，起停平滑，
摄像机固定。先用 Eevee 渲染预览；如果我认可，再用 Cycles 渲染最终版本。
```

```text
ENGINE  SPEED        USE IT FOR
──────  ───────────  ─────────────
Eevee   sec / frame  previews
Cycles  min / frame  final renders
```

---

## 6. 动画与短片

Claude 用代码做动画，所以你可以像跟人描述一样描述动作：什么在动、什么时候动、动得多快。

对于物体，装配动画的效果最好：

```text
Animate the assembly: start from the exploded view, bring parts in one at a time in
reverse assembly order, 12 frames per part, ease out, a small overshoot on the
last frame. Slow camera push-in over the whole clip. Eevee preview first.
```

```caption
制作装配动画：从爆炸图开始，按装配的逆序让部件逐个进入，
每个部件 12 帧，使用缓出，最后一帧略带过冲。
整段动画中摄像机缓慢推进。先用 Eevee 预览。
```

短片则从分镜表开始：

```text
Write a shot list for a [30]-second film about [story]: for each shot the camera
position and lens, what moves, and the length in frames. Wait for my OK.
Then build one shot per script, render each as an Eevee preview and show me.
```

```caption
为一部关于 [story] 的 [30] 秒短片写一份分镜表：每个镜头写明摄像机
位置和焦距、运动内容，以及帧数时长。等我确认。
然后每个镜头单独写一个脚本构建，分别渲染成 Eevee 预览给我看。
```

```text
shot list ──▶ your OK
    ▼
one script per shot
    ▼
Eevee previews ── not right? change
    ▼ OK
Cycles final
```

在进行任何最终渲染之前，先确认预览没问题。一部 Cycles 短片可能要渲染好几个小时，最终渲染之后再修改，就意味着要重新渲染一遍。

要做好反复修改的准备。下面这个作品在 Claude Code 中配合 Blender 经历了 9 轮反馈：

![视频截图：浅灰色背景上，一个透明外壳的涡轮增压器类机械装置居中展示，外面包着虚线框和十字准线，四周叠加了类似扫描界面的标注，如「TRK SCAN」「MAX 54°C」「CLASS TURBO 44 PARTS ACQ 12%」，右侧有一条彩色刻度条。](../../assets/images/make-anything-in-3d-with-claude-and-blender/08-turbo-revisions.jpg)

视频：[在 X 上观看原视频（约 10 秒）](https://x.com/AmirMushich/status/2121982602122760352)

而这是目前能达到的上限：用 Fable 5.2 通过一条提示词做出一部 2 分钟的 4K 短片，所有资产都用 Python 构建，耗时约 4.5 小时：

![视频截图：一个阳光照进的房间，木桌上放着一台笔记本电脑、一摞书、插着干枝的花瓶、白色马克杯、台灯和笔记本，旁边有一盆绿植，墙上挂着一幅红日图案的画和一排彩色书脊的书架。](../../assets/images/make-anything-in-3d-with-claude-and-blender/09-fable-film.jpg)

视频：[在 X 上观看原视频（约 2 分钟 19 秒）](https://x.com/rileybrown/status/2121642720045261185)

---

## 7. 导出：游戏、网站、3D 打印

```text
TARGET     FORMAT  CHECK AFTER IMPORT
─────────  ──────  ──────────────────
website    GLB     size, 1024 px tex
Unity, UE  FBX     scale 1, bones
Roblox     FBX     <20k tris per mesh
3D print   STL     closed, walls 2 mm+
```

用于网站（three.js 等）：

```text
Export a GLB with modifiers applied, one node per part, names kept.
Then make a web copy: reduce to [100,000] triangles, textures at 1024 px,
compress it. Print both file sizes.
```

```caption
导出一个 GLB，应用修改器，每个部件一个节点，保留名称。
然后制作一个网页用副本：减面到 [100,000] 个三角形，贴图设为 1024 px，
并进行压缩。打印两个文件的大小。
```

用于 Unity 或 Unreal：

```text
Export an FBX: mesh, armature and all animations, scale 1, Add Leaf Bones off.
Import it back into an empty scene, play every animation and print the bone count,
triangle count and height.
```

```caption
导出一个 FBX：包含网格、骨架和所有动画，缩放为 1，关闭 Add Leaf Bones。
重新导入到一个空场景中，播放每一个动画，并打印骨骼数量、
三角形数量和高度。
```

下面是一个在 Blender 中搭建、并用 Opus 5.5 导入 Unreal Engine 5 的完整房间，全程没有人手动打开过 3D 软件：

![视频截图：一个杂乱的办公室或工作室，百叶窗透进阳光，屋里有皮椅、多台显示器、堆满文件的置物架、纸箱和散落的杂物，画面略带模糊。](../../assets/images/make-anything-in-3d-with-claude-and-blender/10-room-unreal.jpg)

视频：[在 X 上观看原视频（约 47 秒）](https://x.com/rewind02/status/2111849852350894319)

还有一个真正能玩的游戏，用 Opus 5.5、Blender 和 Unreal 制作：

![视频截图：俯视视角下的一片草地，中间有一个小池塘，周围是树木和几条小路，画面略带模糊。](../../assets/images/make-anything-in-3d-with-claude-and-blender/11-playable-game.jpg)

视频：[在 X 上观看原视频（约 82 秒）](https://x.com/dhruvalgolakiya/status/2115106296794104086)

用于 Roblox 时，每个网格要控制在 20,000 个三角形以内，导入后要检查尺寸，因为导入器可能会把整个文件重新缩放。

用于 3D 打印：

```text
Prepare [object] for 3D printing: one closed mesh, no holes, no inside faces,
walls at least 2 mm thick, flat base. Run the 3D-Print Toolbox checks and fix
what fails. Export STL in millimetres.
```

```caption
为 3D 打印准备 [object]：一个封闭网格，没有孔洞，没有内部面，
壁厚至少 2 mm，底部平整。运行 3D-Print Toolbox 检查，并修复
未通过的项目。以毫米为单位导出 STL。
```

---

## 出问题时

```text
parts float or overlap
  → flat views + parts.json (1)
"done", but nothing in the scene
  → list objects after each change
forgets earlier parts
  → 1 part per session, 768 px
black faces, odd shading
  → recalculate normals
pink objects in the render
  → pack textures into the .blend
black render
  → test light, camera not inside
boolean leaves holes
  → Exact solver, cut, then bevel
wrong size after export
  → apply transforms first
clothes stretch on the rig
  → weights by body part (4)
Blender MCP stops answering
  → click Connect again (N panel)
```

同一时间只能有一个 Claude 会话连接到 Blender MCP，所以如果 Connect 一直失败，就关掉另一个会话。

---

## 总结

现在做 3D 不必再去学 Blender 的各种按钮了。通过 Blender MCP 或 Claude Code 把 Claude 配置好一次，然后决定每个形状从哪里来：能测量的用代码，需要雕刻的用生成器。给 Claude 平面参考图和真实数字，一次只做一个部件，并检查每一张渲染图。同样的循环也适用于街道、角色、产品图、动画，以及导出到游戏、网站或打印机。

```text
SETUP   MCP to watch, Claude Code
        for big jobs
DECIDE  ruler → code
        sculpt → generator
        taste → you
REF     flat views + parts.json
BUILD   1 part, render, fix x3
SCALE   generators for streets
CHAR    generate, clean, rig, test
LOOK    3 lights, 85 mm, Cycles
MOVE    shot list, Eevee, Cycles
SHIP    GLB web, FBX engine,
        STL print, check again
```

留给你的，是知道自己想要什么，并把它清楚地表达出来。
