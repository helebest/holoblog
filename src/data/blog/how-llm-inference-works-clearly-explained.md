---
title: 一文讲清 LLM 推理是怎么工作的
pubDatetime: 2026-06-28T19:58:00+08:00
author: Avi Chawla（@_avichawla）
sourceType: translation
translationOf: https://x.com/_avichawla/status/2071201619530956863
tags:
  - 工程实践
  - 译文
description: 翻译转载 Avi Chawla（@_avichawla）原文：一次 generate() 调用在同一块 GPU 上分成 prefill 与 decode 两个阶段，前者计算受限、后者内存受限；文章从分词、嵌入、Transformer 层讲到 KV 缓存、量化与服务基础设施，并说明 TTFT 与 ITL 各自对应哪个瓶颈。
ogImage: ../../assets/images/how-llm-inference-works-clearly-explained/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[How LLM Inference Works, Clearly Explained.](https://x.com/_avichawla/status/2071201619530956863)，作者 Avi Chawla（[@_avichawla](https://x.com/_avichawla)），发布于 2026 年 6 月 28 日 19:58（北京时间）。

---

![封面图：浅色纸纹背景，左侧大字「LLM inference is two jobs, not one.」（LLM 推理是两件事，不是一件）。右侧 GPU 框分成 Prefill 与 Decode 两栏：Prefill 标 compute-bound（计算受限），写着 all tokens at once，示意大矩阵乘大矩阵，并写入 KV cache，下方是 TTFT；Decode 标 memory-bound（内存受限），写着 one token at a time，示意小矩阵乘大矩阵，从 KV cache 读取，下方是 ITL。](../../assets/images/how-llm-inference-works-clearly-explained/01-cover.jpg)

<!-- prettier-ignore-start -->

对 LLM 的每一次 generate() 调用，都会在同一块 GPU 上跑两个不同的计算阶段：

- prefill（处理提示词）是计算受限的
- 而 decode（一次生成一个 token）是内存受限的。

大多数推理优化针对的是其中一个阶段，而判断哪个阶段是瓶颈，是让一次部署变快的第一步。

在这篇文章里，我会走完整个流水线，从分词后的输入到流式输出，并看看每个阶段的时间花在哪里。

---

## 分词与嵌入

像字节对编码（Byte Pair Encoding，BPE）这样的分词器，会把原始文本转换成整数 ID，这些 ID 来自一个约有 50,000 个 token 的词表。

```python
prompt = "How does inference work?"
ids = tokenizer.encode(prompt)
# ids -> [2437, 1374, 32278, 670, 30]
```

每个 ID 对应嵌入表中的一行。嵌入表是一个形状为 [vocab_size, hidden_dim] 的学习矩阵。对于隐藏维度为 4,096 的模型，每个 token 会变成一个 4,096 维的向量。

```python
# embedding_table has shape [vocab_size, hidden_dim]
vectors = embedding_table[ids]   # shape: [num_tokens, 4096]
```

![示意图：左侧 Token ID 32278 经 lookup 进入 Embedding Table [50000, 4096] 的对应一行，旁注 learned during training, frozen at inference（训练时学习，推理时冻结），得到 hidden vector，shape [4096]。右侧 semantic space（语义空间）中 king 与 queen、python 与 javascript、snake 彼此靠近，旁注 Similar tokens land near each other（相似的 token 落在彼此附近）。底部虚线框 + RoPE position，旁注 order baked into geometry, no extra params（顺序被编码进几何结构，没有额外参数）。](../../assets/images/how-llm-inference-works-clearly-explained/02-embedding-table.png)

位置信息在这一阶段注入。

大多数现代架构使用旋转位置嵌入（Rotary Position Embeddings，RoPE），它通过旋转嵌入向量来编码位置，而不是额外加上一个位置向量。

---

## Transformer 层

嵌入后的序列会经过一叠 transformer 层（通常是 32 到 80 层以上，取决于模型大小）。

每一层依次执行两个操作：

**1) 自注意力**通过学习到的权重矩阵，为每个 token 计算三个投影（查询 Q、键 K、值 V）。

![示意图：Attention Head。输入嵌入 X，左侧是 token「I」「love」「tennis」。X 分别乘以 W_Q、W_K、W_V，得到 Q = X*W_Q、K = X*W_K、V = X*W_V。Q 与 K 汇合得到 Attention scores，公式 S = softmax(Q*K_T/d_k)。注意力分数再与 V 汇合，得到 Attention output (S*V)，即 Context aware Embeddings，右侧仍对应「I」「love」「tennis」。图例：W_Q 为 Query weights，W_K 为 Key weights，W_V 为 Value weights，d_k 为 attention head size。](../../assets/images/how-llm-inference-works-clearly-explained/03-attention-head.jpg)

每个 token 的查询会与其他所有 token 的键打分，这些分数（经过缩放和 softmax 之后）决定每个 token 的值会被混入多少。

```python
# scores: how much each token attends to every other token
Q, K, V  = x @ Wq, x @ Wk, x @ Wv

scores = (Q @ K.T) / sqrt (d_k)

weights = softmax(scaled) # one row per token, sums to 1

attn_output  = weights @ V
```

2\) <strong>前馈网络（FFN）</strong>通过一个两层 MLP，独立处理每个 token 的向量。注意力在位置之间传递信息。FFN 则对它做变换。

在最后一层之后，模型把最后一个 token 的隐藏状态投影回词表大小（[hidden_dim, vocab_size]），应用 softmax，并从得到的分布中采样，生成第一个输出 token。

---

## Prefill：计算受限的阶段

处理输入提示词是第一个阶段。所有 token 并行处理：每个 token 的 Q、K、V 同时计算，注意力则作为一次大型矩阵乘矩阵运算来运行。

这是计算受限的工作。GPU 的算术吞吐量是瓶颈，而利用率很高。衡量这一阶段的指标是首 token 时间（Time to First Token，TTFT），也就是第一个输出 token 出现之前的延迟。

在 prefill 期间，模型还会填充 KV 缓存：每一层的 K 和 V 张量会存入 GPU 内存，供之后复用。

```python
# Prefill: process the whole prompt in one shot
hidden = embed(prompt_tokens) + positions
for layer in model.layers:
    Q, K, V = project(hidden)             # for ALL tokens at once
    hidden  = attention(Q, K, V) + hidden
    hidden  = feedforward(hidden) + hidden
    cache_kv(layer, K, V)                 # save for later
first_token = sample(project_to_vocab(hidden[-1]))
```

---

## Decode：内存受限的阶段

一旦生成了第一个 token，模型就切换到一次生成一个 token。对每个新 token，它只计算这一个 token 的 Q、K 和 V。之前所有 token 的 K 和 V 已经在缓存里。

```python
# Decode: one token per iteration
token = first_token
steps = 0
while token != STOP and steps < MAX_STEPS:
    x = embed(token) + position(steps)
    for layer in model.layers:
        q, k, v = project(x)
        K_all, V_all = caches[layer].append(k, v) # cached history + new
        x = layer.forward(q, K_all, V_all, x)  # attention + FFN, residuals
    token = sample(project_to_vocab(x))
    steps += 1
    yield token
```

每一步的算术量很小（用一个查询向量去对缓存的键矩阵，而不是完整的矩阵乘矩阵）。但 GPU 仍然要为这一小段计算，从内存中加载每一个权重矩阵和整个缓存的 K/V。瓶颈从计算翻转到内存带宽。

![示意图：左侧 newest token just arrived（最新 token 刚到达）x_{t+1}，旁注 everything before is already generated（之前的一切都已生成）。它经 embed + project 分成三路：q_{t+1} = x_{t+1} W_Q，one row, (1, d_k)，used once, discarded，never read again；k_{t+1} = x_{t+1} W_K，append to cache，keep forever；v_{t+1} = x_{t+1} W_V，append to cache，keep forever。右侧 KV Cache (grows by one row per step)，K 列为 k_1 到 k_{t+1}，V 列为 v_1 到 v_{t+1}，only the new row is computed this step。下方左：Q: transient，computed fresh each step，used once，no future step reads it；K, V: persistent，computed once per token，read by every future query，cache turns O(t²) per step into O(t)。下方右：q_{t+1} 进入 q_{t+1}K^T/√d_k，再 softmax，再 ×V，得到 o_{t+1}，Feeds the next token logits；K 与 V 都 reused every step。底部：Cache what gets reused. Queries are used once and thrown away; keys and values are both read by every future step.](../../assets/images/how-llm-inference-works-clearly-explained/04-decode-kv-cache.png)

衡量这一阶段的指标是 token 间延迟（Inter-Token Latency，ITL）：连续两个输出 token 之间的时间。低 ITL 才会让模型感觉响应快。

---

## KV 缓存

如果不做缓存，生成一段 1,000 个 token 的回复，就需要在每一步对整个不断增长的序列重新计算注意力，复杂度是二次的。

KV 缓存把每一层的 K 和 V 张量只存一次，并增量追加新的条目。

下面的视频展示了有 KV 缓存与没有 KV 缓存时的 LLM 推理速度：

<video src="/videos/how-llm-inference-works-clearly-explained/05-kv-caching-comparison.mp4" poster="/videos/how-llm-inference-works-clearly-explained/05-kv-caching-comparison-poster.jpg" autoplay loop muted playsinline controls aria-label="视频：左右两栏对比 With KV caching 与 Without KV caching。两边运行同一段生成代码，提示词是「On a bright monday morning」。结束时左侧显示 With KV caching: 9.385 seconds，右侧显示 Without KV caching: 39.646 seconds。" style="width: 100%; height: auto"></video>

对于较长的生成，加速大约是 5 倍或更多。

代价是缓存随序列长度线性增长，并且每一层都有一份。对于一个 13B 参数的模型，缓存每个 token 大约占用 1 MB。4K token 的上下文，仅缓存就会吃掉 4 GB 显存。

这就是长上下文变贵的原因。缓存会直接和批大小争夺 GPU 内存，也就是说，每个请求的缓存越大，每块 GPU 能并发的请求就越少。

常见的缓解办法包括：把缓存量化到 INT8 或 INT4；滑动窗口注意力（丢掉固定窗口之外的 token）；分组查询注意力（GQA，在多个注意力头之间共享 K/V，以减少缓存张量的数量）；以及 PagedAttention（vLLM 背后的内存管理技巧，像操作系统给虚拟内存分页那样给缓存分页，从而消除碎片）。

关于 KV 缓存管理，我下面还讲过另一个有意思的想法：

> **Avi Chawla（[@_avichawla](https://x.com/_avichawla)）· 2026 年 6 月 27 日 19:14**
>
> 一道刁钻的 LLM 面试题：
>
> 你在 vLLM 上部署一个 reasoning 模型，长轨迹上它总是把 GPU 内存耗尽。
>
> 于是你加上 KV 缓存压缩，驱逐了 90% 的缓存 token。
>
> 显存占用还是原样，GPU 仍然内存耗尽。
>
> 为什么？
>
> （答案在下面）
>
> 驱逐 90% 的 KV 缓存，可能几乎释放不了它原先占用的内存。
>
> 这听起来违反直觉，但它直接来自今天生产服务器存储缓存的方式。
>
> KV 缓存随着模型生成的每一个 token 增长。每个 token 会在每一层追加它的键向量和值向量，而在生成继续期间，什么都不会被释放。
>
> 这是 reasoning 模型的主要内存成本。
>
> 如果一段 32K token 的 CoT 缓存了约 32K 个 token 的 KV 向量，那么一个使用 4-bit 权重的 Qwen3-32B，在 24GB GPU 上大约到 24K token 就会内存耗尽。
>
> 一个显而易见的办法是保留重要的 token、丢掉其余的，因为注意力足够稀疏，允许这样做。
>
> 但这还没有解决内存问题。
>
> 原因是分页注意力（paged attention），它是 vLLM 和大多数生产服务器背后的内存管理器。
>
> 在底层，它把 GPU 内存切成固定大小的物理块，每一块大约存放 16 个 token 的 KV。
>
> 只有当块里的每一个槽位都空了，这个块才会回到分配器。
>
> 由于驱逐逻辑是按重要性挑选 token 的，而这些 token 分散在各个块里……
>
> ……所以尽管做了驱逐，几乎每个块里仍至少留着一些幸存的 token。
>
> 例如，如果逻辑在 1,000 个块里驱逐了 16k 个 token 中的 14k 个，那么最可能的情况是每个块里仍会有一个 token。
>
> 这意味着分配器几乎什么都释放不了。
>
> 把新 token 放进那些腾出来的槽位并不理想，因为这会打乱缓存的布局。
>
> 假设第 16,001 个 token 到来，被放进了原先第 40 个 token 占用的槽位。缓存现在读到的顺序是位置 38，然后是 16,001，然后是 41，于是缓存不再按 token 顺序排列。
>
> 注意力仍然可以从中算出正确答案，但前提是每个槽位现在都要另外带一条记录，记下它实际对应哪个位置。
>
> 这又引入了一笔簿记成本，而按顺序的布局本来就避免了这笔成本。
>
> 所以缓存从逻辑上看小了 90%，物理大小却仍然一样。许多压缩结果漏掉了这一点，因为它们是在预先分配的连续张量上测量的，而不是在分页服务器上。
>
> 还有另一个问题。
>
> 驱逐方法通过查看注意力分数本身来决定保留哪些 token（这也在预料之中）。
>
> 但生产中使用的快速注意力内核，比如 FlashAttention，从不保存这些分数。
>
> 它们把注意力分成小块来计算，并在计算过程中丢掉完整的分数网格，这也是它们快的原因。
>
> 所以驱逐方法需要的那个确切信号，并不在内存里。变通办法是退回到 eager attention 并构建完整矩阵，这就放弃了 FlashAttention 本来要提供的速度。
>
> NVIDIA 发布了一个叫 TriAttention 的方法，用来同时解决这两个问题。
>
> 它从不需要注意力分数。相反，它根据模型的键向量和查询向量在应用 RoPE 之前的几何结构来给 token 打分，这些向量在那里处于稳定的簇中。
>
> 对于内存问题，它每解码 128 个 token 就做一次压实（compaction）。
>
> 幸存的 token 向前滑动，填上驱逐造成的空洞，于是整块被腾空并回到分配器，同时缓存仍保持 token 顺序。
>
> 在长 reasoning 轨迹上，这个方法达到与完整注意力相当的准确率，同时解码快 2.5 倍，KV 内存少用 10.7 倍。
>
> KV 缓存压缩是一个很大的基础设施问题。决定它是否奏效的数字，是被释放的块数，而不是被驱逐的 token 数。
>
> NVIDIA 的文章可以在这里找到：[research.nvidia.com/labs/eai/blogs/kv-cache-compression-and-its-infra-problems/](https://research.nvidia.com/labs/eai/blogs/kv-cache-compression-and-its-infra-problems/)
>
> 我写过一篇从第一性原理拆解 KV 缓存如何工作的文章。它讲了模型为什么要存储键和值，缓存为什么随着每个 token 增长，以及有无 KV 缓存时 LLM 生成速度的对比。
>
> 在下面阅读。
>
> > **Avi Chawla（[@_avichawla](https://x.com/_avichawla)）**
> >
> > [KV Caching in LLMs, Clearly Explained](https://x.com/_avichawla/status/2034902650534187503)
>
> [查看原帖](https://x.com/_avichawla/status/2070828078247604480)（原帖附视频）

---

## 围绕缓存重新设计注意力

量化和分页把 KV 缓存当成一项需要管理的固定成本。DeepSeek 的 V4 系列（2025 年 4 月发布）走的是另一条路：重新设计注意力，让缓存从一开始在结构上就更小。

![截图：DeepSeek 论文首页。标题「DeepSeek-V4: Towards Highly Efficient Million-Token Context Intelligence」，作者 DeepSeek-AI。摘要介绍 DeepSeek-V4-Pro（1.6T 参数，49B 激活）和 DeepSeek-V4-Flash（284B 参数，13B 激活），都支持一百万 token 上下文，并采用结合 Compressed Sparse Attention (CSA) 与 Heavily Compressed Attention (HCA) 的混合注意力。底部左侧是基准柱状图，对比 DeepSeek-V4-Pro-Max、Claude-Opus-4.6-Max、GPT-5.4-xHigh 和 Gemini-3.1-Pro-High；右侧两张折线图分别是 Single-Token FLOPs (T) 与 Accumulated KV Cache (GB)，标注 3.7× lower、9.8× lower、9.5× smaller、13.7× smaller。](../../assets/images/how-llm-inference-works-clearly-explained/06-deepseek-v4.jpg)

V4 混合使用两种压缩注意力机制。

压缩稀疏注意力（Compressed Sparse Attention，CSA）用 softmax 门控池化把 KV 条目压缩 4 倍，再对压缩后的 token 做稀疏注意力。

重度压缩注意力（Heavily Compressed Attention，HCA）更激进。它把 128 个 token 的 KV 条目合并成一个压缩条目，再对这些表示做稠密注意力。

在 100 万 token 的上下文下，与 DeepSeek-V3.2 相比，V4-Pro 只需要单 token 推理 FLOPs 的 27%，以及 KV 缓存的 10%。

用绝对数字来说，在 100 万上下文、bf16 下，每条序列的 KV 缓存是 9.62 GiB，而 V3.2 风格架构估计是 83.9 GiB。再叠加 fp4/fp8 量化，缓存还会再缩小 2 倍。

KV 缓存已经成了这个领域围绕着去优化模型架构的那个约束。

---

## 量化

训练为了梯度稳定使用 FP32 或 BF16。推理不需要那么高的精度。降低位宽带来的内存节省是线性的：

- 7B 参数，FP32：28 GB
- 7B 参数，FP16/BF16：14 GB
- 7B 参数，INT8：7 GB
- 7B 参数，INT4：3.5 GB

![示意图：左侧「7B Parameter Model」，四行分别是 FP32: 28 GB、FP16: 14 GB、INT8: 7 GB、INT4: 3.5 GB，下方旁注 Same model, fewer bits per weight（同一个模型，每个权重的位数更少）。中间上方 INT4 fits on a laptop GPU (4-6 GB VRAM)，旁注 Highest-leverage optimization for most deployments；下方 FP16 → INT8 cuts latency ~2x。右侧 GPTQ（per-channel scaling）和 AWQ（activation-aware scaling）指向 Within 1-2% of full precision。底部：Quantization trades bits for speed: halving bit width halves memory and roughly doubles throughput.](../../assets/images/how-llm-inference-works-clearly-explained/07-quantization.jpg)

INT4 正是 7B 模型能在只有 4-6 GB 显存的笔记本 GPU 上运行的原因。GPTQ 和 AWQ 这类方法使用按通道的缩放因子，尽量减少有损压缩带来的质量下降。

做得好的话，INT4 在标准基准上与全精度模型的差距在 1-2 个百分点以内。

从 FP16 到 INT8，常常能把推理延迟砍半，而质量损失可以忽略，这使得量化成为大多数部署中单项杠杆最高的优化。

---

## 服务基础设施

现代推理服务器会在 prefill-decode 循环外包上几种优化：

![示意图，分三层。上层「1. Continuous Batching」：User A「Write a poem.」、User B「Summarize this text.」、User C「Code a Fibonacci function.」进入同一个 GPU，各自的 token 行写着 Tokens from multiple users share the same GPU step，右侧分别流出 Streaming tokens for User A/B/C。中层：Draft Model (small) 自回归提出 t1 到 t5，箭头指向 Main Model (large)，Verifies all at once in a single forward pass，其中 t5 被打叉；旁注 Multiple tokens per step when draft is accurate。下层：Continuous KV cache（Fragmented, wastes memory）经 PagedAttention 变成 Paged KV cache，块为 P1 到 P10 等，旁注 Fixed-size blocks, no fragmentation, more concurrent requests，角标 vLLM。底部：A single GPU serves dozens of concurrent users by batching tokens, drafting speculatively, and paging the KV cache.](../../assets/images/how-llm-inference-works-clearly-explained/08-serving-infrastructure.jpg)

- 连续批处理（Continuous batching）在同一个 GPU 步骤上交错处理来自多个请求的 token，即使在内存受限的 decode 阶段，也能保持较高的利用率。
- 推测解码（Speculative decoding）用一个小的草稿模型提出多个 token，然后大模型在一次前向传播中验证它们。当草稿模型的接受率很高时，这实际上把多次顺序的 decode 步骤，变成了一次并行验证。

![示意图：标题 Standard Decoding vs. Speculative Decoding。左侧 Standard Decoding：1 token per forward pass · memory-bandwidth bound。用户输入 Input Prompt (Explain transformers...)，大模型逐个生成 1st token: "A"、2nd token: "transformer"，最终输出「A transformer is a model」，底部写 N tokens take N forward passes through a large model。右侧 Speculative Decoding：K+1 tokens per target forward pass · compute-efficient。小模型自回归生成 5 个草稿 token「A transformer is a model」，大模型 Single forward pass 得到 Verification Result，「A」「transformer」「is」打勾，「a」打叉，修正为「model」。最终输出前半 Generated by small model，后半 Generated by large model。底部写 N tokens take ~ N forward passes through the Small model, and 1 forward pass through the large model。](../../assets/images/how-llm-inference-works-clearly-explained/09-speculative-decoding.jpg)

我在这里详细讲过推测解码：

> **Avi Chawla（[@_avichawla](https://x.com/_avichawla)）· 2026 年 5 月 14 日 17:45**
>
> [How to get 2-3x faster LLM inference with speculative decoding (used by Google in production)](https://x.com/_avichawla/status/2054860740541207032)
>
> Google、Anthropic 和 Meta 用来把 LLM 推理加快 2-3 倍的技术。内容涵盖内部机制、代码、权衡，以及正在取代双模型方案的做法。
>
> [查看原帖](https://x.com/_avichawla/status/2054860740541207032)

- PagedAttention（vLLM）用固定大小的块管理 KV 缓存内存，消除碎片，并让每块 GPU 能并发更多请求。

框架如 vLLM、TensorRT-LLM 和 Text Generation Inference（TGI）把这些技术结合起来。一块 GPU 可以服务几十个并发用户，因为 decode 让大部分算术能力闲着，而连续批处理用其他请求填上这些闲置能力。

---

## 完整的推理路径

![示意图：从左到右的流水线。Tokenize（text → integer IDs）① Embed (+ RoPE)（IDs → vectors, position folded in）② Prefill（compute-bound phase，GPU compute，compute-bound, fills KV cache, TTFT）③ Decode loop（memory-bound phase，per token 循环箭头，GPU memory bandwidth，memory-bound, reads KV cache, ITL）④ Detokenize（IDs → characters）⑤ Stream（tokens to user, one at a time）。下方连出 KV cache。便签：Long prompts hurt TTFT. Long outputs hurt ITL. Quantize weights and KV cache for the biggest wins. 人物气泡：slow to start or slow to stream?](../../assets/images/how-llm-inference-works-clearly-explained/10-full-inference-path.png)

1. <strong>Tokenize：</strong>文本经 BPE 变成整数 ID。
2. <strong>Embed：</strong>ID 变成向量。RoPE 编码位置。
3. <strong>Prefill：</strong>所有输入 token 并行通过每一层。计算受限。填充 KV 缓存。输出第一个 token。
4. <strong>Decode loop：</strong>每步一个 token：为新 token 投影 Q，在缓存的 K/V 上做注意力，运行 FFN，采样。把新的 K/V 追加到缓存。内存受限。
5. <strong>Detokenize：</strong>token ID 映射回文本并流式输出。

---

## 一些实际影响

- 长提示词在 TTFT 上很贵（prefill）
- 长输出在 ITL 上很贵（decode）
- 而且它们给不同的硬件资源施加压力。
- 上下文长度不是免费的，因为它会让 KV 缓存膨胀，并直接降低批处理容量。
- 即使在满载的服务器上，decode 期间的 GPU 利用率也可能掉到 30%，因为瓶颈是内存带宽，不是算术。
- 解决办法不是更多算力，而是更快的内存、更小的缓存，或更好的批处理。

当有人告诉你他们的模型很慢时，第一个诊断是：它是启动慢（prefill 受限，优化 TTFT），还是流式输出慢（decode 受限，优化 ITL）。

👉 轮到你了：你在部署中遇到的是 TTFT 瓶颈还是 ITL 瓶颈，什么办法对你有效？

---

就到这里！

如果你喜欢这篇教程：

找到我 → [@_avichawla](https://x.com/_avichawla)

每天，我都会分享关于 DS、ML、LLM 和 RAG 的教程与见解。

<!-- prettier-ignore-end -->
