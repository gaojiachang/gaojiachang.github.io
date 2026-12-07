---
layout: post
title: "推荐系统统一建模论文串读：OneTrans / HyFormer / EST / MixFormer / TokenFormer 系列"
date: 2026-12-08 00:00:00 +0800
description: "围绕工业推荐 / CTR 预估中「序列建模」与「特征交叉」的统一建模范式与 Scaling Law，集中整理 6 篇代表性论文的笔记与横向对比（持续更新中）。"
tags: [unified-modeling, ctr, recsys, scaling-law]
categories: [paper-notes]
featured: true
related_posts: true
toc:
  sidebar: left
  collapse: expanded
---

> **状态说明**：本篇为专题串读笔记框架（按你的 Zotero 书单预先整理好目录与对比表），请直接替换各节中的 `TODO` 占位内容。
>
> **写作小提示（MathJax 公式）**：在 `al-folio`（Kramdown + MathJax 3）中，**行内公式**和**块级公式**统一使用双美元符号：行内写成 `$$ O(L^2 d) $$`（效果：$$ O(L^2 d) $$），块级单独成段即可。图片建议放在 `assets/img/notes/unified-modeling/` 目录下。

---

## 专题背景与核心问题

{:data-toc-text="背景与问题"}

传统工业排序 / CTR 模型通常采用解耦的 **Encode-then-Interaction** 流水线：先由序列建模模块压缩用户历史行为序列，再与静态用户/物品/上下文特征拼接，送入特征交叉模块（如 DCN、Wukong、RankMixer 等）。

本专题集中阅读 **6 篇统一建模（Unified Modeling）代表性工作**，重点关注以下几个共性问题：

1. **Tokenization 如何统一**：异构的多域静态特征（multi-field / dense）与同构的长行为序列如何映射到同一表示空间？
2. **参数共享 vs. 异构参数**：全共享 Transformer 参数会不会引发特征坍缩或表达受限？
3. **分辨率与复杂度的权衡**：如何在保留细粒度行为信息的前提下控制长序列注意力计算量（训练 & 线上推理延迟）？
4. **Scaling Law**：统一架构后，参数量 / 计算量 / 序列长度的协同扩展效果如何？

---

## 论文总览与横向对比

{:data-toc-text="横向对比表"}

| # | 简称 | 论文全称 | 链接 / 时间 | 统一方式（Token / Backbone） | 复杂度 / 效率设计 | 核心亮点 |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **OneTrans** | OneTrans: Unified Feature Interaction and Sequence Modeling with One Transformer in Industrial Recommender | [arXiv:2510.26104](https://arxiv.org/abs/2510.26104) | TODO | TODO | TODO |
| 2 | **HyFormer** | HyFormer: Revisiting the Roles of Sequence Modeling and Feature Interaction in CTR Prediction | [arXiv:2601.12681](https://arxiv.org/abs/2601.12681) | TODO | TODO | TODO |
| 3 | **EST** | EST: Towards Efficient Scaling Laws in Click-Through Rate Prediction via Unified Modeling | [arXiv:2602.10811](https://arxiv.org/abs/2602.10811) | TODO | TODO | TODO |
| 4 | **MixFormer** | MixFormer: Co-Scaling Up Dense and Sequence in Industrial Recommenders | 待补链接 | TODO | TODO | TODO |
| 5 | **TokenFormer** | TokenFormer: Unify the Multi-Field and Sequential Recommendation Worlds | [arXiv:2604.13737](https://arxiv.org/abs/2604.13737) | TODO | TODO | TODO |
| 6 | **TokenFormer V2** | TokenFormer V2: Breaking the Resolution-Complexity Dilemma in Unified Recommendation | [arXiv:2611.19074](https://arxiv.org/abs/2611.19074) | TODO | TODO | TODO |

---

## 1. OneTrans

{:data-toc-text="1. OneTrans"}

- **标题**：*OneTrans: Unified Feature Interaction and Sequence Modeling with One Transformer in Industrial Recommender*
- **链接**：[arXiv:2510.26104](https://arxiv.org/abs/2510.26104)
- **单位 / 会议**：TODO

### 核心动机
TODO：记录作者指出的现有解耦架构痛点与研究出发点。

### 关键架构与公式
TODO：补充 Tokenizer、Block 结构与参数分配方式。

块级公式示例（可替换为论文核心公式）：

$$
\mathrm{Attention}(Q, K, V) = \mathrm{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}} + M\right) V
$$

<!-- 配图示例：把图片放入 assets/img/notes/unified-modeling/ 后取消注释
![OneTrans 架构图](/assets/img/notes/unified-modeling/onetrans.png){:class="img-fluid rounded z-depth-1"}
-->

### 效率优化与工程落地
TODO：记录因果注意力、KV Cache、训练/推理延迟优化等细节。

### 实验结论与个人思考
TODO：离线 AUC / GAUC、Scaling 曲线、线上 A/B 收益与局限性。

---

## 2. HyFormer

{:data-toc-text="2. HyFormer"}

- **标题**：*HyFormer: Revisiting the Roles of Sequence Modeling and Feature Interaction in CTR Prediction*
- **链接**：[arXiv:2601.12681](https://arxiv.org/abs/2601.12681)
- **单位 / 会议**：TODO

### 核心动机
TODO

### 关键架构与公式
TODO

### 效率优化与工程落地
TODO

### 实验结论与个人思考
TODO

---

## 3. EST

{:data-toc-text="3. EST"}

- **标题**：*EST: Towards Efficient Scaling Laws in Click-Through Rate Prediction via Unified Modeling*
- **链接**：[arXiv:2602.10811](https://arxiv.org/abs/2602.10811)
- **单位 / 会议**：TODO

### 核心动机
TODO

### 关键架构与公式
TODO

### 效率优化与工程落地
TODO

### 实验结论与个人思考
TODO

---

## 4. MixFormer

{:data-toc-text="4. MixFormer"}

- **标题**：*MixFormer: Co-Scaling Up Dense and Sequence in Industrial Recommenders*
- **链接**：TODO（补充 arXiv / 会议链接）
- **单位 / 会议**：TODO

### 核心动机
TODO

### 关键架构与公式
TODO

### 效率优化与工程落地
TODO

### 实验结论与个人思考
TODO

---

## 5. TokenFormer

{:data-toc-text="5. TokenFormer"}

- **标题**：*TokenFormer: Unify the Multi-Field and Sequential Recommendation Worlds*
- **链接**：[arXiv:2604.13737](https://arxiv.org/abs/2604.13737)
- **单位 / 会议**：TODO

### 核心动机
TODO

### 关键架构与公式
TODO

### 效率优化与工程落地
TODO

### 实验结论与个人思考
TODO

---

## 6. TokenFormer V2

{:data-toc-text="6. TokenFormer V2"}

- **标题**：*TokenFormer V2: Breaking the Resolution-Complexity Dilemma in Unified Recommendation*
- **链接**：[arXiv:2611.19074](https://arxiv.org/abs/2611.19074)
- **单位 / 会议**：TODO

### 核心动机
TODO（对比 TokenFormer V1 的演进）

### 关键架构与公式
TODO

### 效率优化与工程落地
TODO

### 实验结论与个人思考
TODO

---

## 总结与横向 Takeaway

{:data-toc-text="总结与思考"}

- **架构演进脉络**：TODO
- **关于异构特征与序列融合的共识 / 分歧**：TODO
- **线上部署与算力性价比（FLOPs / Latency）**：TODO
- **后续值得继续追的问题 / Idea**：TODO
