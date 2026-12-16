---
title: 如何搭建一座好得吓人的 AI UGC 工厂
pubDatetime: 2026-12-09T08:14:00+08:00
author: MAX（@maxxmalist）
sourceType: translation
translationOf: https://x.com/maxxmalist/status/2130456123563991148
tags:
  - AI 智能体
  - 译文
description: 翻译转载 MAX（@maxxmalist）原文：一份打造逼真 AI UGC 角色的完整指南。用 Nano Banana 3 塑造角色和静帧，用角色参考图和锚点包锁住她的脸，用 HappyWan 按带时间的节拍让她动起来，再让 Grok Bot 每天自动跑格式研究、批量写提示词、生成草稿和记录成本，并附全套可复制的提示词与成本算法。
ogImage: ../../assets/images/dangerously-good-ai-ugc-factory/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How to Build a Dangerously Good AI UGC Factory](https://x.com/maxxmalist/status/2130456123563991148)，作者 MAX（[@maxxmalist](https://x.com/maxxmalist)），发布于 2026 年 12 月 9 日 08:14（北京时间）。

---

![封面图：五张竖幅人像并排拼接，分别是穿米色毛衣说话的长发女性、戴粉色发带往脸上滴精华的女性、在华丽餐厅里坐在一盘菜前的女性、靠在沙发上的卷发女性，以及穿红衣涂口红的女性；中间压着白色大字「NANO BANANA 3 + HAPPYWAN」和荧光黄大字「FULL COURSE」（完整课程）。](../../assets/images/dangerously-good-ai-ugc-factory/01-cover.jpg)

这是一份完整指南，教你打造一个逼真的 AI UGC 角色，让她在各个片段里始终保持同一张脸，以低至 0.50 美元的成本让她动起来，再把每天的生产循环交给 Grok Bot。

如果你坚持看到最后，把整套工作流搭起来，你就会拥有一个角色、一条片段生产管线，以及一套不用你盯着也能持续运转的每日流程。

![示例图：健身房里的手机超广角高角度自拍。一位深棕色头发的年轻女性戴着浅粉色头戴式耳机，穿黑色拉链运动外套和带光泽的海军蓝紧身裤，坐在髋外展器上嘟嘴看向镜头，背景是瓷砖与木纹地板、力量架和跑步机。](../../assets/images/dangerously-good-ai-ugc-factory/02-gym-selfie.jpg)

大多数人做 AI UGC 失败，是因为他们把视频模型当成老虎机。他们打开一个工具，要它同时干三份活：在一条提示词里捏出一张脸、搭出一个房间、指挥镜头，还要渲染字幕。结果每次看起来都很假。

优势不在于某条神奇的一行提示词，而在于你围绕模型搭起来的那套系统。

一年前，难点在于让一张 AI 生成的脸撑过三秒钟的动作而不崩坏。这一关已经过去了。HappyWan 以每秒 0.05 美元的价格上线，Nano Banana 3 紧随其后发布。现在真正的功夫在于：让她的脸在每个片段里都保持锁定，并搭起一套可重复的循环，让你在忙别的事时也能持续产出。

每当一条爆款 HappyWan 健身房片段火起来，视频提示词就会被分享出来。而回复区总在追问缺失的另一半：「角色参考图用的是什么提示词？」

然而没人把它贴出来！！

所以我写了这份指南，就是我自己从零起步时想要的那种。它分为六个部分，每一部分都附有可以直接复制粘贴进工具的提示词。

在动任何提示词之前，先说说为什么要把工作拆给三个工具，而不是逼一个模型包办一切：

- Nano Banana 3（NB3）负责脸和静帧。它是 Google 最新的图像模型（API id 为 gemini-nano-banana-3）。根据 Google 自己的模型卡，它在角色一致性上胜过 Nano Banana 2.1 和 GPT-Image-2.5，多轮编辑时能保持画面其余部分不变，单次调用最多可接收 4 个角色参考。
- Higgsfield 上的 HappyWan 负责动作和声音。它在一个模型里就能搞定文生视频、图生视频、参考生视频、编辑和延长，单次生成时长从 2 秒到 45 秒不等，还带原生音频。480p 下每秒 0.05 美元，1080p 下每秒 0.20 美元。
- Grok Bot 是运营者。它研究爆款格式，拆解成功案例，批量撰写提示词，调用你的 NB3 和 HappyWan API，记录你的花费，并按计划运行整个循环。

一个工具塑造这个人，一个工具让她动起来，一个工具负责打理整间铺子。

![流程图：「The 6-step daily loop」（每日 6 步循环）。Grok Bot 负责第 1 到 5 步，你负责第 6 步：1 格式研究（X 和 TikTok 上最近 48 小时的前 5 个格式）；2 节拍拆解（钩子、第一个剪辑点、镜头和开头 3 秒，只取结构、不取原话）；3 批量写提示词（10 条，带时间节拍）；4 生成（锚点包经 NB3 生成首帧，再交给 HappyWan，480p、10 秒、开启音频）；5 成本日志（每条草稿 480p、10 秒、0.50 美元，10 条共 5.00 美元）；6 你挑 2 条渲染 1080p，然后「明天早上 8 点再来一轮」。](../../assets/images/dangerously-good-ai-ugc-factory/03-daily-loop.jpg)

## 首先，选好每个工具在哪儿跑

别在配置上纠结。现在就定好每个模型在哪儿跑，免得回头在十个标签页之间切来切去。

Nano Banana 3（NB3）有三个地方可以跑：Gemini 应用（Pro 或 Ultra）、AI Studio，或者 Gemini API 付费层级。如果你今天只是测试你的第一个角色，Gemini 应用或 AI Studio 是最快的上手方式。等你把 Grok Bot 接入工作流之后，就要用 Gemini API 付费层级，模型 id 为 gemini-nano-banana-3。

HappyWan 最方便的运行地点是 Higgsfield。打开 Higgsfield，在视频模型里选 HappyWan，就可以开始了。你可以先从那里起步，完全不用碰 API。

等你想批量运行或自动化时，就用 Higgsfield API，这样 Grok Bot 就能替你调用 HappyWan。

至于 Grok Bot，把它当成你的运营经理。它在自己的电脑上执行任务，记住你的品牌和角色文件，并行启动多个子智能体，按计划运行例行任务，你给它哪个 API 的密钥，它就能调用哪个 API。

我建议你的第一个角色和前三个草稿先在 NB3 和 Higgsfield 里手动做，好亲身感受模型的脾性。等你知道好的产出长什么样了，再把钥匙交给 Grok Bot。

## 1. 打造一个看起来像真人的角色

![角色参考图：灰色影棚背景前，同一位戴浅粉色头戴式耳机、穿黑色拉链运动外套和海军蓝紧身裤、白色运动鞋的女性，依次以正面、四分之三侧面、侧面和背面全身站立；右侧竖排三张同一人的面部特写，表情分别为平静、微笑和嘟嘴。](../../assets/images/dangerously-good-ai-ugc-factory/04-reference-sheet.jpg)

AI UGC 被人半秒就划走，最大的原因跟动作毫无关系，而在于选角。

把 NB3 想象成一位选角导演。如果你走进试镜现场，要的是「一位置身戏剧化影棚灯光下的绝美健身模特」，你得到的就会是塑料般的皮肤、对称到完美的五官，以及那种人人一眼就能认出来的油亮 AI 光泽。

第一条规则：别用提示词召唤超模。你要的是自然的皮肤纹理、看得见的毛孔、淡淡的黑眼圈、飞起的碎发，以及略显刺眼的真实健身房灯光。零美颜滤镜。永远用 9:16 竖幅。

我还建议尽量用原生 2K 生成。你希望静帧里的每个毛孔和每缕散落的发丝都清晰锐利，这样等她动起来时，视频模型才有真实的纹理可以依托。

下面是一条入门角色提示词，你可以复制，并根据自己的细分领域加以调整：

```text
{
  "meta": {
    "aspect_ratio": "9:16",
    "style": "candid smartphone selfie, authentic UGC aesthetic, raw unedited photo",
    "camera_device": "iPhone 0.5x ultrawide lens",
    "shot_type": "extreme high-angle POV selfie, wide-angle perspective distortion"
  },
  "subject": {
    "demographics": "young woman in her early 20s",
    "appearance": {
      "face": "fair to light-medium skin with natural texture, subtle rosy blush on cheeks, defined full dark eyebrows, dark brown eyes looking directly up into the camera",
      "expression": "subtle confident pout, lips pressed forward slightly",
      "hair": "dark brown hair with a sleek middle part, pulled back smoothly with the length draping over her left shoulder",
      "makeup": "minimal natural gym makeup, light lip gloss, groomed brows"
    },
    "pose": {
      "body_position": "seated on a gym hip abductor machine, leaning slightly back against the black padded backrest",
      "legs": "legs spread wide in a V-shape resting against the machine's padded leg levers",
      "arms": "right arm extended straight up toward the camera lens to take the selfie, creating strong wide-angle foreshortening of the black sleeve in the lower-left foreground; left hand resting relaxed on the edge of the black seat next to her thigh",
      "head_tilt": "head tilted slightly toward her right shoulder, chin angled up toward the lens"
    },
    "outfit": {
      "top": "fitted black long-sleeve zip-up athletic jacket, partially unzipped at the chest, layered over a black scoop-neck sports bra",
      "bottoms": "dark navy blue athletic leggings with a subtle satin/sheen finish that reflects overhead light as a bright cobalt blue highlight along the thighs",
      "footwear": "white and metallic silver retro-style athletic running sneakers (chunky mesh/synthetic overlay design) with white ankle socks"
    },
    "accessories": {
      "headphones": "pastel light pink wireless over-ear headphones resting over her hair",
      "jewelry": "delicate thin gold chain necklace with a tiny minimalist cross pendant on her chest; small silver hoop earring barely visible beneath the right earcup"
    }
  },
  "environment": {
    "location": "commercial indoor gym",
    "foreground_equipment": "grey metallic hip abductor machine with black leatherette padded seat, backrest, and knee pads; dark grey metal weight-stack shroud visible on the far right edge",
    "flooring": "contrasting two-tone gym floor featuring beige mottled square ceramic tiles running diagonally across the center, bordered by warm medium-brown wood-grain vinyl planks in the bottom foreground and upper background",
    "background_details": "gym floor seen from above showing a black-and-silver hyperextension bench, a weight rack with a flat black bench and barbell plates, and a row of treadmills in the upper-left corner"
  },
  "lighting_and_color": {
    "lighting_type": "overhead commercial gym ceiling lights, warm-neutral artificial illumination",
    "highlights": "soft sheen on the forehead and cheekbones, bright specular reflection along the navy leggings and the smooth plastic of the pink headphones",
    "shadows": "natural, slightly diffused multi-directional shadows cast beneath the gym equipment and along the floor",
    "color_palette": "earthy browns, beige tile, matte black, metallic grey, deep navy/cobalt blue, and a soft accent of pastel pink"
  },
  "photography_technical": {
    "lens_characteristics": "13mm equivalent ultrawide smartphone lens, noticeable edge stretching and foreshortening on the extended arm and lower legs",
    "focus": "deep depth of field typical of a smartphone sensor, subject's face in crisp focus while background gym equipment remains clearly recognizable with minimal natural falloff",
    "image_quality": "authentic handheld smartphone capture, subtle high-ISO digital grain, natural skin pores, zero artificial smoothing or studio polish, realistic smartphone HDR"
  }
}
```

```caption
{
  "meta": {
    "aspect_ratio": "9:16",
    "style": "随手拍的手机自拍，真实的 UGC 质感，未经修饰的原图",
    "camera_device": "iPhone 0.5 倍超广角镜头",
    "shot_type": "极高角度的第一人称自拍，带广角透视畸变"
  },
  "subject": {
    "demographics": "二十出头的年轻女性",
    "appearance": {
      "face": "白皙到浅中等肤色，皮肤有自然纹理，脸颊带一点淡淡的红晕，眉毛浓密、轮廓清晰，深棕色眼睛直直向上望着镜头",
      "expression": "微微嘟嘴，带点自信，双唇轻轻前噘",
      "hair": "深棕色头发，利落的中分，向后梳得服帖，发尾搭在左肩上",
      "makeup": "健身房里的极简自然妆，薄薄一层唇彩，眉毛修整过"
    },
    "pose": {
      "body_position": "坐在健身房的髋外展器上，身体微微后靠在黑色软垫靠背上",
      "legs": "双腿大幅张开成 V 字，搭在器械带软垫的腿部杠杆上",
      "arms": "右臂笔直举向镜头自拍，让左下前景里的黑色袖子形成强烈的广角透视缩短；左手放松地搭在大腿旁黑色座椅的边缘",
      "head_tilt": "头微微偏向右肩，下巴朝镜头抬起"
    },
    "outfit": {
      "top": "修身的黑色长袖拉链运动外套，胸前拉链半开，里面是一件黑色圆领运动内衣",
      "bottoms": "深海军蓝运动紧身裤，带一点缎面光泽，顶灯照在大腿上，反射出明亮的钴蓝色高光",
      "footwear": "白色和金属银色的复古风跑鞋（厚实的网面与合成材料拼接设计），配白色短袜"
    },
    "accessories": {
      "headphones": "粉彩浅粉色的无线头戴式耳机，戴在头发上",
      "jewelry": "胸前一条纤细的金色细链项链，挂着一枚极简的小十字架吊坠；右耳罩下面隐约露出一只小银耳圈"
    }
  },
  "environment": {
    "location": "商业室内健身房",
    "foreground_equipment": "灰色金属髋外展器，配黑色人造革软垫座椅、靠背和护膝垫；最右侧边缘露出深灰色金属配重片护罩",
    "flooring": "对比鲜明的双色健身房地面：中间是斜向铺设的米色斑驳方形瓷砖，下方前景和上方背景则是温暖的中棕色木纹乙烯基地板",
    "background_details": "从上方俯视健身房地面，能看到一台黑银相间的山羊挺身架、一个配着黑色平凳和杠铃片的力量架，以及左上角的一排跑步机"
  },
  "lighting_and_color": {
    "lighting_type": "商业健身房的天花板顶灯，偏暖的中性人造光",
    "highlights": "额头和颧骨上有柔和的光泽，海军蓝紧身裤和粉色耳机光滑的塑料表面上有明亮的镜面反光",
    "shadows": "健身器材下方和地面上自然、略微漫射的多方向阴影",
    "color_palette": "大地棕、米色瓷砖、哑光黑、金属灰、深海军蓝和钴蓝，再加一抹柔和的粉彩粉色点缀"
  },
  "photography_technical": {
    "lens_characteristics": "等效 13mm 的手机超广角镜头，伸出的手臂和小腿有明显的边缘拉伸和透视缩短",
    "focus": "手机传感器典型的大景深，人物面部清晰锐利，背景里的健身器材依然清楚可辨，只有极轻微的自然虚化",
    "image_quality": "真实的手持手机拍摄，带一点高 ISO 数字噪点，皮肤毛孔自然，没有任何人工磨皮或影棚式修饰，真实的手机 HDR 效果"
  }
}
```

把这条提示词跑 4 到 6 个变体。别挑最漂亮的那个，要挑那张看起来像是你某个周二早上 6:30 真会在健身房碰到的人的脸。

接下来是回复区里没人分享的部分：角色参考图。

永远不要止步于一张正面照。如果视频模型只见过角色的正脸，那么她一转头，模型就只能去猜她的侧脸长什么样。到了第四秒，她的脸就是这么漂移成另一个人的。

把你选中的那张肖像作为参考图上传到 NB3，然后运行这条提示词：

```text
{
  "meta": {
    "aspect_ratio": "9:16",
    "style": "candid smartphone selfie, authentic UGC aesthetic, raw unedited photo",
    "camera_device": "iPhone 0.5x ultrawide lens",
    "shot_type": "extreme high-angle POV selfie, wide-angle perspective distortion"
  },
  "subject": {
    "demographics": "young woman in her early 20s",
    "appearance": {
      "face": "fair to light-medium skin with natural texture, subtle rosy blush on cheeks, defined full dark eyebrows, dark brown eyes looking directly up into the camera",
      "expression": "subtle confident pout, lips pressed forward slightly",
      "hair": "dark brown hair with a sleek middle part, pulled back smoothly with the length draping over her left shoulder",
      "makeup": "minimal natural gym makeup, light lip gloss, groomed brows"
    },
    "pose": {
      "body_position": "seated on a gym hip abductor machine, leaning slightly back against the black padded backrest",
      "legs": "legs spread wide in a V-shape resting against the machine's padded leg levers",
      "arms": "right arm extended straight up toward the camera lens to take the selfie, creating strong wide-angle foreshortening of the black sleeve in the lower-left foreground; left hand resting relaxed on the edge of the black seat next to her thigh",
      "head_tilt": "head tilted slightly toward her right shoulder, chin angled up toward the lens"
    },
    "outfit": {
      "top": "fitted black long-sleeve zip-up athletic jacket, partially unzipped at the chest, layered over a black scoop-neck sports bra",
      "bottoms": "dark navy blue athletic leggings with a subtle satin/sheen finish that reflects overhead light as a bright cobalt blue highlight along the thighs",
      "footwear": "white and metallic silver retro-style athletic running sneakers (chunky mesh/synthetic overlay design) with white ankle socks"
    },
    "accessories": {
      "headphones": "pastel light pink wireless over-ear headphones resting over her hair",
      "jewelry": "delicate thin gold chain necklace with a tiny minimalist cross pendant on her chest; small silver hoop earring barely visible beneath the right earcup"
    }
  },
  "environment": {
    "location": "commercial indoor gym",
    "foreground_equipment": "grey metallic hip abductor machine with black leatherette padded seat, backrest, and knee pads; dark grey metal weight-stack shroud visible on the far right edge",
    "flooring": "contrasting two-tone gym floor featuring beige mottled square ceramic tiles running diagonally across the center, bordered by warm medium-brown wood-grain vinyl planks in the bottom foreground and upper background",
    "background_details": "gym floor seen from above showing a black-and-silver hyperextension bench, a weight rack with a flat black bench and barbell plates, and a row of treadmills in the upper-left corner"
  },
  "lighting_and_color": {
    "lighting_type": "overhead commercial gym ceiling lights, warm-neutral artificial illumination",
    "highlights": "soft sheen on the forehead and cheekbones, bright specular reflection along the navy leggings and the smooth plastic of the pink headphones",
    "shadows": "natural, slightly diffused multi-directional shadows cast beneath the gym equipment and along the floor",
    "color_palette": "earthy browns, beige tile, matte black, metallic grey, deep navy/cobalt blue, and a soft accent of pastel pink"
  },
  "photography_technical": {
    "lens_characteristics": "13mm equivalent ultrawide smartphone lens, noticeable edge stretching and foreshortening on the extended arm and lower legs",
    "focus": "deep depth of field typical of a smartphone sensor, subject's face in crisp focus while background gym equipment remains clearly recognizable with minimal natural falloff",
    "image_quality": "authentic handheld smartphone capture, subtle high-ISO digital grain, natural skin pores, zero artificial smoothing or studio polish, realistic smartphone HDR"
  }
}
```

```caption
{
  "meta": {
    "aspect_ratio": "9:16",
    "style": "随手拍的手机自拍，真实的 UGC 质感，未经修饰的原图",
    "camera_device": "iPhone 0.5 倍超广角镜头",
    "shot_type": "极高角度的第一人称自拍，带广角透视畸变"
  },
  "subject": {
    "demographics": "二十出头的年轻女性",
    "appearance": {
      "face": "白皙到浅中等肤色，皮肤有自然纹理，脸颊带一点淡淡的红晕，眉毛浓密、轮廓清晰，深棕色眼睛直直向上望着镜头",
      "expression": "微微嘟嘴，带点自信，双唇轻轻前噘",
      "hair": "深棕色头发，利落的中分，向后梳得服帖，发尾搭在左肩上",
      "makeup": "健身房里的极简自然妆，薄薄一层唇彩，眉毛修整过"
    },
    "pose": {
      "body_position": "坐在健身房的髋外展器上，身体微微后靠在黑色软垫靠背上",
      "legs": "双腿大幅张开成 V 字，搭在器械带软垫的腿部杠杆上",
      "arms": "右臂笔直举向镜头自拍，让左下前景里的黑色袖子形成强烈的广角透视缩短；左手放松地搭在大腿旁黑色座椅的边缘",
      "head_tilt": "头微微偏向右肩，下巴朝镜头抬起"
    },
    "outfit": {
      "top": "修身的黑色长袖拉链运动外套，胸前拉链半开，里面是一件黑色圆领运动内衣",
      "bottoms": "深海军蓝运动紧身裤，带一点缎面光泽，顶灯照在大腿上，反射出明亮的钴蓝色高光",
      "footwear": "白色和金属银色的复古风跑鞋（厚实的网面与合成材料拼接设计），配白色短袜"
    },
    "accessories": {
      "headphones": "粉彩浅粉色的无线头戴式耳机，戴在头发上",
      "jewelry": "胸前一条纤细的金色细链项链，挂着一枚极简的小十字架吊坠；右耳罩下面隐约露出一只小银耳圈"
    }
  },
  "environment": {
    "location": "商业室内健身房",
    "foreground_equipment": "灰色金属髋外展器，配黑色人造革软垫座椅、靠背和护膝垫；最右侧边缘露出深灰色金属配重片护罩",
    "flooring": "对比鲜明的双色健身房地面：中间是斜向铺设的米色斑驳方形瓷砖，下方前景和上方背景则是温暖的中棕色木纹乙烯基地板",
    "background_details": "从上方俯视健身房地面，能看到一台黑银相间的山羊挺身架、一个配着黑色平凳和杠铃片的力量架，以及左上角的一排跑步机"
  },
  "lighting_and_color": {
    "lighting_type": "商业健身房的天花板顶灯，偏暖的中性人造光",
    "highlights": "额头和颧骨上有柔和的光泽，海军蓝紧身裤和粉色耳机光滑的塑料表面上有明亮的镜面反光",
    "shadows": "健身器材下方和地面上自然、略微漫射的多方向阴影",
    "color_palette": "大地棕、米色瓷砖、哑光黑、金属灰、深海军蓝和钴蓝，再加一抹柔和的粉彩粉色点缀"
  },
  "photography_technical": {
    "lens_characteristics": "等效 13mm 的手机超广角镜头，伸出的手臂和小腿有明显的边缘拉伸和透视缩短",
    "focus": "手机传感器典型的大景深，人物面部清晰锐利，背景里的健身器材依然清楚可辨，只有极轻微的自然虚化",
    "image_quality": "真实的手持手机拍摄，带一点高 ISO 数字噪点，皮肤毛孔自然，没有任何人工磨皮或影棚式修饰，真实的手机 HDR 效果"
  }
}
```

拿到这张参考图之后，再用 Google 官方也推荐的 360 度视图技巧：逐个生成各个角度（正面、左侧四分之三、侧面、全身），并在每一轮新生成时，把已经生成的图片作为参考重新喂回去。

五宫格很适合快速目测，确认一切都对得上。真正用来做动画的，是那些单独的单角度照片。

这里还有一点值得知道：NB3 每次请求最多接收 14 张参考图，其中最多 4 张可以是角色，最多 10 张可以是物品。也就是说，一旦角色锁定了，你还可以把那罐补剂、那个摇摇杯或那只健身包也锁定下来，让你的产品同样不会在片段之间变形。

第 1 部分的经验法则：真实的瑕疵每一次都胜过影棚式的完美。

## 2. 用锚点包锁住她的脸

![场景静帧：同一位戴浅粉色耳机、穿黑色运动外套和海军蓝紧身裤的女性出现在四个健身房场景中：坐在长凳上拿着摇摇杯，站在哑铃架旁，坐在器械上举手自拍，以及手扶耳机站在器械旁。](../../assets/images/dangerously-good-ai-ugc-factory/05-anchor-scenes.jpg)

拿到一张好肖像很容易。要在三十个场景里保持一模一样的脸，才是大多数工作流崩盘的地方。

这就像把一本品牌风格手册交给一位新设计师。如果你让他们照着截图的截图的截图去复制，logo 就会糊成一团。你得始终让他们从原始文件里取用。

从你在第 1 部分生成的所有干净的单角度图片里，挑出 3 到 4 张最清晰、最一致的。把它们放进一个文件夹，称之为你的锚点包。

这 3 到 4 个文件就是你的原始文件。从现在起，每一次生成都要用上它们。永远不要用一张模糊的、隔了三代的产出作为新场景的参考，因为身份漂移正是从那里开始的。

当你想把她放进新场景时，就用 NB3 的多轮编辑，一次只改一处。不要要求它在一轮里同时改服装、地点、姿势和光线。一步一步把它引过去：

```text
Turn 1: place the woman from the anchor pack in a commercial gym next to the dumbbell rack, 9:16 iphone look

Turn 2: change only her top to a faded sage cropped tank, keep her face, hair, lighting and background identical

Turn 3: change only her pose so one hand rests on a black weight bench, keep everything else identical
```

```caption
第 1 轮：把锚点包里的这位女性放进一家商业健身房，站在哑铃架旁边，9:16 的 iPhone 拍摄质感

第 2 轮：只把她的上衣换成一件褪色的鼠尾草绿短款背心，她的脸、头发、光线和背景保持完全一致

第 3 轮：只改变她的姿势，让她一只手搭在一张黑色举重凳上，其余一切保持完全一致
```

这一步你真正在做的，是为 HappyWan 准备首帧。

静帧只要遵守四条简单规则，动起来就会干净得多：

1. 让主体在画面里足够大、足够清晰。
2. 让她的脸完整可见（不戴墨镜，不让头发遮住半张脸，不把手托在下颌上）。
3. 加入一些能自然动起来的东西，比如马尾、宽松的布料或包带。
4. 用与最终片段完全相同的 9:16 竖幅比例生成，不加厚重的滤镜，也不要把文字直接生成在图里。

在花一分钱给任何静帧做动画之前，先做一个 10 秒钟的质量检查：

- 脸：鼻子、下颌线和眼距是否与锚点包一致？
- 标记：雀斑、痣和小纹身是否在同样的位置？
- 头发：长度、颜色和马尾高度是否一致？
- 服装：肩带是否一样，手表是否戴在同一只手腕上？

跟你说句大实话（因为那些炒作帖最爱跳过这一部分）：Google 自己的模型卡写明，角色一致性「并不总是完美的」，而且左右仍然会被弄混。

所以我不建议在视频模型里去挽救一张略有偏差的静帧。如果某一帧没通过这 4 项检查，就回到 NB3 重新生成。糟糕的首帧，动起来之后永远不会自己变好。

第 2 部分的经验法则：永远参考锚点包，永远不要参考复制品的复制品。

## 3. 在 HappyWan 里让她动起来

![视频截图：深色墙面的健身房里，那位戴浅粉色耳机、穿黑色运动外套和海军蓝紧身裤的女性站在力量架前，俯身用一条白毛巾垫着杠铃杆，脚下是绿色人造草皮。](../../assets/images/dangerously-good-ai-ugc-factory/06-video-frame.jpg)

视频：[在 X 上观看原视频（约 16 秒）](https://x.com/maxxmalist/status/2130456123563991148)

现在你有了一个看起来很真实的角色，以及干净的 9:16 静帧。是时候让她动起来了，而且不能让她的胳膊变成意大利面。

把 HappyWan 想象成片场的摄影师。如果你含糊地丢出一堆空泛的形容词（「电影感、充满活力、真实的健身房氛围」），摄影师就只能去猜，把镜头甩得乱七八糟，毁掉这个镜头。如果你用简单的动词报出确切的节拍，拍出来的画面就像是有人把 iPhone 靠在水瓶上录的。

首先，在 HappyWan 里选好模式：

- 首帧模式（图生视频）：当你希望片段从你那张 NB3 静帧原样开场时，这是追求纯粹真实感的最佳选择。这里的黄金法则很简单：不要重新描述她的脸、她的服装或健身房。模型已经看到图片了。提示词里只写动作、镜头行为和声音。
- 参考模式（参考生视频）：当你想在一个片段里做硬切、拍出多个角度时，这是最佳选择，就像那些爆款健身房视频一样。上传你的锚点包，给每张图片分配一个明确的任务，比如 @image1 = identity, face, hair, outfit, ignore background（@image1 负责身份、脸、头发和服装，忽略其背景）。参考模式每次请求最多接收 50 张图片、10 段视频和 10 段音频。

需要 20 秒的片段而不是 10 秒？你有两个选择。HappyWan 单次最多能生成 45 秒，或者你也可以截取第 1 段的最后一帧，作为第 2 段的首帧，干净利落地延长场景。

每一次都用这几项设置：

- 画幅比例：9:16
- 时长：明确设为 8 秒或 10 秒。不要留在自动时长上，因为自动时长可能会按你根本没要的额外秒数收费。
- 分辨率：所有草稿都用 480p 跑（每秒 0.05 美元）。找到真正行得通的动作和节奏，然后只把胜出的片段用 1080p 重新渲染（每秒 0.20 美元）。
- 音频：打开它，并描述房间的声音。如果音频一栏留空，你得到的就是模型随便猜出来的奇怪背景噪音。

一旦超过大约 8 秒，就别再写一大段动作描述了。要写带时间的节拍。每个节拍都以一个清晰的动词开头，每个节拍只有一个动作，只要她的身体在动，镜头就保持静止，或者只有轻微的手持晃动。

下面是一条完整的 10 秒健身房提示词，适用于参考模式，你可以直接复制到 Higgsfield 或 API 里（把你的锚点图作为 @image1 附上，9:16，10 秒，开启音频，先用 480p）：

```text
realistic 10-second vertical 9:16 iphone gym clip featuring the woman from @image1. @image1 = exclusive reference for her face, freckles, body proportions, messy ponytail and outfit, ignore its background. setting: real commercial gym with dark walls, black rubber flooring, dumbbell racks, wall mirrors and overhead fluorescent lights reflecting off metal frames. 0:00-0:03.5: medium handheld shot, camera nearly still. she stands beside a black dumbbell rack, wipes a light trace of sweat near her collarbone with the back of her wrist and shifts her weight onto one hip while catching her breath. 0:03.5-0:07.5: hard cut to a slightly closer static angle. she grips a single matte black hex dumbbell and does two slow, controlled hammer curls with natural forearm tension and subtle fabric creasing across her ribs. 0:07.5-0:10: hard cut to a wider static shot. she sets the dumbbell down on a black bench, exhales and glances briefly toward the camera as the clip ends. visuals: unpolished smartphone footage, real pores, light perspiration on her shoulders, natural shadows, imperfect framing. audio: realistic gym ambience, low ventilation hum, distant weight plates clinking, shoe rubber scuffs, fabric rustling, natural breathing. no dialogue, no music, no captions, no text, no logos, no beauty filters, no skin smoothing.
```

```caption
一段逼真的 10 秒竖幅 9:16 iPhone 健身房片段，主角是 @image1 里的女性。@image1 = 她的脸、雀斑、身材比例、凌乱的马尾和服装的唯一参考，忽略其背景。场景：真实的商业健身房，深色墙面，黑色橡胶地板，哑铃架，墙面镜子，头顶的荧光灯映在金属框架上。0:00-0:03.5：中景手持镜头，镜头几乎静止。她站在一个黑色哑铃架旁，用手腕背面擦去锁骨附近的一点汗，一边喘气一边把重心移到一侧胯上。0:03.5-0:07.5：硬切到一个稍近的固定机位。她握住一只哑光黑色的六角哑铃，缓慢而有控制地做两次锤式弯举，前臂自然绷紧，肋部的衣料起了细微的褶皱。0:07.5-0:10：硬切到一个更宽的固定镜头。她把哑铃放到一张黑色长凳上，呼出一口气，在片段结束时短暂地瞥一眼镜头。画面：未经修饰的手机画面，真实的毛孔，肩上微微出汗，自然的阴影，不完美的构图。音频：真实的健身房环境音，低沉的通风嗡嗡声，远处杠铃片的碰撞声，鞋底橡胶的摩擦声，衣料的窸窣声，自然的呼吸声。无对白，无音乐，无字幕，无文字，无 logo，无美颜滤镜，无磨皮。
```

如果你不做健身领域，下面是换到另一个细分领域时要改的地方，同时保持完全相同的结构：

换掉场景（阳光照进来的厨房台面、浴室镜子、一辆停着的车），换掉时间节拍里的三个简单动作（调一杯饮料、涂精华、拆一个包裹），再换掉房间的环境音（冰块在杯中碰撞、水龙头流水、安静的车内）。节奏、硬切、身体细节和最后那一行排除项都原样保留。

遵守下面五条规则，你就不会再把额度烧在怪异的片段上：

1. 每个节拍一个动作。把三个动作塞进两秒钟，她的胳膊就会变成意大利面。
2. 让镜头保持平稳。静止或轻微手持，每一次都胜过假装电影感的无人机环绕。
3. 把排除项写在最后简短的一行里。这里没有负面提示词输入框，也没有种子参数，所以每条提示词都以一句紧凑的「no...」句子收尾。
4. 身体细节最能让幻觉成立。写上她肩上的汗、肋部衣料的褶皱，或者健身房镜子里淡淡的倒影。
5. 永远不要让模型生成字幕或 logo。导出一个完全干净的片段，然后在后期把钩子和字幕叠上去。

第 3 部分的经验法则：缓慢、简单的人体动作，永远胜过野心勃勃的编排。

## 4. 让 Grok Bot 经营这座工厂

手工做出一个片段，感觉挺酷的。

一天做 20 个片段，你到周五就会累垮（我懂你）。

这时候 Grok Bot 就该上场了。与其由你亲自手动刷格式、敲十条提示词、上传锚点图、下载草稿、在电子表格里追踪账单，不如雇 Grok Bot 来管理生产车间，而你担任创意总监。

下面是每日 6 步循环：

1. 格式研究：一个早间例行任务，由 Grok Bot 扫描 X 和 TikTok，找出最近 48 小时里火起来的健身 UGC 格式。
2. 节拍拆解：它记录钩子出现的时间、剪辑节奏、镜头角度，以及开头 3 秒里发生了什么。有一条严格的规则：只取结构，绝不取原话。
3. 批量写提示词：它围绕你的角色和产品切入点，写出 10 条新的带时间节拍的提示词。
4. 生成：子智能体调用 NB3（gemini-nano-banana-3），根据你的锚点包生成新的 9:16 首帧，然后以 480p 发给 HappyWan。
5. 成本日志：每次运行都会记进一张表里，包括提示词、文件名、时长、分辨率和成本。月底不会冒出来路不明的 API 账单。
6. 你来挑：你花五分钟浏览 10 条草稿，标出最好的 2 条，Grok Bot 只把这两条胜出的片段用 1080p 重新渲染。

在视频草稿渲染的同时，让同一个角色去供给一条图文轮播管线。

图文轮播只需要几次图像生成，而不是按秒计费的视频，这样同样的预算能让你测试多得多的钩子。Grok Bot 用你的锚点包调用 NB3，生成 5 到 7 张同一个女孩的静帧，讲一个清晰的故事：

- 第 1 张（钩子）：早上在健身房对着镜子，一脸疲惫地检查状态。
- 第 2 到 5 张（故事）：训练前的准备、组间的抓拍、健身包平铺图、训练后的满身大汗。
- 最后一张（行动号召）：手里拿着产品走向停车场。

Grok Bot 会把编好号的静帧和一个纯文本文件存在一起，文件里是每张图的屏幕文案。和视频一样，文字在后期添加，这样每个字母都清晰锐利，而不是乱码般的 AI 字体。

下面是一条可以交给 Grok Bot 的每日例行任务提示词：

```text
Every morning at 8am: find the 5 fitness UGC videos that took off most on X and TikTok in the last 48 hours and break each one into beats (hook, cuts, camera, first 3 seconds). Take the structure, never the words. Write 10 timed-beat HappyWan prompts for my character using my anchor pack (one move per beat, static or light handheld camera, gym audio, exclusions in the last line). Generate a 9:16 first frame for each with gemini-nano-banana-3 from my anchor pack, then run each through HappyWan at 480p, 10 seconds, audio on. Log prompt, file, and cost for every run in a sheet. Also make one 6-slide NB3 slideshow of the same character (1 hook, 4 story, 1 CTA) with the on-screen copy in a text file. Tell me in chat when the drafts are ready so I can pick 2 for 1080p.
```

```caption
每天早上 8 点：找出最近 48 小时里在 X 和 TikTok 上最火的 5 条健身 UGC 视频，把每一条拆成节拍（钩子、剪辑、镜头、开头 3 秒）。只取结构，绝不取原话。用我的锚点包，为我的角色写 10 条带时间节拍的 HappyWan 提示词（每个节拍一个动作，镜头静止或轻微手持，健身房音频，排除项写在最后一行）。用 gemini-nano-banana-3 根据我的锚点包为每一条生成一张 9:16 首帧，然后把每一条都用 HappyWan 跑一遍：480p、10 秒、开启音频。把每次运行的提示词、文件和成本记进一张表里。另外，用 NB3 为同一个角色做一组 6 张的图文轮播（1 张钩子、4 张故事、1 张行动号召），屏幕文案放在一个文本文件里。草稿准备好后在聊天里告诉我，好让我挑 2 条做 1080p。
```

我建议这个例行任务先从每天 10 条草稿、甚至每天 3 条草稿开始，直到你满意 Grok Bot 写时间节拍的方式。等质量调到位了，再让它每天早上按计划运行。

第 4 部分的经验法则：把草稿和表格自动化，把最终的挑选留给人的品味。

## 5. 按下开始前先算清成本

当每个粗糙的想法都用全分辨率渲染、又没人看一眼计费表时，视频预算很容易就烧光了。

下面按标价算一笔实际的账：

- 一条 480p 的 10 秒草稿：0.50 美元
- 一条 1080p 的 10 秒成片：2.00 美元
- 10 条 480p 草稿：5.00 美元
- 2 条胜出片段用 1080p 重新渲染：4.00 美元
- 得到 2 条可发布的 1080p 片段，总计：9.00 美元，外加 NB3 静帧的费用。

<strong>三个简单的习惯能守住你的预算：</strong>

第一，永远不要跳过 480p 这一轮。在 1080p 下渲染出错，代价是 4 倍。用每秒 0.05 美元的价格测试节奏、镜头角度和手部动作，然后只为那些你已经知道会胜出的片段支付每秒 0.20 美元。

第二，明确设定时长。始终锁定为 8 秒或 10 秒，这样自动时长就永远不会按你不想要的额外秒数收费。

第三，当心参考视频和编辑任务。HappyWan 对输入视频同样按秒计费，这意味着参考视频和视频编辑任务要花双倍的钱。只要你在乎账单，就尽量用图片参考和首帧。

第 5 部分的经验法则：把预算花在便宜的测试上，而不是昂贵的错误上。

## 捷径：让你的智能体来搭建这一切

如果读完六个部分，觉得要在某个工作日晚上把这么多环节接起来太麻烦，你也不必全部手动搭建。

把这条主提示词交给 Grok Bot。它会一步一步带你打造角色、锁定锚点包、跑出前三条 480p 草稿、建立成本日志，并把每日例行任务以草稿模式保存下来。

```text
You are going to help me set up an AI UGC production pipeline using Nano Banana 3 (gemini-nano-banana-3) for stills, HappyWan for video, and you as the daily operator.

Work through this with me one step at a time. Ask me for what you need and wait for my answer before moving to the next step. Do not run anything that spends money beyond my first 3 drafts at 480p without asking me first and showing the estimated cost.

Step 1: Create the character. Ask me for my niche, character traits, outfit, and real-world setting. Write a 9:16 native 2K NB3 character prompt with natural skin texture, zero beauty filters, and realistic lighting. Generate 4 to 6 variations and help me pick the most realistic face.

Step 2: Build the anchor pack. Using my winning portrait as a reference, generate a 5-panel character reference sheet, then generate individual angles one by one (front, 3/4 left, side profile, full body) feeding previous images back in as references. Help me pick the 3 to 4 sharpest, most identical images and save them as my anchor pack folder.

Step 3: Run my first 3 drafts at 480p. Create 3 clean 9:16 scene stills from my anchor pack, run a 4-point consistency check (face, marks, hair, outfit) with me, then write 3 timed-beat 10-second HappyWan prompts (one move per beat, static or light handheld camera, room audio, exclusions in the final line). Run all 3 at 480p, 10 seconds, audio on.

Step 4: Build the cost log. Create a tracking sheet with columns for date, file name, prompt, model, duration, resolution, and cost, and log those first 3 runs.

Step 5: Set up the daily routine in draft mode. Configure an 8am routine that researches the top 5 UGC videos in my niche from the last 48 hours on X and TikTok, breaks down the beats (structure only, never the words), drafts 10 timed-beat prompts plus a 6-slide NB3 slideshow plan, and saves everything in draft mode. Tell me in chat when the drafts are ready so I can approve what gets rendered.

Start with Step 1 now and wait for my reply.
```

```caption
你要帮我搭建一条 AI UGC 生产管线：用 Nano Banana 3（gemini-nano-banana-3）做静帧，用 HappyWan 做视频，由你担任日常运营者。

和我一起一步一步来。向我要你需要的东西，等我回答后再进入下一步。除了我最开始的 3 条 480p 草稿之外，任何要花钱的操作都必须先问我，并给出预估费用，否则不要运行。

第 1 步：创建角色。问我的细分领域、角色特征、服装和真实场景。写一条 9:16、原生 2K 的 NB3 角色提示词，要有自然的皮肤纹理、零美颜滤镜和真实的光线。生成 4 到 6 个变体，帮我挑出最真实的那张脸。

第 2 步：建立锚点包。以我选中的肖像为参考，生成一张五宫格角色参考图，然后逐个生成各个角度（正面、左侧四分之三、侧面、全身），并把之前生成的图片作为参考喂回去。帮我挑出 3 到 4 张最清晰、最一致的图片，存为我的锚点包文件夹。

第 3 步：用 480p 跑出我的前 3 条草稿。根据我的锚点包制作 3 张干净的 9:16 场景静帧，和我一起做 4 项一致性检查（脸、标记、头发、服装），然后写 3 条带时间节拍的 10 秒 HappyWan 提示词（每个节拍一个动作，镜头静止或轻微手持，房间音频，排除项写在最后一行）。3 条全部以 480p、10 秒、开启音频运行。

第 4 步：建立成本日志。创建一张追踪表，列包括日期、文件名、提示词、模型、时长、分辨率和成本，并记录这前 3 次运行。

第 5 步：以草稿模式设置每日例行任务。配置一个早上 8 点的例行任务：在 X 和 TikTok 上研究我的细分领域里最近 48 小时排名前 5 的 UGC 视频，拆解节拍（只取结构，绝不取原话），起草 10 条带时间节拍的提示词，外加一份 6 张图的 NB3 图文轮播方案，并把所有内容以草稿模式保存。草稿准备好后在聊天里告诉我，好让我批准哪些要渲染。

现在从第 1 步开始，等我回复。
```

这样从一开始就有了护栏：没有意外开销，没有失控的批量任务，而且是一套每一步都可以审查的干净设置。

## 临走之前

如果把视角拉远，你会发现这份指南的每一部分都是同一个动作：把你想要的东西写得足够清楚，让模型永远不必去猜。

你不让 NB3 去猜光线，所以你写明荧光灯下的健身房和真实的毛孔。你不让 HappyWan 去猜她的侧脸，所以你给它一个锚点包。你不让 HappyWan 去猜节奏，所以你写下带时间的节拍。你也不让 Grok Bot 去猜你的预算，所以你锁定 480p 草稿，并记录每一次运行。

下面用一行概括整张搭建清单：

```text
viral format research -> beat breakdown -> NB3 character -> reference sheet -> anchor pack -> 9:16 scene stills -> HappyWan 480p drafts -> you pick -> 1080p finals -> captions in post -> slideshows from the same stills -> Grok Bot repeats it every morning
```

```caption
爆款格式研究 -> 节拍拆解 -> NB3 角色 -> 角色参考图 -> 锚点包 -> 9:16 场景静帧 -> HappyWan 480p 草稿 -> 你来挑 -> 1080p 成片 -> 后期加字幕 -> 用同一批静帧做图文轮播 -> Grok Bot 每天早上重复一遍
```

![流程图：「The whole build sheet」（完整搭建清单），12 张卡片按颜色标注负责方（Grok Bot、Nano Banana 3、HappyWan、你）：01 爆款格式研究（最近 48 小时前 5 名）→ 02 节拍拆解（钩子、剪辑、镜头）→ 03 角色（真实瑕疵，9:16，2K）→ 04 参考图（5 宫格，同一张脸）→ 05 锚点包（3 到 4 个最清晰的角度）→ 06 9:16 场景静帧（每轮只改一处）→ 07 480p 草稿（10 条，每条 0.50 美元）→ 08 你来挑（10 选 2）→ 09 1080p 成片（2 条，每条 2.00 美元）→ 10 后期加字幕（钩子和字幕）→ 11 图文轮播（同一批静帧，6 张）→ 12 重复（每天早上 8 点），再回到下一批。](../../assets/images/dangerously-good-ai-ugc-factory/07-build-sheet.jpg)

纸面上看起来步骤很多，但你实际做过一次，就会豁然开朗。

如果今天你只做一件事：建好你的锚点包，用 480p 跑 3 条草稿。花费 1.50 美元，到今晚你就会知道自己的角色动起来是什么样子，也会知道一条草稿真正要花多少钱。

我为你加油。
