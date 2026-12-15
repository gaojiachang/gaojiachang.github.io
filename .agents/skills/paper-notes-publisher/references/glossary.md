# Terminology Glossary (Living List)

Writing a new paper note? Follow this glossary strictly and append any new user-flagged terms here instead of bloating `SKILL.md`.

## 1. Keep in English (Do NOT Translate)

| Preferred Term | Avoid Translating As | Notes |
|---|---|---|
| `embedding` | 嵌入 / 嵌入向量 / 嵌入器 | Use `物品 embedding`、`embedding 层 / 模块` |
| `beam search` | 束搜索 | Use `经 beam search 生成`、`前缀树约束 beam search` |
| `session` | 会话 | Use `session 级`、`候选 session`、`高价值 session` |
| `token` | 词元 / 标记 | Use `语义 token`、`行为 token` |
| `logit` | 对数几率 / 逻辑值 | Use `精排 logit`、`输出 logit` |
| `KV Cache` | 键值缓存 | Use `共享 KV Cache` |
| `dropout` | 丢弃 / 随机失活 | Keep lowercase `dropout` |
| `rollout` | 展开 / 推演轨迹（视语境） | Standard RL sampling term |

## 2. Avoid Awkward Calques & Drift

| Avoid | Prefer Instead |
|---|---|
| `带理由微调` | `连同推理过程一起微调` |
| 混用 `理由` / `推理` | 全文统一用 `推理过程` |
| `欠规格请求规范化` | 用白话直说具体在补全什么任务边界 |
| `残差批次` / `失败资产化` / `损失地形` / `架构固化` / `最小可辩护改动` | 用大白话 + 短例子讲清实际动作 |
