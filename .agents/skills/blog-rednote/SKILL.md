---
name: blog-rednote
description: >-
  Convert an existing blog reading note (notes/<slug>.html or blog URL/slug)
  into a complete Xiaohongshu (RedNote) publishing package and pre-fill the
  Creator Center draft ready for human confirmation: high-CTR titles, rendered
  3:4 Retina PNG carousel cards (2160x2880), Xiaohongshu-native copy with
  clicked system topic tags, zero-URL pinned comment, visibility exclusion, and
  scheduled publish time set to 18:00 WITHOUT clicking Publish until the user
  explicitly confirms. Use whenever the user provides a blog note and asks to
  prepare or publish a Xiaohongshu post.
---

# Blog to RedNote (小红书转化套件)

Given an existing blog note (`notes/<slug>.html`, a slug/title in `notes/notes.js`, or a live `gaojiachang.github.io/notes/<slug>.html` URL), run the full 5-stage pipeline to prepare the Xiaohongshu post and **stop right before clicking Publish** for human confirmation:
1. **标题**（1 首选 + 2 备选）
2. **3:4 高清配图 PNG 套组**（`2160 × 2880`，复用 `images/<slug>/` 官方架构图，输出到对话 scratch 目录，不污染 Git 仓库）
3. **正文文案 + 系统点击打上的 6–8 个蓝色话题标签**
4. **置顶评论**（零外链、高讨论度，留待发布后贴出）
5. **创作服务平台自动填单 + 定时 18:00（严禁自动点发布，仅人工确认后发布）**

Follow [glossary.md](../papers-blog/references/glossary.md) strictly (`embedding`, `beam search`, `session`, `token`, `logit`, `KV Cache`, `dropout`, `rollout` in English; `召回` for retrieval stage). Full JSON schema, color themes, and anti-restriction checklist live in [card-design-spec.md](./references/card-design-spec.md).

## 1. Read Source Blog & Figures
1. Read `notes/<slug>.html` completely and list `images/<slug>/` with image pixel dimensions/aspect ratios (`pymupdf` for `.png`, `viewBox` for `.svg`).
2. Extract ground-truth facts only: blog title, live URL (`https://gaojiachang.github.io/notes/<slug>.html`), shared takeaways, 2–3 paradigm streams, and each paper's exact name, org/venue, arXiv ID, official figure(s), `Motivation`, core mechanisms, and any `辨析`/`点评`. Never invent paper claims or metrics.

## 2. Build & Render 3:4 Carousel Cards (`N + 3` Slides)
Target **9–12 slides** (hard Xiaohongshu cap: 18). Save JSON spec + output PNGs under `<Artifact Directory Path>/scratch/xhs_<slug>/` (**NEVER** write exported PNGs into the git workspace unless explicitly requested).

- **`01_cover.png`（极简高点击封面，严禁纯文字截屏、多余小字胶囊与大块留白）**：
  - **严格克制文字杂项**：不要加顶部专题/篇数胶囊、不要加机构标签行、不要加底部 `图示：...` 小字。只保留超大主标题（`84px`，核心词 `<span class="em">`）→ 1 行副标 → 视觉主内容 → **右下角极小导流角标**（仅印博客主页 `gaojiachang.github.io`，不放具体文章路径）。
  - **填满 3:4 纵向空间、杜绝大片留白**：两流派对立/演进专题**优先用 `hero_panels` 上下双架构图对照模式**（上紫下青各嵌 1 张代表官方架构图 + 中间一句演进桥接条）；若是单张全景架构图（如 3 流派总览图），使用 `routes`（带 `desc`）+ `hero_image` + 底部 `hero_takeaway_html` 撑满构图。
- **`02_overview.png`（全景速查表，核心收藏钩子）**：
  - 顶部去冗余小徽标，仅保留大标题 + 右上角页码；2 或 3 块彩色流派卡 + `flex: 1` 满铺的 N 行全景对比表 + 底部 4 条共同规律（无底部冗余页脚与大块留白）。
- **`03..(N+2)_<paper>.png`（每篇 1 张精读卡，零小字零留白）**：
  - 顶部彩色细条区分流派（`purple` / `teal` / `blue`）；**砍掉所有无用小标签与小字**——**严禁放 `arXiv` 编号、严禁放顶部流派大胶囊、严禁放图下冗余小字 `Fig. X` 图注、严禁放底部重复页脚**！
  - 单行主标题右侧只留 **1 枚机构·顶会标签 + 页码** → 1 行定位副标 → **更大尺寸的官方架构图（`max-height: 450–530px`）** → `Motivation` 色条 → `flex: 1` 均分满铺的 **3 条核心机制大字卡片（`24.5px`）** → 可选 `辨析`/`点评` 浅黄条。
- **`<last>_outro.png`（深色总结尾图，撑满纵深无大块空黑）**：
  - 去掉左上角小胶囊，直接大标题 + 页码 → 演进/路线条 → 3 条 `flex: 1` 大字一线体感卡片 → 琥珀色单行评论区提问条 → 右下角极小主页角标（仅 `gaojiachang.github.io`）。

Run the reusable renderer (PowerShell 5.1 safe):
```powershell
python ".agents/skills/blog-rednote/scripts/render_xhs_deck.py" "<deck.json>" "<out_dir>" --img-dir "images/<slug>"
```

## 3. Mandatory Visual QA (Never Skip)
1. Confirm renderer output: every PNG is exact `2160 × 2880` (`ratio = 0.7500`) with zero unescaped angle-bracket tokens (such as raw `<think>`, `<rate>`, `<CLS>` — must use `&lt;...&gt;` in JSON text).
2. Inspect **every rendered PNG** with `read_file` (in parallel batches of 5):
   - Check zero clipped text, zero vertical overflow, zero dead top/bottom whitespace, zero useless small tags (`arXiv` pills, tiny figure captions, redundant top/bottom footers), zero ugly mid-token wraps, and single-line titles/debate prompts without orphan characters.
   - Fix any flaw in `<deck.json>`, re-render, and re-verify modified slides before replying.

## 4. Write High-Conversion Copy Package
Apply the account-validated Xiaohongshu funnel rules from [card-design-spec.md](./references/card-design-spec.md):
- **标题（1 首选 + 2 备选）**：严格控制在小红书 **20 字宽内**（`中文字/标点计 1，英文/数字计 0.5 ≤ 20`）；必须含 **大厂/爆款模型锚点**（如字节、快手、阿里、Meta、OneRec、OneTrans 等）+ **数量/低成本承诺**（如 `6篇看懂`、`一图速览`），禁用纯抽象英文缩写。
- **正文文案（严禁直接粘贴博客学术导语）**：
  1. 1 句一线痛点反问/场景钩子（打破滑屏惯性）；
  2. `1️⃣ 2️⃣ 3️⃣` 按流派列出全部具体论文与大厂名（喂饱站内搜索召回 + 拉高收藏率）；**正文里不要出现裸尖括号 token（如 `<think>`）**，改写为 `「think」` 或 `think`，避免小红书富文本编辑器/草稿箱将其当 HTML 标签吞掉；
  3. 1 句业务/技术演进总结 + 温和引导 `完整网页版（含公式推导与原图）见主页链接`（**禁止出现网址或域名**）；
  4. 1 句具体二选一/三选一互动问题拉评论；
  5. 末行附 **6–8 个精准 `#标签`**（大类高频词 + 具体明星模型词）。
- **置顶评论（核心防限流红线）**：
  - **绝对禁止**放 `https://`、完整链接或裸域名（实测外链置顶极易触发降权锁死公域池）；
  - 写 **2–3 条懂行的一线犀利体感/真实暴论**（直指工程妥协、线上延迟或范式演进）+ 一句自然提示“完整网页笔记直接点我主页简介链接看” + 抛一个引发在职算法工程师回复的问题。

## 5. Pre-Fill Creator Center & Schedule 18:00 (Human-Confirmed Publish Gate)
Unless the user asks for assets/copy only, finish by pre-filling the live Xiaohongshu publish page via the `browser` subagent — **WITHOUT clicking Publish**:
1. **Stage PNGs for upload**: Copy all rendered `01_...png` → `NN_outro.png` from scratch into `<Artifact Directory Path>/browser_sandbox/uploads/` (bare filenames) before calling the `browser` subagent.
2. **Open publish page**: Navigate to `https://creator.xiaohongshu.com/publish/publish?from=tab_switch&target=image` (switch to `上传图文` if needed; if login is required, pause and let the user sign in directly in the browser pane).
3. **Upload & fill content**:
   - Upload all PNGs in exact order (`01` → `NN`) and wait until all thumbnails settle with zero spinners.
   - Enter the recommended title and verify the `xx / 20` counter has zero truncation.
   - Enter the body copy **without raw `#tag` text**.
   - **Click every hashtag from system autocomplete**: at the bottom of the editor, type each `#<tag>` one by one, wait for Xiaohongshu's topic dropdown popup, and **click the matching suggestion** so every tag becomes a real blue `<a class="tiptap-topic">` tag (verify all tags converted).
4. **Set visibility & scheduled time**:
   - **可见范围**：默认选择「**不给谁看**」→ 搜索 `9470971322`（`sleepy momo`）勾选并确认（除非用户明确要求其他权限）。
   - **发布时间**：勾选「**定时发布**」，设为 **18:00**（当前早于 `16:55` 设为今天 `YYYY-MM-DD 18:00`，否则按小红书提前量规则设为次日 `18:00` 或询问用户）。
5. **HARD STOP — DO NOT PUBLISH**:
   - **NEVER** click 「定时发布」/「发布」/「暂存离开」 automatically, and never delete existing notes unprompted.
   - Leave the browser right on the fully filled publish page with a verification screenshot, and output the 5-part handoff checklist:
     1. **一、已填表单核对状态**（图片顺序、标题字数、蓝色系统话题数、权限设置、定时 `18:00` 状态 + 备选标题）
     2. **二、3:4 高清配图清单**（保存目录与可点击 `file:///` 链接）
     3. **三、正文文案**（代码块备份）
     4. **四、发布后置顶评论**（零外链，单一代码块一键复制）
     5. **五、人工确认放行**：明确请用户核对浏览器页面，**仅在用户回复确认发布后**，才执行点击红色「定时发布」提交并回报 `publish/success` 结果。
