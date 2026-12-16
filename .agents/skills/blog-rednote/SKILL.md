---
name: blog-rednote
description: >-
  Convert an existing blog reading note (notes/<slug>.html or blog URL/slug)
  into a complete Xiaohongshu (RedNote) publishing package: high-CTR titles,
  rendered 3:4 Retina PNG carousel cards (2160x2880) built from the blog's
  official figures, Xiaohongshu-native body copy with hashtags, and a
  zero-URL engagement pinned comment. Use whenever the user provides a blog
  note and asks to generate Xiaohongshu titles, images/cards, copy, or pinned
  comments.
---

# Blog to RedNote (小红书转化套件)

Given an existing blog note (`notes/<slug>.html`, a slug/title in `notes/notes.js`, or a live `gaojiachang.github.io/notes/<slug>.html` URL), produce **4 ready-to-post Xiaohongshu deliverables**:
1. **标题**（1 首选 + 2 备选）
2. **3:4 高清配图 PNG 套组**（`2160 × 2880`，复用 `images/<slug>/` 官方架构图，输出到对话 scratch 目录，不污染 Git 仓库）
3. **正文文案 + 精准标签**
4. **置顶评论**（零外链、高讨论度）

Follow [glossary.md](../papers-blog/references/glossary.md) strictly (`embedding`, `beam search`, `session`, `token`, `logit`, `KV Cache`, `dropout`, `rollout` in English; `召回` for retrieval stage). Full JSON schema, color themes, and anti-restriction checklist live in [card-design-spec.md](./references/card-design-spec.md).

## 1. Read Source Blog & Figures
1. Read `notes/<slug>.html` completely and list `images/<slug>/` with image pixel dimensions/aspect ratios (`pymupdf` for `.png`, `viewBox` for `.svg`).
2. Extract ground-truth facts only: blog title, live URL (`https://gaojiachang.github.io/notes/<slug>.html`), shared takeaways, 2–3 paradigm streams, and each paper's exact name, org/venue, arXiv ID, official figure(s), `Motivation`, core mechanisms, and any `辨析`/`点评`. Never invent paper claims or metrics.

## 2. Build & Render 3:4 Carousel Cards (`N + 3` Slides)
Target **9–12 slides** (hard Xiaohongshu cap: 18). Save JSON spec + output PNGs under `<Artifact Directory Path>/scratch/xhs_<slug>/` (**NEVER** write exported PNGs into the git workspace unless explicitly requested).

- **`01_cover.png`（极简高点击封面，严禁纯文字截屏、多余小字胶囊与大块留白）**：
  - **严格克制文字杂项**：不要加顶部专题/篇数胶囊，也不要加机构标签行。只保留超大主标题（`84px`，核心词 `<span class="em">`）→ 1 行副标 → 视觉主内容 → **右下角极小导流角标**（仅印博客主页 `gaojiachang.github.io`，不放具体文章路径）。
  - **填满 3:4 纵向空间、杜绝大片留白**：两流派对立/演进专题**优先用 `hero_panels` 上下双架构图对照模式**（上紫下青各嵌 1 张代表官方架构图 + 中间一句演进桥接条）；若是单张全景架构图（如 3 流派总览图），使用 `routes`（带 `desc`）+ `hero_image` + 底部 `hero_takeaway_html` 撑满构图。
- **`02_overview.png`（全景速查表，核心收藏钩子）**：
  - 2 or 3 color-coded stream cards + compact N-row comparison table (`论文·机构 | 核心载体/定位 | 关键范式 | 一句话机制`) + 4 shared takeaways box. Keep org/tag cells single-line (`nowrap`).
- **`03..(N+2)_<paper>.png`（每篇 1 张精读卡）**：
  - Color-coded by stream (`purple` / `teal` / `blue`): stream pill + page number → paper title + venue/arXiv pills + 1-line punchy tagline → official architecture figure(s) → tinted `Motivation` strip → **3 concise numbered mechanism blocks** (intuitive engineering prose, **no heavy LaTeX formula dumps** — leave derivations for the blog) → optional yellow `辨析`/`点评` strip.
- **`<last>_outro.png`（深色总结尾图，撑满纵深无大块空黑）**：
  - Evolution / paradigm strip → 3 candid frontline takeaways（`.tk-card` `flex: 1` 均分纵向空间）→ amber debate prompt bar → compact bottom-right homepage pill (`gaojiachang.github.io` only, no giant banner and no specific sub-URL).

Run the reusable renderer (PowerShell 5.1 safe):
```powershell
python ".agents/skills/blog-rednote/scripts/render_xhs_deck.py" "<deck.json>" "<out_dir>" --img-dir "images/<slug>"
```

## 3. Mandatory Visual QA (Never Skip)
1. Confirm renderer output: every PNG is exact `2160 × 2880` (`ratio = 0.7500`) with zero unescaped angle-bracket tokens (such as raw `<think>`, `<rate>`, `<CLS>` — must use `&lt;...&gt;` in JSON text).
2. Inspect **every rendered PNG** with `read_file` (in parallel batches of 5):
   - Check zero clipped text, zero vertical overflow, zero distracting small badge clutter on `01_cover.png`, zero ugly mid-token wraps in `02_overview.png`, zero single-word widow captions, and balanced whitespace on `outro`.
   - Fix any flaw in `<deck.json>`, re-render, and re-verify modified slides before replying.

## 4. Write High-Conversion Copy Package
Apply the account-validated Xiaohongshu funnel rules from [card-design-spec.md](./references/card-design-spec.md):
- **标题（1 首选 + 2 备选）**：严格控制在小红书 **20 字宽内**（`中文字/标点计 1，英文/数字计 0.5 ≤ 20`）；必须含 **大厂/爆款模型锚点**（如字节、快手、阿里、Meta、OneRec、OneTrans 等）+ **数量/低成本承诺**（如 `6篇看懂`、`一图速览`），禁用纯抽象英文缩写。
- **正文文案（严禁直接粘贴博客学术导语）**：
  1. 1 句一线痛点反问/场景钩子（打破滑屏惯性）；
  2. `1️⃣ 2️⃣ 3️⃣` 按流派列出全部具体论文与大厂名（喂饱站内搜索召回 + 拉高收藏率）；
  3. 1 句业务/技术演进总结 + 温和引导 `完整网页版（含公式推导与原图）见主页链接`（**禁止出现网址或域名**）；
  4. 1 句具体二选一/三选一互动问题拉评论；
  5. 末行附 **6–8 个精准 `#标签`**（大类高频词 + 具体明星模型词）。
- **置顶评论（核心防限流红线）**：
  - **绝对禁止**放 `https://`、完整链接或裸域名（实测外链置顶极易触发降权锁死公域池）；
  - 写 **2–3 条懂行的一线犀利体感/真实暴论**（直指工程妥协、线上延迟或范式演进）+ 一句自然提示“完整网页笔记直接点我主页简介链接看” + 抛一个引发在职算法工程师回复的问题。
- **发布时机提醒**：一句话附带最佳发帖时间窗（工作日 **20:30 – 22:30**）与“删旧重发需换图隔数小时”提示（若适用）。

## 5. Final Output Format
Present cleanly in 5 tight sections:
1. **一、标题方案**（首选 + 2 备选，附字宽校验）
2. **二、3:4 高清配图清单**（保存目录 + 全部 PNG 可点击 `file:///` 链接，按上传顺序编号）
3. **三、正文文案**（单一代码块，一键复制）
4. **四、置顶评论**（单一代码块，一键复制，零外链）
5. **五、发布提醒**（1–2 行极简清单）
