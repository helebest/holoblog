---
title: Mistral 5 架构笔记
pubDatetime: 2026-12-18T21:32:38+08:00
author: Sebastian Raschka（@rasbt）
sourceType: translation
translationOf: https://x.com/rasbt/status/2133918364170965102
tags:
  - 工程实践
  - 译文
description: 翻译转载 Sebastian Raschka（@rasbt）原文：Mistral 发布了 Mistral 5 Flash（422B-A24B）和 Mistral 5 Nano（95B-A7B）。文章解读这两个与 NVIDIA Nemotron 团队共同预训练的模型的架构，包括混合注意力、稀疏多查询注意力、Gated DeltaProduct 和 Shortcut Latent MoE，并用 Artificial Analysis 的基准结果与 DeepSeek V4.1 Flash 1214 对比，最后给出 Nano 在 DGX Spark 上的内存占用与速度实测。
ogImage: ../../assets/images/mistral-5-architecture-notes/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[Mistral 5 Architecture Notes](https://x.com/rasbt/status/2133918364170965102)，作者 Sebastian Raschka（[@rasbt](https://x.com/rasbt)），发布于 2026 年 12 月 18 日 21:32（北京时间）。

---

![封面图：并排展示两张架构图。左侧为「Mistral 5 Flash Preview (422B-A24B)」，总参数 422.1B，每个 token 激活 24.1B，52 个解码器块共 92 个子层，含 40 个 GDP 层、12 个 sparse MQA 层、36 个 latent MoE 层和 4 个稠密 FFN；右侧为「Mistral 5 Nano Preview (95B-A7B)」，总参数 95.2B，每个 token 激活 6.7B，40 个解码器块共 72 个子层，含 32 个 GDP 层、8 个 sparse MQA 层、28 个 latent MoE 层和 4 个稠密 FFN。两张图都画出了解码器块顺序，以及 Gated DeltaProduct、Sparse multi-query attention 和 Shortcut latent MoE 的结构。](../../assets/images/mistral-5-architecture-notes/01-cover.jpg)

这周（又）够热闹的！就在 [DeepSeek-V4.1-Flash-1214](https://sebastianraschka.com/blog/2026/kimi-k3-1-pro-vs-deepseek-v4-1-flash.html) 发布仅 3 天后，Mistral 就推出了全新 [Mistral 5](https://mistral.ai/news/mistral-5/) 系列的两个模型：[Mistral 5 Flash（422B-A24B）](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview) 以及更小的 [Mistral 5 Nano（95B-A7B）](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview)。

我已经把这两个模型都加进了我的 [LLM Architecture Gallery](https://sebastianraschka.com/llm-architecture-gallery/?compare=mistral-5-flash-preview-422b-a24b,mistral-5-nano-preview-95b-a7b#architecture-diff-tool)。先来看看较大的那款。

![Mistral 5 Flash Preview（422B-A24B）架构图：总参数 422.1B，每个 token 激活 24.1B，未画出视觉编码器和 MTP 头；词表大小 262,144，上下文长度 100 万 token，使用 token 嵌入（5,632）和 3 条残差流。中间一列列出 52 个解码器块的顺序（块 1 到 52），每块的 mixer 为 GDP 或 sparse MQA，FFN 为 latent MoE、稠密或无；52 个块共 92 个子层，其中 40 个 GDP 层、12 个 sparse MQA 层、36 个 latent MoE 层和 4 个稠密 FFN。右侧分别展示 Gated DeltaProduct（GDP，40 头线性注意力，每个查询和键 128 维，每个值 64 维，Conv1D 卷积核大小为 4，每个 token 做 3 次 Householder 更新）、Sparse multi-query attention（MQA，32 个查询头，1 个 KV 头，每个头 256 维，不使用位置编码 NoPE，4 个大小为 128 的索引器头，每次查询最多选 2,048 个 token）和 Shortcut latent MoE（降维 5,632 到 1,536，512 个路由专家中选 10 个，FFN 宽度 7,168，1 个始终激活的共享专家，升维 1,536 到 5,632；路由器在 mixer 之前读取全部 5,632 维输入，专家和稠密 FFN 使用截断平方 ReLU）。](../../assets/images/mistral-5-architecture-notes/02-figure-1-flash.jpg)

<em>图 1。[Mistral 5 Flash Preview](https://sebastianraschka.com/llm-architecture-gallery/models/mistral-5-flash-preview-422b-a24b/)。全部 422B 参数中，每个 token 约激活 24B。两张图中我都省略了视觉编码器和多 token 预测头。</em>

顺便说一句，为什么模型卡上写的是 92 个子层，而我只画了 52 个解码器块？看图 1 的中间一列就会发现，36 个块带有混合专家（MoE）层，4 个块带有稠密前馈层，还有 12 个块完全跳过了前馈层。把前馈层单独计入，就得到 52 + 36 + 4 = 92。

![Mistral 5 Nano Preview（95B-A7B）架构图：总参数 95.2B，每个 token 激活 6.7B，未画出视觉编码器和 MTP 头；词表大小 262,144，上下文长度 100 万 token，使用 token 嵌入（3,072）和 3 条残差流。中间一列列出 40 个解码器块的顺序（块 1 到 40），每块的 mixer 为 GDP 或 sparse MQA，FFN 为 latent MoE、稠密或无；40 个块共 72 个子层，其中 32 个 GDP 层、8 个 sparse MQA 层、28 个 latent MoE 层和 4 个稠密 FFN。右侧分别展示 Gated DeltaProduct（GDP，24 头线性注意力，每个查询和键 128 维，每个值 64 维，Conv1D 卷积核大小为 4，每个 token 做 3 次 Householder 更新）、Sparse multi-query attention（MQA，16 个查询头，1 个 KV 头，每个头 256 维，不使用位置编码 NoPE，4 个大小为 128 的索引器头，每次查询最多选 2,048 个 token）和 Shortcut latent MoE（降维 3,072 到 768，512 个路由专家中选 10 个，FFN 宽度 4,096，1 个始终激活的共享专家，升维 768 到 3,072；路由器在 mixer 之前读取全部 3,072 维输入，专家和稠密 FFN 使用截断平方 ReLU）。](../../assets/images/mistral-5-architecture-notes/03-figure-2-nano.jpg)

<em>图 2。用同样的方法计算 [Mistral 5 Nano Preview](https://sebastianraschka.com/llm-architecture-gallery/models/mistral-5-nano-preview-95b-a7b/)，得到 40 + 28 + 4 = 72 个子层。这里，95B 参数中每个 token 约激活 7B。</em>

总体来看，这两个架构让我想起了 [Nemotron 3.5 Super VL](https://sebastianraschka.com/llm-architecture-gallery/models/nemotron-3-5-super-vl-120b-a12b/)，这也在情理之中，因为 Mistral 和 NVIDIA 的 Nemotron 团队[共同预训练](https://mistral.ai/news/mistral-5/)了这些模型。不过，其中有几处有意思的调整。

> Mistral 5（即 NemoChonks）是与 NVIDIA 在 DSX AI Factory Platform 上合作创建的，属于 Nemotron Coalition 的一部分。具体而言，该模型由 Mistral 和 Nemotron 的预训练团队联合预训练，再由 Mistral 完成后训练。

<em>Mistral，[Mistral 5. Nano and Flash](https://mistral.ai/news/mistral-5/)</em>

第一，与 Nemotron 3.5 类似，Mistral 5 采用[混合架构](https://sebastianraschka.com/llm-architecture-gallery/hybrid-attention/)。例如，Nano 的 40 个解码器块中，只有 8 个使用 softmax 注意力，其余 32 个使用线性注意力（下文详述）。

在 softmax 注意力层中，Nemotron 使用[分组查询注意力（GQA）](https://sebastianraschka.com/llm-architecture-gallery/gqa/)，而 Mistral 使用[多查询注意力（MQA）](https://arxiv.org/abs/1911.02150)。你可以把 MQA 看作 GQA 的一种极端形式：所有查询头共享同一个键头和同一个值头。

此外，他们还借鉴了 [DeepSeek 稀疏注意力（DSA）](https://sebastianraschka.com/llm-architecture-gallery/deepseek-sparse-attention/)中“稀疏”的部分。也就是说，每生成一个新 token，索引器都会选出最多 2,048 个 token 位置，这些位置同样由所有查询头共享。

![示意图：多查询注意力（MQA）只有一个共享的 KV 头，供查询头 1、2、……、15、16 使用；加上 DeepSeek 稀疏注意力（DSA）的 Top-3 掩码示例，就得到 Sparse MQA（Nano）。索引器最多选出 2,048 个 token；图中位置 1 到 6 里，位置 1、4、6 被选中，对于 token 6，全部 16 个查询头都关注 token 1、4 和 6。](../../assets/images/mistral-5-architecture-notes/04-figure-3-sparse-mqa.png)

<em>图 3。为了让图更紧凑，我用 3 个位置代替了 2,048 个位置。对于第 6 个 token，Nano 的全部 16 个查询头都关注 token 1、4 和 6。当然，每个头可以为这 3 个 token 分配不同的注意力权重。</em>

因此，如果把 100 万 token 的上下文窗口填满，每个查询头仅关注约 0.2% 的 token。（我们仍需把其余的键和值保留在 KV 缓存中，因为下一个 token 可能需要用到它们。）

第二，你可能还记得 [Qwen3-Next](https://qwen.ai/blog?id=qwen3-next) 中的 [Gated DeltaNet](https://sebastianraschka.com/llms-from-scratch/ch04/08_deltanet/)。在 Nano 的其余 32 个块中，Mistral 使用了 Gated DeltaNet 的一个变体，名为 [Gated DeltaProduct](https://arxiv.org/abs/2502.10297)。（Nemotron 3.5 在这里使用的是 Mamba-2。）

在 Gated DeltaNet 中，我们对每个 token 应用一次 delta 规则，以更新固定大小的记忆矩阵。在 Mistral 5 中，我们对同一个矩阵连续更新 3 次，每次使用不同的键、值和[更新强度](https://github.com/mistral/Mistral5-NemoChonk-Preview/blob/16916ca8d880553d3fa46e40715654c1b6d2f2c3/vllm/models/mistral/mistral_large5/nvidia/gdp.py#L159-L203)，随后再从该矩阵中读取一次。如果把这 3 次更新写成一个方程，就会得到 3 个状态转移矩阵的乘积（DeltaProduct 一名由此而来）。

![对比图：左侧 Gated DeltaNet（Qwen3-Next）每个 token 应用 1 次 delta 规则，RMSNorm 位于输出门之前；右侧 Gated DeltaProduct 每个 token 应用 3 次 delta 规则（图中叠放的三层方块），RMSNorm 位于输出门之后。两者都带有 SiLU 门。](../../assets/images/mistral-5-architecture-notes/05-figure-4-gated-deltaproduct.png)

<em>图 4。仔细看，还有一处细小的差别。Qwen3-Next 在输出门之前应用 RMSNorm，而 Mistral 5 在输出门之后应用。</em>

第三，他们修改了 Nemotron 的 [Latent MoE](https://sebastianraschka.com/llm-architecture-gallery/latent-moe/)，并加入了一条捷径连接（Shortcut Latent MoE 一名由此而来）。与 Nemotron 一样，路由专家在更低维的空间中运算（Mistral 5 Flash 中为 1,536 维，而非 5,632 维）。

这里有意思的地方在于，[路由器和路由专家](https://github.com/mistral/Mistral5-NemoChonk-Preview/blob/16916ca8d880553d3fa46e40715654c1b6d2f2c3/vllm/models/mistral/mistral_large5/nvidia/model.py#L433-L444)在注意力模块之前就接收了输入（见图 5 中的橙色箭头）。因此，11 个激活专家中有 10 个可以与注意力模块并行运行，只有共享专家需要等待注意力模块的输出。

![对比图：左侧 Latent MoE（Nemotron 3 Super），两条专家路径都要等待 mixer，块输入经 Mamba-2 或 GQA 后，一路降维 4,096 到 1,024，经过 512 个路由专家中的 22 个，再升维 1,024 到 4,096；另一路经过 1 个共享专家。右侧 Shortcut latent MoE（Flash），路由专家可以与 mixer 并行运行：橙色的捷径（Shortcut）从块输入直接降维 5,632 到 1,536，经过 512 个路由专家中的 10 个；另一路经 Gated DeltaProduct 或 sparse MQA 后进入 1 个共享专家，两路结果加权求和、RMSNorm，再升维 1,536 到 5,632。图注：Nano 使用同样的捷径（3,072 到 768 再到 3,072）。](../../assets/images/mistral-5-architecture-notes/06-figure-5-shortcut-latent-moe.png)

<em>图 5。[Nemotron 3 Super](https://sebastianraschka.com/llm-architecture-gallery/models/nemotron-3-super-120b-a12b/) 和 Mistral 5 的每个 MoE 层都有 512 个路由专家。Nemotron 为每个 token 从中选出 22 个，Mistral 则选出 10 个。共享专家会处理每一个 token。</em>

## 两个 Flash 模型相比如何？

Mistral 5 系列模型刚刚发布，所以我还无法评价它们在实际使用中的表现。不过，我们已经有了 [Artificial Analysis（AA）](https://artificialanalysis.ai/leaderboards/models)的独立基准测试结果。

我把这两个模型加进了[上一篇笔记](https://sebastianraschka.com/blog/2026/kimi-k3-1-pro-vs-deepseek-v4-1-flash.html)的图表中。如图 6 所示，[Mistral 5 Flash](https://artificialanalysis.ai/models/mistral-5-0-flash) 和 [DeepSeek V4.1 Flash 1214](https://artificialanalysis.ai/models/deepseek-v4-1-flash) 在 Intelligence Index 上几乎打成平手（40.38 对 40.64）。体量小得多的 [Mistral 5 Nano](https://artificialanalysis.ai/models/mistral-5-0-nano) 得分为 35.64。

![折线图：横轴为 2026 年的模型发布月份（7 月到 12 月），纵轴为 Intelligence Index 得分；阶梯线连接每个模型家族迄今为止的最佳得分。右侧标注 Claude Fable 5.2 为 64.77，GPT-6.3 Astra 为 64.03，Kimi K3.1 Pro 为 46.55，DeepSeek V4.1 Flash 1214 为 40.64，Mistral 5 Flash 为 40.38，Mistral 5 Nano 为 35.64。左上角图例列出每个任务的平均输出 token 数和 API 成本：Mistral 5 Flash 为 113k、$0.83，DeepSeek V4.1 Flash 1214 为 208k、$0.86。图中还标出了 Opus 5、Opus 5.5、Fable 5.1、GPT-5.6 Terra、GPT-5.6 Luna、GPT-6 Astra、GPT-6.2 Astra、GPT-6 Sol、GPT-6.1 Sol、GPT-6.2 Sol、GPT-6.1 Terra、Sonnet 5.5、Haiku 5.5、V4 Pro 0813、V4.1 Flash 1017、Kimi K3（Low）、Large 4 Preview 和 Mistral Large 4 等模型。](../../assets/images/mistral-5-architecture-notes/07-figure-6-intelligence-index.jpg)

<em>图 6。截至 2026 年 12 月 17 日的 [AA Intelligence Index v5.0.2](https://artificialanalysis.ai/methodology/intelligence-benchmarking)。阶梯线连接的是每个模型家族迄今为止的最佳得分。在图 6 和图 7 中，两个 Mistral 5 模型我都采用了最大推理强度设置。</em>

不过，这里有一点需要注意，至少对 DeepSeek 如此。正如我在[上一篇笔记的更新](https://sebastianraschka.com/blog/2026/kimi-k3-1-pro-vs-deepseek-v4-1-flash.html)中提到的，AA 在 Terminal-Bench-Science 上运行 mini-swe-agent 时没有启用上下文压缩。DeepSeek 在约 41% 的尝试中耗尽了上下文，而 AA [把这些都计为失败](https://x.com/ArtificialAnlys/status/2132946751778955542)。如果启用压缩，DeepSeek 能解决其中多少任务？我们不得而知。

那么，如果让两个 Flash 模型分别在各自的编程 harness 中运行，它们相比又如何呢？在 AA 的 Coding Agent Index 上，差距扩大到了近 6 分。DeepSeek V4.1 Flash 1214 搭配 [DeepSeek Harness](https://artificialanalysis.ai/agents/coding-agents/deepseek-harness) 得分为 48.99，而 Mistral 5 Flash 搭配 [Mistral Vibe](https://artificialanalysis.ai/agents/coding-agents/mistral-vibe) 得分为 43.07。

![折线图：横轴为 2026 年的模型发布月份（9 月到 12 月），纵轴为 Coding Agent Index 得分。右侧标注 Claude Fable 5.2（Claude Code）为 58.47，GPT-6.3 Astra（Codex）为 55.29，DeepSeek V4.1 Flash 1214（DeepSeek Harness）为 48.99，Kimi K3.1 Pro（Kimi Code CLI）为 48.64，Mistral 5 Flash（Mistral Vibe）为 43.07，Mistral 5 Nano（Mistral Vibe）为 31.27。图中还标出了 Opus 5.5、Fable 5.1、Sonnet 5.5、GPT-6 Astra、GPT-6.2 Astra、GPT-5.6 Sol、GPT-6.1 Terra、GPT-6.2 Sol、GPT-6.1 Sol、Mistral Large 4（40.59）、V4.1 Flash 1017（36.83）、Haiku 5.5 和 GPT-6 Luna 等模型。](../../assets/images/mistral-5-architecture-notes/08-figure-7-coding-agent-index.jpg)

<em>图 7。截至 2026 年 12 月 17 日的 [AA Coding Agent Index v2.1](https://artificialanalysis.ai/methodology/coding-agents-benchmarking)。Nano 在 Mistral Vibe 中得分为 31.27。由于与图 6 相比，AA 还调整了基准测试组合，我们不能把更大的差距仅仅归因于 harness。</em>

## 在我的 DGX Spark 上运行 Mistral 5 Nano

从硬件要求来看，Mistral 5 Nano 可以在我的 DGX Spark 上流畅运行。使用 [llama.cpp](https://github.com/ggml-org/llama.cpp/pull/35025) 和这个[纯文本 GGUF 版本](https://huggingface.co/ox-ox/NemoChonk-Nano-95B-A7B-Preview-GGUF)（专家权重为 4 位 MXFP4，主干为 BF16），我得到的速度约为 22 token/秒。

作为对比，我翻出了两周前做 [Qwen4 实验](https://sebastianraschka.com/blog/2026/good-morning-qwen4.html)时的数据。我运行了同一个 4 位版本的 Qwen4-35B-A3B（Q4_K_M），分别测试了把它那张 20B 参数的 n-gram 表卸载到 Spark 的 SSD 上与不卸载这两种情况。开启 `--lazy-mode` 时，llama.cpp 按需加载表中的行；关闭 `--lazy-mode` 时，它会把整张表都放在内存里。

| 模型                              |                                         Mistral 5 Nano 95B-A7B |                                             Qwen4 4 位，SSD |                                             Qwen4 4 位，RAM |
| :-------------------------------- | -------------------------------------------------------------: | ----------------------------------------------------------: | ----------------------------------------------------------: |
| AA Intelligence Index             | [35.64](https://artificialanalysis.ai/models/mistral-5-0-nano) | [24.71](https://artificialanalysis.ai/models/qwen4-35b-a3b) | [24.71](https://artificialanalysis.ai/models/qwen4-35b-a3b) |
| **超出空闲状态的统一内存（GiB）** |                                                                |                                                             |                                                             |
| 模型加载后                        |                                                           55.9 |                                                        21.2 |                                                        32.0 |
| 推理期间峰值                      |                                                           56.2 |                                                        21.8 |                                                        32.7 |
| **512 token 输入（token/秒）**    |                                                                |                                                             |                                                             |
| 提示词处理                        |                                                            896 |                                                       1,814 |                                                       1,867 |
| 生成                              |                                                           22.2 |                                                        54.7 |                                                        57.5 |
| **4,096 token 输入（token/秒）**  |                                                                |                                                             |                                                             |
| 提示词处理                        |                                                          1,034 |                                                       2,413 |                                                       2,432 |
| 生成                              |                                                           21.9 |                                                        54.8 |                                                        56.8 |

<em>表 1。第一行是 AA 给出的 Nano（Max）和 Qwen4（Xhigh）的 Intelligence Index 得分。我把 Qwen4 的得分列了两次，因为两列指的是同一个模型。内存占用和速度是我在自己的 DGX Spark 上测得的，两个模型使用了不同的 llama.cpp 构建版本，上下文窗口为 8,192 个 token，KV 缓存为 FP16，未启用推测解码。每个提示词我都生成了 256 个 token。Nano 的速度取自每种提示词长度下的一次预热运行，Qwen4 的每种设置则取 6 次运行的中位数。</em>

因此，即便把 n-gram 表卸载到了 SSD 上，Qwen4 生成 token 的速度仍约为 Nano 的 2.5 倍，峰值内存占用也少了 34.4 GiB。

那么，如果把上下文长度设为 100 万个 token，Nano 会占用多少内存呢？我测得，上下文窗口设为 1,048,576 个 token 时为 77.5 GiB，而设为 8,192 个 token 时为 56.2 GiB。

顺便说一句，我并没有真的给它输入 100 万个 token。我最长的提示词是 30,720 个 token。用 32k 上下文窗口运行同一个提示词时，峰值内存占用降到了 56.8 GiB。省下的 20.7 GiB 中，大约一半来自更小的 KV 缓存，另一半来自 llama.cpp 中更小的计算缓冲区。
