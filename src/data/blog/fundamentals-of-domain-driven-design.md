---
title: 领域驱动设计基础
pubDatetime: 2026-12-09T18:55:00+08:00
author: David Boyne（@boyney123）
sourceType: translation
translationOf: https://x.com/boyney123/status/2130617214831075444
tags:
  - 工程实践
  - 译文
description: 翻译转载 David Boyne（@boyney123）原文：领域驱动设计（DDD）值得学，因为它能帮我们让软件和 Agent 贴合业务。文章梳理了战略设计中的子域、通用语言、限界上下文与上下文映射，战术设计中的实体、值对象与聚合，以及领域事件，并附上进一步阅读的资源清单。
ogImage: ../../assets/images/fundamentals-of-domain-driven-design/01-cover.jpg
hideEditPost: true
---

> 本文翻译转载。
>
> 原文：[Fundamentals of domain-driven design](https://x.com/boyney123/status/2130617214831075444)，作者 David Boyne（[@boyney123](https://x.com/boyney123)），发布于 2026 年 12 月 9 日 18:55（北京时间）。

---

![封面图：手绘风格的示意图。上方左侧是「Commerce domain」（电商领域），内含目录（Catalogue，核心）、物流（Shipping，支撑）和支付（Payments，通用）三个子域，之间有上下文映射（Context mapping），两侧分别是领域专家和工程师；右侧是订单上下文（Orders context）中的订单聚合，订单（Order，根）下含订单行（OrderLine，实体）和金额（Money，值对象），并发布领域事件 OrderPlaced。左侧标注「Strategic DDD」（战略设计：把领域拆分成子域和限界上下文，约定通用语言，并映射上下文之间的关系），右侧标注「Tactical DDD」（战术设计：在代码中为每个上下文建模的构建块，包括实体、值对象、聚合和领域事件）。底部大字标题为「Fundamentals of domain-driven design」（领域驱动设计基础），副标题为「Putting the business domain at the core, distilled into two main areas」（把业务领域放在核心，提炼为两大部分）。](../../assets/images/fundamentals-of-domain-driven-design/01-cover.jpg)

<!-- prettier-ignore-start -->

我花了很多年深入研究事件驱动架构（[event-driven architecture](https://x.com/boyney123/status/2128760301478682629)），在这个过程中发现，[领域驱动设计](https://eda-visuals.boyney.io/visuals/eda-and-ddd)（domain-driven design）与它非常契合。和我交流过的许多架构师，凡是注重与组织保持一致的，都会采用领域驱动设计中的各种实践。

如今我们写代码的时间虽然少了（多亏了 AI），学习 DDD 的实践仍然很有价值，因为我们可以借此引导 Agent 做出与业务相符的方案。

下面是我整理的几个值得掌握的核心基础，也附上了一些资源，方便你想深入时继续查阅。

## 领域驱动设计基础

在构建软件（或者让 AI 构建软件）时，我们怎样才能确保代码和模型符合业务实际的运作方式？

领域驱动设计（Domain-driven design，DDD）是一套工具，用来帮助你构建以业务领域为核心的软件。它通常分为[战略设计](https://www.domainlanguage.com/ddd/reference/)（strategic DDD，着眼大局，关注你的领域与边界）和战术设计（tactical DDD，关注你在代码中使用的构建块）。

### 领域与子域（战略设计）

- 把领域（domain）看作你的业务所处的问题空间，比如零售、保险或物流。
- 在一个领域内，并非每个部分都同等重要，通常会把它拆分成不同的子域（subdomain），各有各的名称。
- [核心子域](https://github.com/ddd-crew/core-domain-charts)（Core subdomains）：让你的业务与众不同的部分，企业往往会在这里投入最多的时间和精力（也就是你的差异化所在）。
- 支撑子域（Supporting subdomains）：为你的核心领域提供支持，但不会让你与竞争对手拉开差距。
- 通用子域（Generic subdomains）：通常是现成的方案，比如身份认证、发送邮件等。
- 一个常见的例子是电商应用。核心领域可能是你的产品，支撑子域可能是商品管理系统，而通用子域可能是支付（通常是直接采购，而不是自己开发）。
- 把领域划分成这几类，有助于你理清自己的领域，从而更深入地运用 DDD。

### 通用语言

- 每个领域往往都有自己的语言，通常由所有相关人员（比如开发、产品、领域专家等）共同使用。
- 领域的通用语言（ubiquitous language）能帮助你在该领域内部沟通。这套语言通常可以体现在架构、代码乃至产品本身之中。
- 一个常见的问题是，团队对同一个意思用了不同的词，这些误解最终会流入生产环境，并悄悄渗入代码。
- 为此，你们可以一起把这套语言定义清楚，并找个地方记录下来。如今最简单的做法，就是在[共享仓库](https://www.writethedocs.org/guide/docs-as-code/)里维护一份 Markdown 文件。
- 阅读「[通用语言（Ubiquitous Language）](https://eda-visuals.boyney.io/visuals/ubiquitous-language)」图解，可以更深入地了解。

### 限界上下文

- 限界上下文（bounded context）是一条边界，在这条边界之内，特定的模型和语言才适用。
- 同一个词在不同的上下文中可能有不同的含义。在目录上下文里，「商品」可能有名称、图片和评价，而在物流上下文里，「商品」可能只有重量和尺寸。
- 与其强行用一个模型去适配所有场景，不如让每个上下文拥有自己的模型。
- 阅读「[事件架构中的限界上下文（Bounded context with event architectures）](https://eda-visuals.boyney.io/visuals/bounded-context-with-event-architectures)」图解，可以更深入地了解。

### 上下文映射

- 一旦在应用中划定了边界，你就需要弄清楚边界之间该如何通信，以及随之而来的耦合问题。
- 你可以用限界上下文映射来降低耦合，掌控你的架构，以及系统各部分之间如何通信、使用什么语言。
- 上下文映射（context mapping）能帮你把上下文之间的关系，以及各个上下文背后的团队可视化。例如，某个上下文可能依赖另一个上下文，或者消息在上下文之间流转时需要翻译。
- [上下文映射有很多种](https://github.com/ddd-crew/context-mapping)，想要更深入地理解，可以阅读「[限界上下文之间的消息（Messages between bounded context）](https://eda-visuals.boyney.io/visuals/messages-between-bounded-context)」图解。

### 聚合、实体与值对象（战术设计）

在探索过战略设计之后，你就可以用战术设计来实现其中的一些模式，可以把它们看作构建块。

战略设计的价值非常大。如果你刚接触 DDD，我建议先从战略设计入手。很多人甚至会跳过或忽略战术设计这一块，但了解一下依然很有帮助。

- 实体（Entities）是拥有唯一标识的对象，即便属性发生变化，这个标识也保持不变，比如带有客户 ID 的客户。
- 把实体记录下来很有用，可以帮助团队理解系统中的各种对象。
- [值对象](https://martinfowler.com/bliki/ValueObject.html)（Value objects）没有标识，由自身的属性来定义，比如带有币种的金额。
- [聚合](https://martinfowler.com/bliki/DDD_Aggregate.html)（aggregate）是一组实体和值对象的集合，被当作一个整体来对待，其中一个实体充当根（即聚合根，aggregate root）。例如，一个订单聚合可能包含若干订单行，对这些订单行的修改都要通过订单本身来进行。

### 领域事件

- [领域事件](https://martinfowler.com/eaaDev/DomainEvent.html)（Domain events）记录领域中发生的有意义的事情，比如「OrderPlaced」（订单已提交）或「PaymentReceived」（已收到付款）。
- 它们采用过去时命名，并使用你们的通用语言，这样业务人员和开发者都能看得懂。
- 领域事件对整个组织都很有用，许多用 DDD 构建事件驱动架构的人都看到了其中的巨大价值。
- 阅读我的「[事件驱动架构与领域驱动设计结合（Event-driven architecture coupled with Domain-driven design）](https://eda-visuals.boyney.io/visuals/eda-and-ddd)」图解，可以更深入地了解。

### 更多资源

- [Eric Evans 的 DDD Reference](https://www.domainlanguage.com/ddd/reference/)：Eric Evans《领域驱动设计》一书中定义与模式的免费摘要，非常适合用来深入理解核心概念。
- [Eric Evans 的 Domain-Driven Design](https://www.informit.com/store/domain-driven-design-tackling-complexity-in-the-heart-9780321125217)：提出领域驱动设计的原版「蓝皮书」。想深入学习的话，这本书必读。
- [Vaughn Vernon 的 Implementing Domain-Driven Design](https://www.informit.com/store/implementing-domain-driven-design-9780321834577)：应用 DDD 的实践指南，常被称为「红皮书」。
- [Martin Fowler 的 Bounded Context](https://martinfowler.com/bliki/BoundedContext.html)：对限界上下文及其重要性的简短概述。
- [DDD Crew 的 Context Mapping](https://github.com/ddd-crew/context-mapping)：一套很棒的上下文映射资源和速查表，帮助你梳理各个上下文之间的关系。
- [DDD Crew 的 Bounded Context Canvas](https://github.com/ddd-crew/bounded-context-canvas)：一张画布，帮助你与团队一起设计并记录限界上下文。
- [EventStorming](https://www.eventstorming.com/)：一种很棒的工作坊，让领域专家和开发者聚在一起，探索你的领域、识别事件并找出边界。阅读「[EventStorming](https://eda-visuals.boyney.io/visuals/event-storming)」图解，可以更深入地了解。

希望对你有帮助！

<!-- prettier-ignore-end -->
