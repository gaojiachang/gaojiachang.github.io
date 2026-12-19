# RedNote Card Design & Funnel Spec

Data-backed reference for `.agents/skills/blog-rednote/SKILL.md` and `scripts/render_xhs_deck.py`.

## 1. Account-Validated Traffic Rules
Derived from Creator Center funnel analysis across 11 RecSys notes:
- **Zero URLs & no pinned comments**: Never put `https://...` or bare domains in body copy, and **do not generate or post pinned comments** (historical pinned comments with URLs repeatedly locked notes into ~200-impression follower-only pools). Place only a **small, understated homepage badge (`gaojiachang.github.io`)** in the bottom-right corner of the cover (`01_cover.png`) and outro footer (never full article sub-URLs), and mention `完整网页版（个人博客）见主页简介链接` naturally in body copy.
- **Cover image drives CTR (target ≥ 15%)**: High-contrast architecture/pipeline covers achieved `12.4%–15.0%` CTR; pure text screenshots dropped below `10%`. Keep Slide 1 ultra-clean: **NO top kicker/count pills and NO org-pill rows** — let the giant headline, 1-line subtitle, compact stream strip, and large hero architecture diagram own 100% of visual focus.
- **Collect hook drives secondary push (target ≥ 8% collect rate)**: Notes with explicit `1️⃣ 2️⃣ 3️⃣` model rosters in the body + a Slide 2 comparison matrix hit `8.5%` collect rate (`19%` total engagement), whereas verbatim academic lead paragraphs collapsed to `0%–2.2%`.
- **Real comments unlock 10k+ pools**: End the body copy (and outro `debate_prompt`) with a concrete binary/multi-choice question for working RecSys engineers (primary audience: 80% male, 89% age 18–34, Beijing/Overseas/Shanghai/Hangzhou) to drive organic comments without using pinned comments.
- **Default publish workflow settings**:
  - **Scheduled time**: Default to **`18:00`** (`定时发布`) — today `YYYY-MM-DD 18:00` if local time is before `16:55`, otherwise next day `18:00` (or per user instruction). In Phase 2 (once explicitly triggered by the user), verify all fields and click submit directly.
  - **Visibility**: Default to `不给谁看` excluding `sleepy momo` (`9470971322`) unless user specifies otherwise.
  - **Rich-text editor hygiene**: Never paste raw `#tag` text (click every topic suggestion from Xiaohongshu's dropdown so it becomes `<a class="tiptap-topic">`); avoid literal `<think>`-style angle brackets in body copy (use `「think」` or `think` so draft sanitization never strips them).

## 2. Title Width Formula
Xiaohongshu displays ~20 full-width units cleanly without truncation:
- Count each CJK char / full-width punctuation / emoji as `1.0`, each ASCII letter / digit / space as `0.5`.
- Keep total width `<= 20.0`.
- Formula: `[大厂 + 本篇最热具体明星模型/论文名]！+ [N篇看懂 / 低成本承诺] + [核心主题]` — 标题开头必须点名最热爆款模型蹭精准搜索流量（不要只列裸大厂名），并在末尾 `#标签` 同步带上 `#模型名`（例：`快手OneRec-Think！7篇看懂推荐Reasoning`、`快手AgentX！10篇看懂Agent自进化推荐`）。

## 3. Theme Palette (Supports 2 or 3 Streams)
- `purple` (Stream 1): `#5b3df5` / soft `#f3f0ff` / border `#d8ccff`
- `teal` (Stream 2): `#0d9488` / soft `#eefcf9` / border `#99e6da`
- `blue` (Stream 3): `#2563eb` / soft `#eff6ff` / border `#bfdbfe`

## 4. JSON Schema for `scripts/render_xhs_deck.py`

HTML inline tags allowed inside rich text fields (`steps[].body`, `motive`, `note_strip`, `cover.title_html`, `overview.title_html`, `outro.title_html`): `<strong>`, `<span class="code-chip">`, `<span class="em">`, `<br/>`.
**IMPORTANT**: Always escape literal angle-bracket tokens like `&lt;think&gt;`, `&lt;CLS&gt;`, `&lt;rate&gt;` in JSON text so Chrome does not swallow them as HTML tags (the renderer automatically fails if unescaped non-HTML `<...>` tokens are detected).

```json
{
  "blog_home": "gaojiachang.github.io",
  "cover": {
    "title_html": "OneModel <span class=\"em\">统一召粗精</span>",
    "subtitle": "从端到端生成替代到共享主干 · 6 篇顶会拆解",
    "hero_panels": [
      {
        "theme": "purple",
        "flex": 1.15,
        "label": "流派一 · 端到端生成（推荐双面板对照填满 3:4）",
        "models": "OneRec · UniGRF · Sona",
        "image": "onerec_arch.png"
      },
      {
        "theme": "teal",
        "flex": 1.0,
        "label": "流派二 · 共享主干贯通级联",
        "models": "OneTrans-V2 · UniPinRec",
        "image": "onetrans_v2_arch.png"
      }
    ],
    "panel_bridge": "↓  两条工业主线的架构对照  ↓"
  },
  "// single_hero_alternative": "若只需 1 张总览大图，去掉 hero_panels，改填 routes (可带 desc) + hero_image + hero_takeaway_html 避免纵向大片留白。",
  "overview": {
    "title_html": "6 篇 <span>OneModel</span> 统一召粗精全景速查表",
    "paradigms": [
      { "theme": "purple", "title": "流派一 · 端到端生成（3 篇）", "desc": "一句话定位与权衡。" },
      { "theme": "teal", "title": "流派二 · 共享主干（2 篇）", "desc": "一句话定位与权衡。" }
    ],
    "table_headers": ["论文 · 机构", "统一范式", "核心抓手", "一句话机制"],
    "table_widths": ["28%", "22%", "17%", "33%"],
    "rows": [
      {
        "name": "1. OneRec",
        "org": "快手 · arXiv '25",
        "tag": "Session 生成",
        "tag_theme": "purple",
        "col3": "DPO / IPA 偏好对齐",
        "col4": "单模型直接生成整页推荐序列，端到端替代多级漏斗"
      }
    ],
    "common_title": "六篇工作的四大共同规律",
    "commons": [
      { "lead": "① 打破漏斗割裂", "text": "用同一份用户表征或单模型贯穿多阶段" }
    ]
  },
  "papers": [
    {
      "slug": "onerec",
      "theme": "purple",
      "idx": "1",
      "title": "OneRec",
      "venue": "快手 · arXiv '25",
      "tagline": "一句话精准定位（≤32字）",
      "images": ["onerec_arch.png"],
      "fig_max_height": 515,
      "motive": "1–2 行痛点说明。",
      "steps": [
        { "head": "核心模块一", "body": "2 行内讲清机制与直觉。" },
        { "head": "核心模块二", "body": "2 行内讲清机制与直觉。" },
        { "head": "核心模块三", "body": "2 行内讲清机制与直觉。" }
      ],
      "note_strip": "<strong>点评：</strong>可选，无辨析/点评时省略此字段。"
    }
  ],
  "outro": {
    "title_html": "读完 6 篇的<span>真实体感</span>与路线判断",
    "phases": [
      { "step": "Route 1", "main": "端到端生成", "sub": "OneRec / Sona<br/>体验天花板高" },
      { "step": "Route 2", "main": "共享主干级联", "sub": "OneTrans-V2 / UniPinRec<br/>稳妥兼容线上", "highlight": true },
      { "step": "Route 3", "main": "渐进跨层复用", "sub": "OmniPreRank<br/>算力极致压榨" }
    ],
    "takeaways": [
      { "theme": "purple", "head": "1. 一线判断一", "body": "2 行内直给核心工程洞察。" },
      { "theme": "purple", "head": "2. 一线判断二", "body": "2 行内直给核心工程洞察。" },
      { "theme": "teal", "head": "3. 一线判断三", "body": "2 行内直给核心工程洞察。" }
    ],
    "debate_prompt": "你们团队现在押注生成式替代，还是共享主干贯通级联？"
  }
}
```
