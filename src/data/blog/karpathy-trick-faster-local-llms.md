---
title: Karpathy 的本地大模型加速技巧，终于有了像样的解法
pubDatetime: 2026-10-09T01:44:00+08:00
author: Akshay Pachaar（@akshay_pachaar）
sourceType: translation
translationOf: https://x.com/akshay_pachaar/status/2108252095380140203
tags:
  - 工程实践
  - 译文
description: 翻译转载 Akshay Pachaar（@akshay_pachaar）原文：Karpathy 解释过本地 LLM 慢在内存带宽，推测解码是绕开它的办法。作者以 Mirai 的开源推理引擎 Uzu 为例，讲解量化、整数激活、随机 Hadamard 变换、DFlash 加 Weaver 的树形草稿与无回滚验证，并附带在基础款 M5 上对比 Uzu、MLX 和 llama.cpp 的基准测试步骤。
ogImage: ../../assets/images/karpathy-trick-faster-local-llms/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[Karpathy’s Trick for Faster Local LLMs, finally has a proper solution](https://x.com/akshay_pachaar/status/2108252095380140203)，作者 Akshay Pachaar（[@akshay_pachaar](https://x.com/akshay_pachaar)），发布于 2026 年 10 月 9 日 01:44（北京时间）。

---

![封面图：黑底，中间是白色苹果标志，下方紫色文字「4× Faster LLMs on Apple Silicon」（Apple 芯片上的 LLM 提速 4 倍）。](../../assets/images/karpathy-trick-faster-local-llms/01-cover.jpg)

2023 年，Karpathy 解释了本地 LLM 为什么慢。当模型在你自己的电脑上生成单条文本流时，芯片大部分时间都在等待权重从内存里送过来，而计算单元却闲着。

![示意图，标题左为「Hosted inference」（托管推理），右为「On-device inference」（设备端推理）。左侧：应用 A、B、C 向一台共享推理服务器发出请求，服务器里是多个 token，标注「Requests can be batched」（请求可以合批）。右侧：设备 A、B、C 各自运行「App」加「Uzu + local model」，标注「One active sequence per device」（每台设备一条活跃序列）和「No cross-device batch」（没有跨设备的批处理）。图注：「Each device runs its own model, so requests from different users never form one shared batch.」（每台设备运行自己的模型，所以不同用户的请求不会形成同一个共享批次。）](../../assets/images/karpathy-trick-faster-local-llms/02-hosted-vs-on-device.jpg)

几周后，他又讲了绕开这个限制的办法。一次 pass 里验证多个 token 的开销，和验证一个 token 差不多，所以可以让一个小的草稿模型（draft model）往前猜，再由主模型一并验证这些猜测。

第一点至今仍然决定着上限。基础款 Apple M5 芯片每秒能搬运 153 GB 数据，而 4-bit 的 Qwen3.5 9B 模型大约有 5.2 GB，所以每次 pass 只出一个 token 的话，这颗芯片的上限接近每秒 29 个 token。

llama.cpp 和 MLX 都正好落在这条线下方，在同一个编程提示词下分别是每秒 22 个和 25 个 token。

第二点才是还有优化空间的地方，但像 llama.cpp 的 MTP 模式这类本地方案，一次只起草三四个 token。

Mirai 的开源推理引擎 Uzu 在 Apple Silicon 上把这条路走得远得多。它最多能向前起草 16 个 token，让这些猜测彼此保持连贯，并在专为 M5 编写的内核上一次 pass 完成验证。

![Uzu 的 GitHub README 截图：顶部是写着「UZU INFERENCE ENGINE」的横幅，下面是一排徽章（MIT 许可证、测试通过、版本 v0.5.30、支持 Python、TypeScript、Swift，平台为 iOS 和 macOS 等）。标题 uzu 之下写着：一个面向 AI 模型的高性能推理引擎，让你可以直接在应用里部署 AI，零延迟、完全的数据隐私、没有推理成本。主要特性包括简单的高层 API、统一的模型配置、可追溯的计算、利用 Apple 设备的统一内存，以及广泛的模型支持。](../../assets/images/karpathy-trick-faster-local-llms/03-uzu-readme.jpg)

在同一块 M5、同一个模型和同一个提示词下，Uzu 每秒输出 92 到 117 个 token。

下面我们来看这个上限从何而来，Uzu 如何突破它，然后用一个可指定你自己的提示词的基准测试客户端，将它与 llama.cpp 和 MLX 同场对比。

## 为什么批大小为 1 的解码受限于内存

LLM 推理分为两个截然不同的阶段。

![示意图，左为「Prefill」（预填充）：「The model reads this prompt」几个词一起进入「Process prompt tokens in parallel」（并行处理提示词 token），得到「Prompt state ready」（提示词状态就绪）。右为「Decode」（解码）：「One new token at a time」（一次一个新 token），「Model pass」与 token 1、token 2、token 3 依次交替。图注：「Prefill handles the prompt together. Decode advances the response one token at a time.」（预填充一次处理整个提示词，解码则一次推进一个 token。）](../../assets/images/karpathy-trick-faster-local-llms/04-prefill-vs-decode.jpg)

- 预填充（prefill）并行处理提示词中的 token。
- 解码（decode）一次生成一个 token 的回复。

解码是这里要讨论的阶段，每个新 token 都需要再跑一次模型 pass。在该 pass 中，运行时读取权重块，并计算下一个 token 的得分。

批大小为 1 时，一次前向 pass 只推进一条序列。

与搬运的权重数据量相比，整体的运算量很小。要生成一个 token，芯片要把模型的每一个权重从内存流式传输到 GPU 一次，并对每个权重执行大约一次乘加运算。

GPU 往往在内存送来下一个权重块之前，就已经完成了这些计算。因此计算速度常常受限于内存带宽。

这就形成了一个硬性上限。基础款 M5 每秒从内存搬运 153 GB 数据。4-bit 的 Qwen3.5 9B checkpoint 大约有 5.2 GB。如果每次 pass 只产出一个 token，那么无论 GPU 算得多快，这个模型在这颗芯片上每秒最多只能写出 153 ÷ 5.2 ≈ 29 个 token。

实际引擎的速度会略低于这个上限，因为每次 pass 还要读取其他数据，比如之前 token 的缓存。

量化是改善这一点的标准技术：使用更小的权重，从而减少每次 pass 读取的字节数。

![示意图，标注「Batch size 1」（批大小为 1）和「One pass advances one sequence」（一次 pass 只推进一条序列）。内存中的「Model weights」（模型权重）经「Read weight blocks」（读取权重块，数据搬运多于运算）送入「Compute next-token scores」（计算下一个 token 的得分），得到一个 token，随后回到起点：「Next token requires another model pass」（下一个 token 需要再跑一次模型 pass）。右下角「What quantization changes」（量化改变了什么）：更宽的权重经「Quantize」变成更小的权重，每次 pass 读取的字节更少。注：「The loop still repeats once per generated token.」（这个循环仍然是每生成一个 token 重复一次。）图注：「Quantization moves fewer bytes, but it does not remove the one-pass-per-token loop.」（量化搬运的字节更少，但并没有消除每个 token 一次 pass 的循环。）](../../assets/images/karpathy-trick-faster-local-llms/05-quantization-loop.jpg)

但量化优化的仍然是同一个每次一个 token 的循环。每生成一个 token，主模型都必须再运行一次。

实际上，量化已经相当普遍，现在我们来了解 Uzu 作为推理引擎有何不同。

## Uzu 如何优化每次 pass 的字节数和 token 数

Uzu 瞄准解码循环中的两个量：减少每次 pass 传输的字节数，并增加每次 pass 接受的 token 数。

![示意图，说明 Uzu 同时使用两个杠杆。上方「Move fewer bytes」（搬运更少的字节）：模型权重经「Less weight traffic」（更少的权重流量）变成量化权重。下方「Get more work from each pass」（让每次 pass 做更多事）：一次模型 pass 只产生一个 token，而推测验证（Speculative verification）一次得到多个被接受的 token（四个绿色、一个红色被拒绝）。图注：「Move fewer bytes, then extract more accepted tokens from each pass」（先搬运更少的字节，再从每次 pass 中取出更多被接受的 token）。](../../assets/images/karpathy-trick-faster-local-llms/06-two-levers.jpg)

量化负责第一个量。它用更少的比特存储模型权重。更小的 checkpoint 所需的内存流量更少，也能为上下文和应用状态留出更多统一内存。

推测解码（speculative decoding）负责第二个量。它同时验证多个候选 token。如果多个候选通过验证，序列就一次前进多个 token。

许多本地引擎已经支持 4-bit 权重。Uzu 的不同之处在于围绕这种格式的硬件路径。

Mirai 为同一个基础模型发布多个优化过的 checkpoint，并按大小档位来标记：M 表示 Medium（中），L 表示 Large（大）。

这些标签描述的是 checkpoint，而不是另一种模型架构。

![示意图：同一个基础模型（Same base model）对应 Mirai 发布的不止一个优化 checkpoint。Mirai-M 是中等大小的 checkpoint，使用 4-bit 非对称整数，内存占用更小，每个权重 4 比特。Mirai-L 是较大的 checkpoint，使用 8-bit 对称整数，每个权重精度更高，每个权重 8 比特。中间注明「Checkpoint choice, not a new architecture」（这是 checkpoint 的选择，不是新架构）。图注：「M and L are two optimized checkpoints for the same model.」（M 和 L 是同一个模型的两个优化 checkpoint。）](../../assets/images/karpathy-trick-faster-local-llms/07-mirai-m-and-l.jpg)

- Medium checkpoint 使用 4-bit 非对称整数量化。
- Large checkpoint 使用 8-bit 对称量化。

Medium 偏向更小的内存占用，Large 则为每个权重保留更多比特。[Mirai 的量化文章](https://trymirai.com/blog/quantization)介绍了它如何把训练后量化与量化感知蒸馏结合起来。

选用整数格式是有意为之，因为它对硬件和压缩都有帮助。

更具体地说，与更早的 Apple GPU 不同，M5 在 int8 上达到最高的运算吞吐。

因此 Uzu 还会实时把激活值（层与层之间传递的中间值）量化为 8 比特。当矩阵乘法的两边都以整数存储时，推测验证步骤就能运行在 M5 硬件加速的 int8 矩阵路径上。

![示意图，标题「Integer execution on Apple M5」（在 Apple M5 上执行整数运算）。左侧「Integer weights」（整数权重，int8 矩阵输入）经「Use the integer path」（使用整数路径）进入「Apple M5 Neural Accelerators」（Apple M5 神经加速器）里的「Integer matrix multiplication」（整数矩阵乘法），注明吞吐是浮点路径的 2 倍；再进入「Speculative verification」（推测验证），一次验证多个位置，在一次验证 pass 里完成更多工作。下方的小条形图：浮点路径 1x，整数路径 2x（M5 报告的矩阵乘法吞吐）。图注：「The integer format matters because Uzu maps it to a faster M5 execution path.」（整数格式之所以重要，是因为 Uzu 把它映射到 M5 上更快的执行路径。）](../../assets/images/karpathy-trick-faster-local-llms/08-int8-on-m5.jpg)

更低的精度带来了另一个问题。

具体来说，当一组数值里含有离群值时，分组量化会引入舍入误差。

组内每个值共用同一个缩放系数（scale），而该系数必须能表示组内的最大幅值。于是较小的值能用到的整数档位更少，舍入误差也就更大。

量化之前，Uzu 会施加一个分块对角的随机 Hadamard 变换（Random Hadamard Transform）。Hadamard 矩阵只含 +1 和 -1 两种元素，外加一个整体缩放系数。

用它去乘一块权重，会把每个值混合到每个位置，于是一个很大的离群值就变成了许多中等大小的值。

「随机」指的是在混合之前施加的随机符号翻转，「分块对角」则表示每 32 个值构成的块各自独立混合。这个变换完全可逆，所以除了舍入之外，它不会改变模型的计算结果。

Mirai 选择 32 个元素，是为了与 Apple GPU 内核的 SIMD 宽度相匹配。SIMD 指一条指令同时在 32 个 GPU 线程上运行，因此一组线程可以变换一个块。

变换块和量化组控制的是不同的操作。

- 变换块决定 Hadamard 矩阵混合哪些值。
- 量化组决定哪些值共用量化参数。

这两个大小不必一致。

![示意图，对比「Before the transform」（变换前）与「After the transform」（变换后）。变换前：一组值共用一个缩放系数，其中一个很大的离群值（橙色）决定了范围，其余小值的精度很低。中间是紫色的「Random Hadamard Transform」（随机 Hadamard 变换），每次混合 32 个值。变换后：离群值的幅度被重新分配，共用的缩放系数更适配所有值。底部说明：「Transform block」（变换块）是被混合在一起的值，「Quantization group」（量化组）是共用缩放参数的值，二者是独立的设置，大小可以不同。图注：「The transform spreads an outlier before one shared scale rounds the values.」（变换先把离群值摊开，再由一个共用的缩放系数对数值取整。）](../../assets/images/karpathy-trick-faster-local-llms/09-hadamard-transform.jpg)

Uzu 的差异化在于对数值格式、变换和运行时内核的联合设计。量化降低了每次模型 pass 内的内存流量和计算量。

不过，普通解码每次目标模型 pass 仍然只返回一个 token。推测解码是它用来改善这一瓶颈的下一个杠杆。

## 一次 pass 产出多个 token

推测解码在主模型旁配备了一个小的草稿模型。

草稿（小）模型以很低的成本提出后续 token。主模型一起检查这些位置，接受有效的前缀，并从第一个被拒绝的 token 处继续。

假设草稿模型提出五个 token，而主模型同意前四个。那么这一次验证 pass 就让序列前进了五个 token：四个被接受的草稿 token，加上主模型自己在第五个位置给出的 token。

同样的文本，普通解码需要五次独立的主模型 pass。

![示意图。上方「Ordinary decoding」（普通解码）：四次「Main model pass」（主模型 pass）依次进行，每次产生一个 token，注明「Four accepted tokens need four passes」（四个被接受的 token 需要四次 pass）。下方「Speculative decoding」（推测解码）：「Draft model」（草稿模型）先提出若干 token，「Main model verifies together」（主模型一起验证），一次主模型 pass 接受四个 token（绿色），另有一个被拒绝（红色），注明「Four accepted tokens from one main-model pass」。图注：「The main model stays in control while one pass can advance several tokens.」（主模型始终掌控输出，同时一次 pass 可以推进多个 token。）](../../assets/images/karpathy-trick-faster-local-llms/10-ordinary-vs-speculative.jpg)

最终输出仍由主模型掌控。草稿模型只负责提出可以并行检查的 token。只要接受流程正确，目标模型的输出分布就不会改变。

验证步骤比一次一个 token 的解码需要更多计算。

但这条路径依然更受青睐，因为在本地批大小为 1 的推理中，当权重在内存里搬运时，运算能力常常闲置着。

推测解码把这部分闲置的算力用起来，以减少主模型 pass 的次数。

这个取舍取决于接受率。更长的草稿会形成更大的验证批次，也会增加较早处的一个错误导致后续 token 全部作废的概率。

![示意图，标题「How many tokens does the drafter propose?」（草稿模型提出多少个 token？）。上方：普通草稿模型「Draft model」起草 3 到 4 个 token，进入「Target-model verification」（目标模型验证），属于「Small verification batch」（较小的验证批次）。下方：「Uzu drafter」的草稿预算为 16 到 32 个 token，形成较大的验证批次，在 M5 上进行目标模型验证，每次 pass 的矩阵运算更多。注：「Draft budget is not the accepted-token count」（草稿预算不等于被接受的 token 数）；「A longer draft creates more chances for an early rejection」（更长的草稿会带来更多早期被拒绝的机会）。图注：「Uzu builds a larger verification batch, but the useful gain still depends on acceptance.」（Uzu 构建了更大的验证批次，但真正的收益仍取决于接受率。）](../../assets/images/karpathy-trick-faster-local-llms/11-drafter-budget.jpg)

许多模型原生的系统会起草三四个 token。一个常见例子是多 token 预测（MTP）：在模型本身中训练出额外的预测头，用来猜接下来的几个 token。

Uzu 在 M5 路径上使用 16 到 32 个 token 的预算。本文后面用到的 Qwen3.5 9B checkpoint，自带针对 M5 系列芯片的 16 个 token 的树预算。

这么大的批次能让 M5 的 Neural Accelerators 有足够的工作量。它们是内置在每个 GPU 核心里的矩阵单元，只有当矩阵乘法有很多行时才划算。一次检查 16 个候选 token，给它们的就是 16 行的工作量，而不是 1 行。

更长的并行草稿会引入连贯性问题。

### 并行草稿生成的问题

快速的并行草稿模型会一次预测多个未来位置。

正如预期，每个位置都能看到已有的上下文，却看不到更早草稿位置上选中的 token。

比如一个以「She went to the store to buy」结尾的提示词。各个独立的位置可能分别偏好「a」「few」「of」和「milk」。每个 token 单独看都说得通，合在一起却成了「a few of milk」。

![示意图，标题「Parallel positions do not see each other's choices」（并行位置看不到彼此的选择）。已有上下文是「She went to the store to buy」。四个未来位置分别预测「a」「few」「of」「milk」，每个位置都「Sees context only」（只看到上下文），注明「No earlier draft choices are visible」（看不到更早的草稿选择）。拼在一起得到「a few of milk」，被标为无效序列，并注明「Early mismatch rejects the remaining chain」（较早的不匹配会让剩余整条链被拒绝）。注：「Each token can look plausible alone. The sequence is invalid.」（每个 token 单独看都合理，序列却是无效的。）图注：「Parallel predictions can agree with the prompt and still disagree with one another.」（并行预测可以与提示词一致，却彼此不一致。）](../../assets/images/karpathy-trick-faster-local-llms/12-parallel-positions.jpg)

较早的一处不匹配，就会导致后面的整条链被拒绝。这就是为什么并行草稿越长，接受率往往越低。位置越多，单个看似合理的 token 拼成无效序列的机会就越多。

[Trees from Marginals](https://arxiv.org/abs/2607.06763) 这篇论文引入了 Weaver 来修补这个弱点。在论文的研究设置中，Weaver 是一个 56.7M 参数的自回归适配器。它作用于候选短名单，而不是在完整词表上做投影。

![示意图，标题「Weaver transforms independent token candidate into coherent proposal trees」（Weaver 把相互独立的 token 候选变成连贯的提议树）。左侧是各位置的候选列表：List 1 为 a、the、some；List 2 为 gallon、bottle、liter、can 等；List 3 为 of；List 4 为 milk、juice、water、oil 等。经过 Weaver（56.7M 参数，根据先前的选择逐个挑选 token）后，得到提议树：被接受的路径为 a、gallon、of、milk，另一个备选分支为 a、bottle、of、juice，由主模型验证整棵树（Main model verifies tree）。图注：「Weaver restores dependencies without projecting over the full vocabulary.」（Weaver 在不对完整词表做投影的情况下恢复了依赖关系。）](../../assets/images/karpathy-trick-faster-local-llms/13-weaver.jpg)

并行的 DFlash 草稿模型先一次性为每个未来位置预测可能的候选。然后 Weaver 按顺序从这些候选中挑选，每一次选择都可以依赖此前的选择。

前面的例子现在可以变成「a gallon of milk」。后面的选择会沿着已经选定的路径进行。

Weaver 还可以保留多条连贯的路径。一个分支可能是「a gallon of milk」，另一个可能是「a bottle of juice」。主模型验证整棵树，并接受最长的有效路径。

![示意图：从左侧的短语「speculative decoding」出发，每一步分出多个候选词，形成一棵由词组成的树。第一层候选：keeps、turns、borrows、hides；第二层：guesses、latency、sampling、speed；第三层：from、exact、behind、into；第四层：batched、smaller、while、verified；最后一层：tokens、accelerating、checks、models。多条路径交叉，每一条路径是一个可能的接续。](../../assets/images/karpathy-trick-faster-local-llms/14-token-tree-words.jpg)

树的形状可以随提示词调整。可预测的代码可以支撑一条长而窄的分支；开放式写作则可能需要更短、备选更多的分支。

![示意图，标题「The useful tree shape depends on the prompt」（有用的树形取决于提示词）。左侧「Predictable code」（可预测的代码）：从「for i in range」出发，沿着「( len ( items ) )」这条较长的路径延伸，只有少量备选，标注「Longer path, few alternatives」（路径更长，备选更少）和「High-confidence continuation」（高置信度的接续）。右侧「Open-ended writing」（开放式写作）：从「The product should」出发，分出 reduce cost、save time、protect data 三条较短的路径，标注「Shorter paths, more alternatives」（路径更短，备选更多）和「Several plausible continuations」（有多个合理的接续）。图注：「Predictable continuations support depth. Uncertain continuations need breadth.」（可预测的接续支持深度，不确定的接续需要广度。）](../../assets/images/karpathy-trick-faster-local-llms/15-tree-shape.jpg)

论文报告称，相比经过优化的 DFlash 基线提升了 24.7%，相比自回归解码有 4.37 倍的加速。这些实验用的是 CUDA 和 SGLang。它们是研究结果，并不是 Uzu 的普适测量值。

Uzu 把同样的起草思路用到了它面向 Apple 的运行时上。剩下的问题是如何在目标模型上高效地验证树。

## 在不恢复模型状态的前提下验证草稿树

有些模型层会保留一个持续更新的内部状态。每个新 token 都会读取并更新这个状态。只有一条序列时，运行时按顺序应用这些更新。

草稿树会产生多条可能的后续序列。每个分支对状态的更新各不相同。如果运行时在检查某个分支时就更新了实时状态，那么在检查另一个分支之前，就必须先恢复之前的状态。在一棵大树上重复这个过程，会增加内存操作和重复工作。

Qwen3.5 和 Qwen3.6 包含带状态的层，称为 Gated DeltaNet 层。注意力层会保留一个不断增长的、包含所有过去 token 的缓存；Gated DeltaNet 层则把它见过的一切压缩进一个固定大小的状态，每个被接受的 token 都会改变这个状态。

在 Qwen3.5 9B 中，32 层里有 24 层是这种类型。

Uzu 把检查分支与提交状态分开。验证期间，它计算每个候选分支所需的值，但不改动实时状态。然后主模型选出被接受的路径，Uzu 只对被接受的 token 应用状态更新。

![示意图。上方「Rollback-heavy verification」（依赖大量回滚的验证）：当前递归状态依次执行「Save」（保存）、「Explore branch」（探索分支）、「Restore」（恢复），在各分支上反复进行，注明「State work repeats across branches」（状态工作在各分支间重复），最终得到相同的输出 token。下方「Uzu rollback-free verification」（Uzu 的无回滚验证）：当前递归状态经「Verify full tree in one recurrence-free pass」（在一次无递归的 pass 里验证整棵树），再在路径确定后用「Commit one state update」（一次性提交状态更新）完成，注明「Delay the state update until the path is known」（推迟状态更新，直到路径已知），采用被接受的分支（Accepted branch）。图注：「Verify every candidate first, then update recurrent state once.」（先验证每个候选，再一次性更新递归状态。）](../../assets/images/karpathy-trick-faster-local-llms/16-rollback-free-verification.jpg)

[Uzu 的实现说明](https://trymirai.com/blog/speculative-decoding-in-uzu)把这称为无回滚的树验证（rollback-free tree verification）。它的 Metal 内核在一次无递归的 pass 里就算出整棵树的 DeltaNet 输出，而不是沿着每个分支逐个 token 地推进。

随后只沿着选定的路径提交状态，所以永远不会有需要回滚的错误更新。

这一点很重要，因为只有验证的成本低于普通的逐 token 解码时，推测解码才有帮助。反复恢复状态会吃掉一部分收益。

Weaver 与无回滚验证结合起来，让 Uzu 能提出很长的 token 序列，并在不反复恢复模型状态的情况下检查它们。

## 在基础款 M5 上是什么样子

为了看清普通解码、传统推测解码和 Uzu 方案之间的差别，我们在一台搭载基础款 M5 芯片和 16 GB 统一内存的 MacBook Pro 上，用三种方式运行了同一个 Qwen3.5 9B 模型：

- llama.cpp，不使用推测解码
- llama.cpp，用模型内置的 MTP 头向前起草 3 个 token，也就是传统配置
- Uzu，使用 DFlash 和 Weaver

三者都使用 4-bit 权重和同一个提示词：「Write a python function to merge two sorted lists.」

![视频封面帧：三个并排的终端窗格，分别运行 llama.cpp、llama.cpp 加 MTP（起草 3 个 token）和 Mirai 推测解码，计时均为 0.0 s。](../../assets/images/karpathy-trick-faster-local-llms/19-video-three-ways-poster.jpg)

_视频（约 45 秒，原文为内嵌视频，此处仅保留封面帧）：三个窗格同时运行同一个提示词，分别是 llama.cpp、开启 MTP 的 llama.cpp（3 个草稿 token），以及 Mirai 的推测解码。_

## 已公布的基准测试对比

目前已经有一些公开的 Uzu 基准测试，衡量输出速度、输入速度、内存和量化质量。

下面的推测解码结果使用的是 [Qwen3.6 27B Mirai-M](https://trymirai.com/local-models/alibaba-qwen3-6-27b-mirai-mirai-m-4)。这个 checkpoint 占 15.6 GB。Mirai 在一台 128 GB 内存的 M5 Max 上测量了它。

![横向条形图，标题「Qwen3.6 27B Mirai-M on Apple M5 Max 128 GB」，横轴为每秒输出 token 数（Output tokens per second）。Uzu + spec. decoding（推测解码）114 tok/s，MTPLX 55 tok/s，llama.cpp 30 tok/s，MLX 26 tok/s。脚注：「Source: Mirai model page, benchmarked 16 September 2026. Not independently reproduced.」（来源：Mirai 模型页面，测试于 2026 年 9 月 16 日，未经独立复现。）](../../assets/images/karpathy-trick-faster-local-llms/17-benchmark-bar-chart.jpg)

这些数字表明 Uzu 的速度是：

- MTPLX 的 2.1 倍
- llama.cpp 的 3.8 倍
- MLX 的 4.4 倍

此外，不开启推测时，Uzu 达到每秒 35.54 个 token；开启推测的结果达到每秒 114 个 token。推测路径因此带来 3.2 倍的提升。

另外还有按提示词类型划分的输出生成速度结果。

![表格，标题「Published output generation speed」（已公布的输出生成速度），副标题「Qwen3.6 27B comparison on Apple M5 Max, 128 GB」，说明「Generated output tokens per second. Higher is faster.」（每秒生成的输出 token 数，越高越快）。HumanEval 代码题：Uzu 115.80、MTPLX 55.73、llama.cpp 33.52 tokens/s。MATH-500 数学题：Uzu 130.72、MTPLX 58.24、llama.cpp 27.53 tokens/s。MT-Bench 对话：Uzu 95.48、MTPLX 52.23、llama.cpp 27.96 tokens/s。底部注明：「These values measure generation speed, not task accuracy.」（这些数值衡量的是生成速度，而不是任务准确率。）](../../assets/images/karpathy-trick-faster-local-llms/18-benchmark-table.jpg)

代码和数学包含很多可预测的接续。开放式对话能给草稿模型的可靠 token 则少得多。因此，推测解码的速度取决于工作负载，而不是模型的一个固定数字。

## 在本地运行模型并检视运行时

检验 Uzu 最快的方式是用它的命令行工具。它通过 Homebrew 安装，首次使用时会下载所选模型。

```bash
brew install mirai

mirai --model trymirai/Qwen3.5-9B-M \
  -m "Write a python function to merge two sorted lists"
```

我们在搭载基础款 M5 芯片和 16 GB 统一内存的 MacBook Pro 上，于 macOS 26.6.2 下，用 Mirai CLI 0.6.1 运行了这条命令。第一次运行会下载模型。

下面是一次实时运行：

![视频封面帧：终端里运行 mirai 命令行，模型为 trymirai/Qwen3.5-9B-M，提示词是「Write a python function to merge two sorted lists」。](../../assets/images/karpathy-trick-faster-local-llms/20-video-cli-poster.jpg)

_视频（约 20 秒，原文为内嵌视频，此处仅保留封面帧）：在终端里运行一次上面的 Mirai 命令。_

回答结束后，CLI 打印了这些统计信息：

```markdown
time to first token: 0.12 s
prefill speed: 161.11 t/s
generation speed: 98.10 t/s
tokens per forward pass: 8.39 t/f
memory used: 5.77 GB
total energy: 114.90 J
input energy per token: 0.11 J/tok
output energy per token: 0.16 J/tok
duration: 7.36 s
```

这些数字的含义如下：

- 首 token 时间（Time to first token）是你等待答案第一个 token 出现所花的时间。其中大部分花在读取提示词上。
- 预填充速度（Prefill speed）是引擎读取提示词的速度，单位是每秒多少个提示词 token。我们的提示词只有大约 20 个 token，太短，这个数字说明不了太多。提示词越长，这个数值会越高。
- 生成速度（Generation speed）是回答生成的速度，单位是每秒多少个输出 token。这就是前面讲过的解码阶段，也就是被内存上限拖住的那个阶段。
- 每次前向 pass 的 token 数（Tokens per forward pass）是 9B 模型每次 pass 平均产出多少个输出 token。普通解码恰好是 1.00。
- 已用内存（Memory used）是引擎占用的统一内存，主要是模型权重，加上草稿模型和缓存。

8.39 t/f 这个值体现了推测路径在起作用。平均而言，9B 模型的每次前向 pass 产出约 8 个 token。这就是为什么在一颗一次一个 token 的上限约为 29 的芯片上，生成速度能达到 98 tok/s。

每次运行的速度略有不同。在我们多次运行这条命令的过程中，生成速度在 92 到 117 tok/s 之间，每次 pass 7.5 到 9.6 个 token。

推测是按芯片开启的。这个 checkpoint 的推测器（speculator）配置列出了 M5、M5 Pro 和 M5 Max，所以在 M1 到 M4 的 Mac 上，同样的命令会不带草稿模型运行，并报告 1.00 t/f。

CLI 会给出延迟、吞吐、内存、能耗和推测相关的数据。现在我们可以在应用中调用同一个运行时了。

## 通过本地应用端点调用 Uzu

Uzu 可以暴露一个与 OpenAI 兼容的 HTTP 端点。模型仍然跑在用户的 Mac 上。HTTP 请求只经过本地回环接口。

在一个终端里启动服务器：

```bash
mirai server --model trymirai/Qwen3.5-9B-M --port 8000
```

服务器加载一个本地 checkpoint 并监听 127.0.0.1，同一台 Mac 上的进程都可以调用它。这对已经通过 OpenAI 聊天协议交互的现有应用很有用。

默认情况下，Uzu 会保留前缀缓存。它存储之前提示词中已处理过的开头部分，这样重复的提示词就能跳过大部分预填充。`--no-prefix-cache` 会关掉它，让每个测试请求都做完整的工作，重复运行之间才有可比性。

现有应用只需把 OpenAI 客户端指向 `http://127.0.0.1:8000/v1`，即可切换到 Uzu。下一节用一个小客户端，以完全相同的方式给 Uzu、MLX 和 llama.cpp 计时。

## 用同一个客户端测 Uzu、MLX 和 llama.cpp

下面是在基础款 M5 上，用每个引擎各跑一遍同一个提示词。每个引擎都是单独运行的，机器上没有运行其他程序。

![视频封面帧：三个并排的终端窗格，分别运行 llama.cpp、MLX 和 Mirai 的 uzu，模型为 Qwen3.5 9B 4-bit。](../../assets/images/karpathy-trick-faster-local-llms/21-video-three-engines-poster.jpg)

_视频（约 39 秒，原文为内嵌视频，此处仅保留封面帧）：在基础款 M5 上，三个引擎各自运行同一个提示词。_

llama.cpp 和 MLX 都低于每秒 29 个 token 的上限，这符合每次 pass 只产出一个 token 时的预期。在这段录像里，同一块芯片上 Uzu 的生成速度大约是 MLX 的 3.7 倍。

想用你自己的提示词跑这个对比，就把每个引擎都启动成本地服务器，再用同一个客户端给三者计时。

本地服务器接口给了我们一种实用的对比方法。

Uzu、MLX LM 和 llama.cpp 都能暴露 OpenAI 风格的聊天端点。我们可以让三者都跑 Qwen3.5 9B，并给每个服务器发送相同的提示词。

用 [Mirai 的 4-bit Medium checkpoint](https://huggingface.co/trymirai/Qwen3.5-9B-M) 启动 Uzu：

```bash
mirai server \
  --model trymirai/Qwen3.5-9B-M \
  --port 8000 \
  --no-prefix-cache
```

用同一个基础模型的 [4-bit MLX 转换版](https://huggingface.co/mlx-community/Qwen3.5-9B-4bit) 启动 MLX LM：

```bash
brew install uv
uv tool install mlx-lm
uv tool update-shell
```

`uv tool update-shell` 会把包含 `mlx_lm.server` 的目录加入你的 shell 路径。

运行之后新开一个终端，再启动服务器：

```bash
mlx_lm.server \
  --model mlx-community/Qwen3.5-9B-4bit \
  --port 8001
```

用 Mirai 公布的对比中所用的 [Q4_K_S GGUF checkpoint](https://huggingface.co/unsloth/Qwen3.5-9B-MTP-GGUF/blob/main/Qwen3.5-9B-Q4_K_S.gguf) 启动 llama.cpp：

```bash
brew install llama.cpp
llama-server --version

llama-server \
  -hf unsloth/Qwen3.5-9B-MTP-GGUF:Q4_K_S \
  --alias qwen3.5-9b-q4-k-s \
  -ngl 99 -fa on -c 8192 -np 1 \
  --port 8002
```

`-c 8192` 避免 llama.cpp 预留模型完整的 262K 上下文，否则在 16 GB 的 Mac 上，这些预留空间加上权重会超出内存容量。`-np 1` 只运行一个槽位。要像第一个视频里那样打开 llama.cpp 的 MTP 起草，加上 `--spec-type draft-mtp --spec-draft-n-max 3`。MTP 需要 `-np 1`。

每个服务器首次启动时都会下载自己的 checkpoint。请一次只运行一个服务器，这样测量期间统一内存里只有一份 Qwen3.5 9B。

这三个 checkpoint 来自同一个 Qwen3.5 9B 模型，但文件格式和量化配方并不相同。Uzu 用 Mirai-M，MLX 用它自己的 4-bit 转换版，llama.cpp 用 Q4_K_S。因此，这是对开发者能实际跑起来的完整引擎路径的对比，而不是只测内核的测试。

针对 8000、8001 和 8002 端口运行基准测试客户端，一次一个服务器。

测试框架应当固定提示词文本、输出上限、采样设置和运行次数。要使用质量相当的量化，而不只是位宽相近。把引擎自带的指标和端到端的客户端耗时并排记录下来。

最后是一个独立的客户端。把它保存为 `compare_client.py`。它只用 Python 标准库，向任何与 OpenAI 兼容的本地端点发送同一个确定性的提示词。

它会关闭思考，让每个引擎直接作答，并向每个服务器索取 token 用量。它会报告首 token 时间、端到端时间和解码速度。

Uzu 还会报告它跑了多少次目标模型 pass，所以对 Uzu，脚本还会打印每次 pass 的 token 数。

```python
import json, os, sys, time, urllib.request

PROMPT = "Write a Python function that merges two sorted lists."

body = json.dumps({
    "model": os.environ["MODEL"],
    "messages": [{"role": "user", "content": PROMPT}],
    "temperature": 0,                                    # same answer every run
    "max_tokens": 1024,
    "stream": True,                                      # tokens arrive as they are made
    "stream_options": {"include_usage": True},           # server reports token counts
    "chat_template_kwargs": {"enable_thinking": False},  # answer directly, no thinking
}).encode()
request = urllib.request.Request(os.environ["ENDPOINT"], body, {"Content-Type": "application/json"})

start = time.perf_counter()
first = last = None
usage = {}

with urllib.request.urlopen(request, timeout=600) as response:
    for line in response:
        line = line.decode().strip()
        if not line.startswith("data:"):
            continue
        data = line[5:].strip()
        if data == "[DONE]":
            break
        event = json.loads(data)
        usage = event.get("usage") or usage
        for choice in event.get("choices") or []:
            delta = choice.get("delta") or {}
            text = delta.get("content") or ""
            if text or delta.get("reasoning_content") or delta.get("reasoning"):
                last = time.perf_counter()
                first = first or last
            print(text, end="", flush=True)

if first is None:
    sys.exit("No tokens received. Check the server log.")

tokens = usage.get("completion_tokens", 0)
print(f"\n\ntime to first token: {first - start:.2f} s")
print(f"end-to-end time:     {time.perf_counter() - start:.2f} s")
if tokens > 1 and last > first:
    print(f"decode speed:        {(tokens - 1) / (last - first):.1f} tok/s")
if usage.get("spec_verify_ct"):  # only Uzu reports how many model passes it ran
    print(f"tokens per pass:     {tokens / usage['spec_verify_ct']:.2f}")
```

## 逐个运行每个引擎

一次只运行一个服务器，这样统一内存里只有一份模型，两个引擎也不会争抢内存带宽。

对每个引擎，先在一个终端里启动服务器，再在第二个终端里把客户端运行两次。第一次运行包含预热工作，所以丢掉它，保留第二次。换下一个之前，用 Ctrl-C 停掉服务器。

对 Uzu，在第一个终端里启动服务器：

```bash
mirai server --model trymirai/Qwen3.5-9B-M --port 8000 --no-prefix-cache
```

在第二个终端里运行客户端：

```bash
ENDPOINT=http://127.0.0.1:8000/v1/chat/completions \
MODEL=trymirai/Qwen3.5-9B-M \
python3 compare_client.py
```

把客户端运行两次。丢掉第一次的结果，因为它包含预热工作。保留第二次的结果，以及 Uzu 服务器打印的解码统计。然后用 Ctrl-C 停掉 Uzu。

在第一个终端里启动 MLX：

```bash
mlx_lm.server --model mlx-community/Qwen3.5-9B-4bit --port 8001
```

在第二个终端里运行同一个客户端：

```bash
ENDPOINT=http://127.0.0.1:8001/v1/chat/completions \
MODEL=mlx-community/Qwen3.5-9B-4bit \
python3 compare_client.py
```

同样，丢掉第一次运行，保留第二次。用 Ctrl-C 停掉 MLX。

在第一个终端里启动 llama.cpp：

```bash
llama-server \
  -hf unsloth/Qwen3.5-9B-MTP-GGUF:Q4_K_S \
  --alias qwen3.5-9b-q4-k-s \
  -ngl 99 -fa on -c 8192 -np 1 \
  --port 8002
```

在第二个终端里运行客户端：

```bash
ENDPOINT=http://127.0.0.1:8002/v1/chat/completions \
MODEL=qwen3.5-9b-q4-k-s \
python3 compare_client.py
```

丢掉第一次运行，保留第二次。对比时应当固定下面这些设置：

- Mac 及其电源模式
- 提示词和聊天模板
- 输出 token 上限
- 温度和采样设置
- 预热次数
- 测量请求的数量

客户端测得的解码速度包含 HTTP 流式传输，所以应当比各引擎在自己日志里打印的速度略低。请把客户端的数字彼此对比，不要拿去和 CLI 的数字比。

Mirai CLI 没有关闭推测的开关，所以这个流程对比的是完整的引擎路径，而不是单独隔离出 DFlash-Weaver。

第一个视频里 llama.cpp 开启和不开启 MTP 的两次运行，是对推测解码带来了什么这件事最接近的同引擎对照。

## 结论

加载一个量化后的 checkpoint，只是本地推理的第一步。

真正的难题，是当每个请求都在用户设备上以批大小 1 运行时，如何让生成依然有用。

Uzu 在多个层面上处理这个问题。

- 量化降低内存流量。
- 它的 Metal 内核面向 Apple 硬件。
- DFlash-Weaver 提出更长的 token 序列，而无回滚验证在不反复恢复循环状态（recurrent state）的情况下检查它们。

在基础款 M5 上，这套组合让一个 4-bit 的 9B 模型，从使用原生 llama.cpp 时的每秒 22 个 token，提升到同一提示词下使用 Uzu 时的 92（译注：原文此处写作 “to between 92 with Uzu”，似乎漏了上限，前文给出的范围是 92 到 117）。

接受率会随工作负载变化。硬件、量化质量、上下文长度和散热状态也都可能改变结果。正确的测试应使用应用自己的提示词，并在测延迟的同时测质量。

如果你想深入了解，[Uzu 仓库](https://github.com/trymirai/uzu)包含引擎、本地服务器、构建说明，以及 Rust、Swift、Python 和 TypeScript 的绑定。

```bash
git clone https://github.com/trymirai/uzu.git
```

先从本地服务器开始，运行本文的基准测试客户端，再把示例提示词换成实际产品中的请求。

![Uzu 的 GitHub README 截图：顶部是写着「UZU INFERENCE ENGINE」的横幅，下面是一排徽章（MIT 许可证、测试通过、版本 v0.5.30、支持 Python、TypeScript、Swift，平台为 iOS 和 macOS 等）。标题 uzu 之下写着：一个面向 AI 模型的高性能推理引擎，让你可以直接在应用里部署 AI，零延迟、完全的数据隐私、没有推理成本。主要特性包括简单的高层 API、统一的模型配置、可追溯的计算、利用 Apple 设备的统一内存，以及广泛的模型支持。](../../assets/images/karpathy-trick-faster-local-llms/03-uzu-readme.jpg)

[在 GitHub 上找到 Uzu →](https://github.com/trymirai/uzu)

（别忘了给它点个 star ⭐️）

祝你愉快！
