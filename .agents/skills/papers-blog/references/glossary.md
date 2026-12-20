# Terminology Glossary (Keep in English)

Writing a new paper note? Keep the ML / RecSys terms below in natural English rather than translating them into awkward Chinese, and append newly flagged terms here instead of bloating `SKILL.md`.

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
| `STE` | 直通估计 / 直通梯度估计 | Keep `STE` directly without Chinese translation |
| `loss` / `Loss` | 损失（训练损失函数语境） | Use `重建 loss`、`对比 loss`、`BCE loss`（仅“信息损失”等非损失函数语义保留中文） |
| `召回`（for `Retrieval`） | 检索（推荐漏斗语境） | 推荐漏斗中 `Retrieval` 一律用 `召回`，仅 `ANN 向量检索` 等具体检索机制用 `检索` |
