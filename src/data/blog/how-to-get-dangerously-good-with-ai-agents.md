---
title: 如何把 AI Agent 用到危险地好（Claude、Grok Bot、Gemini 等）
pubDatetime: 2026-12-04T01:48:00+08:00
author: Greg Isenberg（@gregisenberg）
sourceType: translation
translationOf: https://x.com/gregisenberg/status/2128546860163879229
tags:
  - AI 智能体
  - 工程实践
  - 译文
description: 翻译转载 Greg Isenberg（@gregisenberg）原文：围着同一模型搭简报、记忆、skills、evals 与品味，再用并行 Agent 与日程把布置跑开；文中附可复制的提示词与文件结构。
ogImage: ../../assets/images/how-to-get-dangerously-good-with-ai-agents/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How to get dangerously good with AI agents (Claude, Grok Bot, Gemini etc)](https://x.com/gregisenberg/status/2128546860163879229)，作者 Greg Isenberg（[@gregisenberg](https://x.com/gregisenberg)），发布于 2026 年 12 月 4 日 01:48（北京时间）。

---

![封面图：水彩素描，戴眼镜的男子侧脸，头顶打开如抽屉，抽出的木抽屉里是标着 AGENTS.md、me.md、voice.md、taste.md、SKILL.md、evals/ 的文件夹；抽屉后有淡黄色光晕。](../../assets/images/how-to-get-dangerously-good-with-ai-agents/01-cover.jpg)

<!-- prettier-ignore-start -->

这是使用 AI Agent、并把它们用得更充分的事实标准指南。如果你正在创业、想被录用，或想加薪，这大概是眼下最该学的技能。

如果你能坚持读到这篇文章的结尾，你大概就能比 99.9% 的人更会用 AI。

多数人每天都在用 AI，却仍然只用到它能力的一小部分。他们打开聊天窗口，敲一个问题，拿到一个还行的答案，然后就继续干别的了。

真正拉开差距的人用的是同样的模型，但他们有一套围着模型转的布置：怎么给它写简报，有一份它能读的记忆，把重复的工作写成书面指令，以及一种办法去检验这一切到底有没有用。

我奇怪的是，这些几乎没人讲清楚。你会听到「该建记忆系统、该写自己的 skills、该跑 evals」，然后就没人示范怎么做了！！

所以我写了这份自己从零开始时会想要的指南。一共七个部分，每一部分都带上你可以复制的提示词和文件。

![示意图：标题「The edge is the setup around the model」（优势在模型周围的布置）。虚线框标 Your setup（你的布置）；上方是 The model（模型），旁注「和别人用的同一个」；下方五格向上指向模型：Briefs（简报）what you want、Memory（记忆）what you know、Skills（技能）how you work、Evals（评测）how you check、Taste（品味）what good is。](../../assets/images/how-to-get-dangerously-good-with-ai-agents/02-setup-around-model.jpg)

人人都从中间同一个模型起步。它下面那五个格子，就是本指南的前五个部分；最后两个部分讲的是如何把这套东西跑得更开。

## 先决定你的 Agent 住在哪里

Agent 工具有两种（这份指南对两种都适用）。

第一种跑在你自己的电脑上，待在一个装满文件的文件夹里。Claude Code 和 Codex 是这样工作的，你自己托管的开源选项也是，比如 Hermes Agent 和 OpenClaw。你能看见每一个文件，可以把一切放进 git，也可以把不同模型指到同一个文件夹。本指南里的多数例子是按这种写的。

第二种跑在云端，笔记本电脑合上了也还在跑。眼下大家谈得最多的是 Grok Bot（也是我个人最爱！！）。你给每个 bot 一个角色，它保有自己的记忆；bot 们在云端电脑上工作；你还可以把好几个放进同一个群聊，让它们彼此交接活。

如果走 Grok Bot 这条路，本指南的各部分可以干净地对应过去。我写在 AGENTS.md 里的规则，放到 bot 的描述里。记忆文件夹变成 bot 的记忆；值得知道的是：每个 bot 各自有记忆，而 skills 会在你所有 bot 之间共享。这意味着关于你和业务的事实，要么交给每一个需要它的 bot，要么放在它们都会读的共享文件里。日程叫 routine。第六部分的并行布置，则变成一个群聊：一个 bot 负责分派工作，另一个的唯一工作是检查。

我不会在这个决定上花很久。我会选那个你会每天打开的；如果你不算技术型，云端 bot 是更容易起步的地方。无论选哪一种，我仍然会把记忆、skills 和 evals 另存一份纯文本文件，这样有更好的东西出现时，你可以搬走。

## 1. 像带新人一样写简报

好的提示，多半就是写一份好的简报。有人敲一行字、拿到一个平庸答案，通常会怪模型；可模型手里只有那一行可以干活。

想想你会怎么把一个项目交给第一天上班的聪明人。你会告诉对方你要什么、为什么重要，做完长什么样，以及要躲开什么。Agent 需要同样的东西，而且最好每次都用同一种写法记下来。

> Goal: [what I want, and why it matters]
> Context: [who this is for, what already exists, files to read first]
> Done looks like: [the exact output, the format, the length]
> Avoid: [mistakes I've seen before, things I don't want]
> Check your work: [how to test it before you show me]
>
> Before you start, ask me up to five questions about anything unclear.

简报里最后那一行，往往比其余部分更管用。Agent 动手前先问你问题，会在「还便宜好改」的时候，把你思路里的窟窿找出来。

下面是这份模板填进一个真实任务时的样子。

> Goal: Write the November investor update. Two investors are deciding on the bridge round this month, so it needs to be clear and accurate.
> Context: Read brain/projects/fundraise.md and the last three updates in updates/. The numbers are in metrics/november.csv.
> Done looks like: One email under 300 words. Numbers first, then two wins, one problem and one ask.
> Avoid: Adjectives about growth. Any number that isn't in the CSV. The "exciting month" opening I rejected last time.
> Check your work: Every number matches the CSV. Then read it once as a skeptical investor and tell me what they'd push back on.
>
> Before you start, ask me up to five questions about anything unclear.

任何大事，我还会先要一份计划，批准之后再开工。在乎风格时，给它一个你爱的例子和一个你受不了的例子，因为例子比形容词教得更快。

如果你不确定简报够不够清楚，想象把它交给一个聪明、却没有任何其他上下文的实习生。如果单靠那一页他们就能干活，Agent 也能。

模板用顺手之后，我还会加几件事。

我会口述简报，而不是打字。多数人打字时只写一行，开口时却能说两分钟；那两分钟里装着 Agent 缺的上下文。简报可以先乱一点，因为你可以让 Agent 把你说的话整理进模板，再拿回来给你看。

Avoid 下面最有用的内容，是你已经试过、却没用的东西。这样 Agent 就不会把你上周否掉的同一个主意再递回来。

Agent 默认也会顺着你，所以我会故意要反对意见。它拿出计划之后，问它：如果这项目是它自己的，它会怎么做不同；以及你漏掉了什么。答案常常比计划本身更好。

结果跑偏时，人很容易亲手改输出然后了事。我会回去改简报，再跑一遍。多花几分钟，改好的简报下次还在。

我也会把每份简报存进一个文件夹。你反复复用的那些，其实在告诉你该写哪些 skills；第三部分会讲到。

## 2. 给它一份记忆

没有记忆，每次会话都从零开始，你会惊讶自己有多少天都在重新解释自己。记忆系统听起来复杂，其实就是一个纯文本文件夹，让 Agent 在动手前先读。

可以从这一小撮文件开始。

> brain/
>   AGENTS.md: the rules (read these files first, never overwrite, always add the date)
>   me.md: who I am, how I make decisions, what I care about
>   voice.md: how I write, with examples I love and examples I hate
>   facts.md: true things about me and the company that agents may say
>   decisions.md: what I decided, when, and why
>   people/: one page per person I work with
>   projects/: one page per project (the goal, the status, what we've tried)

最要紧的文件是 AGENTS.md，因为它告诉 Agent 怎么用其余一切。多数 Agent 工具在每次会话开头都会找这类文件。Claude Code 叫它 CLAUDE.md，许多别的工具用 AGENTS.md，所以先确认你的工具期望哪个名字。

> Before any task, read me.md, voice.md and facts.md.
> If the task names a person or a project, read their page too.
> Never delete anything in this folder. Add new facts with today's date.
> If two files disagree, tell me and ask which one is right.
> If you're unsure whether something is true, ask me instead of guessing.

我会把这个文件夹放进 git，这样每一次改动都有历史；如果你喜欢当笔记读，也可以用 Obsidian 打开它。

填满它最快的办法是开口说。花二十分钟大声回答关于你自己和业务的问题，再让 Agent 把你说的话归进对应文件。

如果你不知道从哪儿下手，就让 Agent 来主持这场对话。

> Interview me so you can fill in me.md, voice.md and facts.md.
> Ask one question at a time and wait for my answer.
> Start with what the business does and who it's for, then how I make decisions, then what I never want said about us.
> Stop after 25 questions and write the files.

你身边也堆着多年已经在描述你的材料。我会让 Agent 去看我发过的邮件，并据此写出 voice.md，把真实句子当作例子引用。通话记录、旧提案和过去的帖子，也一样管用。

然后，这个文件夹必须持续长大，否则就会过期；所以每个任务结束时，我都会提同一个请求。

> Before you finish, update the brain. What did you learn about me, this project or this person that you'd want to know next time? Add it to the right file with today's date. If something in there is now wrong, fix it and say what changed.

当你不再重复解释自己，你就知道它管用了。如果你不得不把同一件事告诉 Agent 两遍，那就是文件夹里缺了东西。

两个习惯能让文件夹长期健康。第一，把每个文件控制在大约一页。Agent 每个任务都会读这些文件；文件越长，里面就越容易有东西被漏掉。哪一份过了一页，我就拆成两份。

第二是每周清理，因为事实会过期，文件也会开始互相打架。

> Read every file in brain/. List anything that looks out of date, anything two files disagree about, and anything that's written down twice.
> Ask me about each one before you change it.

我还会加一个叫 inbox.md 的文件，用来装白天冒出来的念头。有想法就对着它说；一天结束时，Agent 再把新行归进对应文件。

单次会话里的记忆也很要紧。会话拖得越久，旧指令、死胡同和工具输出堆得越多，答案就越差。人们管这叫 context rot（上下文腐烂）。办法是远比你感觉自然的频率更勤地开新会话；而这只有在新会话能接上一次停下的地方时才行得通。

> We're going to continue this in a new session. Write handoff.md with:
> \- what we decided, and why
> \- what's finished and what's left
> \- the files that matter
> \- what we tried that didn't work
> Keep it under one page.

我会一个任务开一个会话；一旦 Agent 开始重复自己，或忘掉你早先告诉它的事，就再开一个新的。任务中途要做研究时，我会让 Agent 派一个子 Agent 去读材料，再带一份短报告回来。它读过的一切都不进你的主会话，回来的只有摘要。

## 3. 写下你自己的 skills

Skill 是一份用白话写成、只干一件活的一页说明书。如果你能跟同事讲清楚一项任务，你就能写一份。

不过我不会从空白页开始。容易得多的做法是：先和 Agent 一起把活干一遍，改到结果对了，再让它把学到的写下来。

> Turn what we just did into a skill. Include:
> \- when to use it
> \- the steps, in order
> \- the checks to run before calling it finished
> \- every mistake I corrected you on today
> Keep it to one page and save it as skills/[name]/SKILL.md.

大致会得到这样的东西，以每周团队更新为例。

> \---
> name: weekly-update
> description: Write the weekly team update. Use when I ask for "the weekly update" or "Friday's update".
> \---
> 1\. Read projects/ for anything that changed this week.
> 2\. Pull the numbers from metrics/this-week.csv. Never estimate a number, because people forward this email.
> 3\. Write it in this order: numbers, wins, problems, what I need.
> 4\. Keep it under 250 words and follow voice.md.
>
> Before you finish:
> \- Every number matches the CSV.
> \- No sentence starts with "Excited to share".
>
> Mistakes to avoid:
> \- Nov 14: listed a deal as closed when it was only verbal. Count signed deals only.
> \- Nov 21: used last week's CSV. Check the date on the file first.

顶上的 description 最值得用心。Agent 只凭那一行决定要不要用这份 skill，所以我会用你开口要这份活时真正会说的那些词来写它。

第一版会出错，这没关系。每次出错，你纠正它，纠正就变成文件里新的一行。跑过五六次之后，它就会按你的方式干活。

很好的第一份 skill，是你最讨厌的那件每周任务，因为你会立刻感觉到差别。然后我会加上你每天都做的那件，以及只有你知道怎么做的那件。

每个 skill 最好只干一件事。一个既写每周更新又开发票的 skill，往往两样都干不好。每个 skill 也最好写明「做完」长什么样，好让 Agent 知道何时停。

Skill 也可以是一个文件夹，多出来的文件往往正是它变好的原因。三个你爱的产出例子，比再写一段规则更能教 Agent；模板或一小段脚本也可以放进去。

我也会把原因写进步骤里。「永远不要估算数字」是 Agent 能遵守的规则。「永远不要估算数字，因为人们会转发这封邮件」则让它在你没想到的情境里也能做出好判断。

要知道一个 skill 写完没有，开一个全新的、没有任何先前对话的会话，直接要这份活。如果只靠 skill 就能做对，它就就绪了。如果你发现自己还在聊天里补上下文，那些上下文该进文件。

也值得去读别人公开发布的 skills。我不会照抄他们写的内容，因为他们的活和你的不同；但可以从他们如何铺排一份 skill 里学到很多。

## 4. 用 evals 测试它

这是最要紧的一部分，也是人们最常跳过的一部分，因为这个词听起来很技术。

Eval 是给 Agent 的测试。你给它一份你已经知道「出色答案」长什么样的活，给回来的结果打分。然后你改布置里的一件事，再跑一遍测试，只有分数上去了才留下这次改动。

我们多数人跳过这一步，凭感觉判断 Agent。跑一条提示，答案看起来还行，就继续了。这样可以，直到你改了什么，却分不清是变好还是变坏。

第一个 eval，你可以一下午做出来；我会围着单个 skill 来建。

动手写测试之前，先读 Agent 一直在干什么。打开它跑这份活的最近三十次，看完整会话，包括中途步骤。每一次写 pass 或 fail，并写一行哪里出了问题。

这是最不风光的一步，而最会做 evals 的人会告诉你，这恰恰最重要。三十次会话之后，你会看见同样的四五种失败反复出现；那些失败告诉你，测试必须抓住什么。

先从已经做过的工作里收集大约二十个真实案例，比如你回过的邮件、修过的 bug，或表现好的帖子。每一个都保存输入，以及出色结果长什么样。

每个案例可以是一个小文件夹。

> evals/weekly-update/cases/2026-10-17/
>   input.md: what I asked for, plus the files it needed
>   great.md: the version I ended up sending
>   notes.md: why this one was good

我会确保至少三分之一是难的，包括几个 Agent 过去做错的。如果每个案例都简单，一切都过，你什么也学不到。

接下来需要一种给结果打分的办法。有些检查简单到脚本就能做，比如长度、必含事实，或代码是否通过测试。其余的，可以用第二个模型当裁判。

> You are grading [type of work].
> Here is the input, the output, and an example of a great answer.
>
> Answer each question with PASS or FAIL and one sentence of reasoning:
> 1\. Is every fact and number correct?
> 2\. Does it follow voice.md?
> 3\. Does it avoid [the failure I see most often]?
> 4\. Would I send this without editing it?
>
> Be strict. If you're unsure, it's a FAIL.

我会用通过/失败，跳过 1 到 5 分制。三分之五说不清该修什么，两个裁判也很少在「三分」上达成一致。三到六个是否题效果好，每一题都应来自你读会话时见过的失败。一次运行的分数，是通过检查的百分比。

裁判我会用和干活不同的模型，因为模型对自己的输出往往更宽松。

信任裁判之前，先拿它跟你自己对照。亲手给十个结果打分，再和裁判比。你们不一致的地方，就改评分标准，直到大体一致。

还有第二种打分方式，对写作和设计特别管用。把旧输出和新输出交给裁判，不说哪个是哪个，问哪一个更好、为什么。在两样东西里挑，比给单件打分更容易，对模型和人都一样。

案例和评分器就绪后，一条提示就能跑完整套。

> Run the [name] skill on every case in evals/[name]/cases.
> Grade each result with evals/[name]/grader.md, using a different model.
> Write a table of scores to evals/[name]/results/[today].md.
> List the three worst cases and explain why each one failed.
> Then suggest one change to the skill that would fix the most failures.

之后的节奏就简单了。你在 skill 里改一件事，再跑一遍，分数上去就留下。Agent 在真实工作里做错了，就把那个例子加进案例，下次就能抓住。跑顺之后，可以排成每晚自动跑。

有几个细节能让数字更可信。Agent 不会两次给出完全一样的答案，所以每个案例我会跑三次，看离散程度。一次过、下一次挂的 skill，有问题会被平均值藏起来。

我会在每个分数旁边记下成本和耗时。分数只抬了一点、账单却翻倍的改动，未必值得留下。

我还会留出五个调参时绝不看的案例。每隔几周跑它们，检查 skill 是不是真的更会做这份活，而不是只更会做你那二十个例子。

同一套测试也擅长告诉你该删什么。布置会随时间堆出多余步骤，比如多出来的第二遍评审，或几个月前有人加的长规则文件。把某一步打开再关掉各跑一次 eval，很快就知道它有没有挣到留在那里的资格。

新模型出来时，你也可以重跑测试，亲自看它对自己的工作是不是更好。

一旦你信任这套测试，就可以把整个回路交给 Agent。这一步会改变工作的手感，因为 skill 会在你不在场时持续变好。这个模式在 Andrej Karpathy 用它让 Agent 改进模型训练代码之后流行起来，用在 skill 文件上同样管用。

布置故意收得很窄。Agent 只能改一个文件，就是那个 skill。它只有一个要抬高的数字，就是通过率。它一次只改一处，跑 eval，数字上去就留下，下去就撤销。

![流程图：标题「The agent keeps a change only when the pass rate goes up」（只有通过率上升，Agent 才保留改动）。四步循环：Run the eval → Read the failures → Make one change → Run it again；底部标注 repeat up to 20 times。](../../assets/images/how-to-get-dangerously-good-with-ai-agents/03-eval-loop.jpg)

Agent 会在没有你的情况下绕这个圈，而它唯一被允许改的，就是那个 skill。

> Your job is to improve skills/weekly-update/SKILL.md.
> That is the only file you may edit. Never touch the cases or the grader.
>
> Repeat this up to 20 times:
> 1\. Run the eval and record the pass rate.
> 2\. Read the failures and pick the most common one.
> 3\. Make one small change to the skill that should fix it.
> 4\. Run the eval again. If the pass rate went up, commit the change. If it didn't, undo it.
> 5\. Add a line to evals/weekly-update/log.md saying what you tried and what happened.
>
> Stop early if the pass rate reaches 95 percent. Then run the five held-back cases once and report the result.

我会在下班前启动它，第二天早上读日志。那条提示里有两条规则让它保持诚实。如果 Agent 能改案例或评分器，它可能会把测试变简单，而不是把 skill 变好，所以那些要锁死。结尾的留存案例则告诉你：skill 是真的进步了，还是只学会了你的例子。

## 5. 打磨你的品味和你的主动性

当人人都能用到同样的模型，很多产出会开始长得像。仍然能把人分开的，是你能否分辨出色与平庸，以及你决定去啃哪些问题。

品味更好练，因为你可以写下来。

> taste.md
>   Work I love: five examples, with one line each on why
>   Work I hate: five examples, with one line each on why
>   Always: [things I want in everything]
>   Never: [things I cut every time]
>   The bar: I'd put my name on this and send it to someone I respect

这份文件是靠拒绝变好的。每次你否掉什么，就写一句为什么，加进文件。一个月之后，它会装下几十条你真正的看法，而你的 Agent 动手前会把它们全读一遍。

从零描述自己的品味很难，所以我会让比较来干活。让 Agent 就同一件事给五个版本，挑你会发出去的那一个，再用一句话说明其余为什么输了。那些句子进文件。

我还会留一个文件夹，装别人做出、而你希望是自己做的东西。一张截图加一行好在哪里就够了；Agent 动手前可以读完整个文件夹。

文件有了一些历史之后，你可以问 Agent 它看见了什么。

> Read taste.md and the last 20 things I approved or rejected.
> Tell me what my rules seem to be, including any I haven't written down.
> Show me the evidence for each one.

你通常会发现一两条自己不知道自己有的规则。

我也会把那份文件交给一个评审 Agent，这样就不是只有你一个人守着标准。

> You are my editor. Read taste.md first.
> Review this work against it and give me a verdict: ship, fix, or start over.
> For each thing that misses the bar, quote the line and name the rule it breaks.
> Do not rewrite anything. Just tell me what's wrong.

主动性更难写进文件，但可以练。我会先养成的习惯是：维护一份持续更新的清单，记下工作里一切让你心烦的事。只要有什么又慢、又手工、又坏掉，就加一行。然后每周挑那个最耗你时间的，当天下午就让 Agent 做一个修复。

这份清单比听上去更要紧。很多人有很棒的工具，却没东西可指向；手里写着四十条真实烦恼的人，不会有这个问题。

另一个习惯是拒绝第一次「不行」。当 Agent 告诉你某件事做不到，先让它再给三条别的路，然后再接受这个答案。

还有一件事在这里有帮助：事先决定 Agent 可以不问就做的事。我会在 AGENTS.md 里留一份短清单：哪些决定它可以独自做，比如容易撤销的；哪些永远要来找你，比如花钱或发给客户的。没有清单的 Agent 倾向于什么都问，那比模型本身更拖慢你。

## 6. 同时跑多个 Agent

到这一步，你的布置已经了解你的业务，能按你的方式干活，也能向你证明它在进步。自然的下一步，是一次跑多个 Agent。

第一次试，我会为三个互不依赖的任务写三份简报。每个 Agent 有自己的工作空间：如果是代码，就是单独的 git worktree；别的东西就用单独文件夹。一个跑在不同实验室模型上的评审者，会按你的 taste 文件和 evals 检查每个结果，然后你才看见。你的部分是读摘要，决定批准、退回或取消。

![流程图：标题「Three agents work, one reviews, and you read one summary」（三个 Agent 干活，一个评审，你只读一份摘要）。Manager agent 分发简报 → Agent 1/2/3 各在自己的 worktree → Reviewer（不同模型）→ You 读一份摘要。](../../assets/images/how-to-get-dangerously-good-with-ai-agents/04-parallel-agents.jpg)

管理者分发工作，不同模型来检查，到达你手里的只有一份摘要。

如果你还没用过 worktree：每一个都是项目在独立分支上的一份拷贝，所以三个 Agent 可以同时编辑，而不会碰彼此的文件。

> git worktree add ../myapp-pricing-page -b pricing-page
> git worktree add ../myapp-onboarding -b onboarding
> git worktree add ../myapp-bug-412 -b bug-412

最适合并行的任务，是有清晰终点、并且背后有 eval 的那些。模糊、偏判断的活，我会留给你正坐着开的那次会话。

你可以让一个 Agent 负责管理其他的。

> Read brain/AGENTS.md and the three briefs in briefs/today/.
> Start one agent per brief, each in its own worktree.
> When an agent finishes, run the matching eval and the taste review.
> Send me one summary: what shipped, what failed, and what needs my decision.
> Do not ask me anything until all three are finished or stuck.

我会从两三个 Agent 起步。一旦它们跑起来，真正不够用的是你自己评审产出的时间；你只有一次加一个，才能摸清自己的上限。

批量评审帮很大。如果 Agent 一做完你就去看，你永远没法思考；所以我会让每一个把进度写进日志文件，一天看两次就好。

备着一个已经写好的简报 backlog 文件夹也有帮助。Agent 结束的时间很怪，有了 backlog，管理者就能直接派下一份活，而不用等你。一天结束时是个好时机，用口述填满它，趁工作还在脑子里。

也不是每个任务都需要你最好的模型。规划与评审我会用最强的；中间大头的活，用更快、更便宜的。

迟早你会在午饭前撞上用量上限，然后纠结要不要多付钱。我会问的是：你的 Agent 是在等上限，还是在等你。如果是在等你，再订一份订阅什么也改变不了，更好的简报才会。

如果它们真的是在等上限，我会先加第二个实验室的方案，让评审者和构建者不是同一个模型。然后再加更多做大头工作的那个的席位。顶配计划每个月大约两三百美元一份，堆上十来个就是一笔真账单；只有在你有那么多写清楚、可以派出去的活时，才划算。

无论你最终为什么付钱，我都会把记忆、skills 和 evals 以纯文本放在自己的文件夹里。最好的模型一直在变，纯文本让你能把当下最好的那个，指到你已经搭好的一切上。

## 7. 接上你的工具，并排上日程

到目前为止，Agent 只有在你叫它时才工作，并且只知道文件夹里有什么。最后一步，是让它够到你的工作真正所在的地方，并能自己开工。

我会一次接一个工具，从邮箱和日历的只读权限开始。多数 Agent 工具都有插件或连接器列表，其中很多用一种叫 MCP 的标准，所以你很少需要自己造。每接上一个，就给 Agent 一个小测试任务，检查结果，再加下一个。

然后挑一件应该在没有你的情况下发生的工作。晨间简报是个好的第一份。

> Every weekday at 7:30, read my inbox and my calendar.
> Send me a briefing with:
> \- the three emails that need a reply from me, with a draft for each
> \- today's meetings, with one line of prep for each
> \- anything from yesterday that's still open
> Draft only. Do not send anything.

管用的模式是：先亲手做一次任务，存成 skill，再把 skill 放上日程。Grok Bot 把这些叫 routines。它也可以在浏览器里看你做一次任务，再根据看到的起草 skill；如果你不爱写说明书，这是个不错的捷径。

我要设的第二个 routine 是夜间复盘，也是让整套布置随时间变好的那个。每天结束时，一个 Agent 读当天的会话，寻找你纠正过的、你问过两遍的，以及你亲手做、本可以变成 skill 的活。然后它提议对记忆和 skills 的改动。

> Every night at 11, read today's sessions.
> List every correction I made, anything I had to ask for twice, and any job I did more than once.
> For each one, propose an exact change to a memory file or a skill.
> Put the proposals in brain/proposed/[date].md. Do not change the real files. I'll approve them in the morning.

有人把这叫做梦。早上读这些提议只要几分钟，意味着你不必再靠自己记得去更新一切。

![循环图：标题「Each night the setup learns from the work of the day」（每晚，布置都从当天的工作里学习）。You work with your agents → The nightly review runs → It proposes changes → You approve in the morning；中心标注 Better memory and skills every day。](../../assets/images/how-to-get-dangerously-good-with-ai-agents/05-nightly-loop.jpg)

这个环每天转一次，你在其中的部分，是花几分钟批准或驳回它的提议。

一旦 Agent 能自行行动，有两条规则更要紧。密码和卡号放进工具的保险库或你的密码管理器，绝不进聊天。任何不能撤销的事，比如发送、付款或删除，都在 Agent 的指令里写成「先问我」。

每一个新 routine，我都会先用草稿模式跑一两周：Agent 准备好活，你按下发送。连续十次你都同意它的草稿之后，才可以让那一个在没有你的情况下跑。

## 捷径：让你的 Agent 帮你搭起来

上面这一切都可以亲手搭，亲手搭会理解得更深。但起步最快的办法，是让 Agent 陪你一起搭。把下面这段贴进你选的工具。

> I want to set up a working system for my agents. Do it with me one step at a time, and wait for my answer before you move on.
>
> 1\. Create a folder called brain/ with AGENTS.md, me.md, voice.md, facts.md, decisions.md, taste.md and inbox.md, plus the folders people/, projects/, skills/, evals/ and briefs/.
> 2\. Write AGENTS.md with these rules: read me.md, voice.md and facts.md before any task. Never delete anything. Date every new fact. Ask me before doing anything that can't be undone.
> 3\. Interview me to fill in me.md, voice.md and facts.md. Ask one question at a time, 25 at most.
> 4\. Ask me which weekly task I like least. Do it with me once, then save it as a skill in skills/.
> 5\. Ask me for ten past examples of that task. Build an eval for it in evals/, with a folder per case and a grader made of pass or fail questions.
> 6\. Run the eval once and show me the pass rate.
> 7\. Ask me for five things I love and five I can't stand, and write taste.md from my answers.
> 8\. If this tool can schedule work, set up a morning briefing that only drafts, and a nightly review that writes its proposals to brain/proposed/.
>
> After each step, tell me what you made and where it is. If you can't do a step in this tool, say so and tell me how to do it by hand.

把这份指南全文贴在那条提示前面会有帮助，这样 Agent 有每一步背后的道理，你问为什么时它能讲清楚。

## 走之前

如果你一口气读完这些，大概会觉得很多（我懂）。实际落地，不过是一小撮文本文件和几个习惯；你不必按顺序，也不必一次全上。

让我震动的是：本指南的每一部分，其实是同一种动作。你把曾经只活在脑子里的东西，比如你要什么、你知道什么、你怎么做一份活、好东西长什么样，写下来，放到 Agent 读得到的地方。

而且越往后越容易。第一个 skill 要花一阵子，第十个就很快，因为那时记忆文件夹和 taste 文件已经替你做了很多解释。

这些文件也会比工具活得更久。几个月后会有更好的模型，大概也会有更好的应用去跑它；你写下来的一切，在那里同样管用。

开头我说，多数人每天都在用 AI，却仍然只用到它能力的一小部分。我觉得这条鸿沟主要是因为：从聊天窗口走到一套能用的布置，一直被留着让人自己摸。有优势的人，用的是和别人一样的模型；现在你知道他们在周围搭了什么。

如果这份指南你只做一件事，今天就建起记忆文件夹，因为有了它，其余一切都会更容易。

我站你这边。

Greg Isenberg

Host [@startupideaspod](https://x.com/startupideaspod)

Writer gregisenberg.com

Work with us: LateCheckout.Agency（打造 AI native 的产品与组织/工作流/软件）, Ideabrowser.com（这里获取创业点子真的免费）, BoringMarketing.com（前线部署式营销）

<!-- prettier-ignore-end -->
