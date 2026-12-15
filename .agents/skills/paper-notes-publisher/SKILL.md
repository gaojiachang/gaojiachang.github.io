---
name: paper-notes-publisher
description: >-
  Generate comparative academic paper reading notes as zero-build static HTML
  for this site (notes/<slug>.html), download official paper figures, register
  entries in notes/notes.js, verify KaTeX math and HTML integrity, publish to
  origin/main, and output ready-to-paste Xiaohongshu copy (blog title + lead
  paragraph + hashtags). Use whenever the user provides a note title and a set
  of papers (arXiv links/IDs, titles, PDFs, or screenshots) to produce a new
  paper reading note and Xiaohongshu copy.
---

# Paper Notes Publisher

Turn a user-supplied **title** (optional `**emphasized**` spans) and **paper list** (arXiv IDs/URLs, titles, local PDFs, or Zotero screenshots) into:
1. Official diagrams saved under `images/<slug>/`
2. A minimal static HTML note at `notes/<slug>.html` (following [html-template.md](./references/html-template.md))
3. A registry entry prepended to `notes/notes.js`
4. A validated Git commit pushed to `origin/main` (auto-deployed to `gh-pages`)
5. Ready-to-paste Xiaohongshu copy: exact blog title + verbatim lead paragraph (plain text) + targeted `#hashtags` (no rewritten body, no candidate titles, no extra tips)

## Workflow

### 1. Gather Ground-Truth Sources (No Fabrication)
- Resolve every paper's exact title, arXiv ID/version, affiliation/venue, and date.
- Download full text from `https://arxiv.org/html/<id>` (fallback: PDF/LaTeX source) into the conversation's scratch directory (never commit raw scratch text to the repo).
- Never invent mechanisms, equations, symbols, ablation numbers, or online metrics.

### 2. Fetch & Verify Official Architecture Diagrams
- Save official architecture diagrams into `images/<slug>/` with clean filenames (e.g., `<paper>_arch.svg`).
- Prefer **self-contained vector `.svg`** (verify valid `viewBox`, zero external `<image>` / non-`#` `href` links, zero `<foreignObject>`); otherwise use high-resolution `.png`.
  - If an arXiv LaTeXML inline `<svg>` (often TikZ) contains `<foreignObject>`, **do not use it**; crop the figure from the official arXiv PDF via `pymupdf` (`show_pdf_page` + `get_svg_image(text_as_path=1)`) for a pure self-contained vector SVG, or render a 300-DPI PNG.
  - Downsample ultra-wide PNGs (>2400px wide, e.g. 4000–5000px multi-MB exports) to ~2000px wide for fast page load and crisp screenshot export.
- Wrap every `<img>` in `<figure class="paper-fig"><div class="fig-canvas"><img ... loading="lazy" /></div><figcaption>...</figcaption></figure>` so dark mode preserves crisp white diagram backgrounds. Use `.fig-narrow` for secondary/narrow diagrams.
- **Caption rule**: Format strictly as `<strong>Paper Fig. X</strong>：全图宏观导览`.
  - Put the **whole-figure spatial walkthrough** (colored regions / left-to-right / top-to-bottom overview mapping diagram labels to modules) directly inside `<figcaption>`, so the prose underneath can jump straight into the first module without repeating what the figure looks like.
  - **NEVER** include `点击放大` (zoom works silently on click).
  - **NEVER** include `(arXiv:xxxx)` or `, arXiv:xxxx` in captions (arXiv link belongs only once in `.paper-meta`).

### 3. Author `notes/<slug>.html`
Copy the clean skeleton from [html-template.md](./references/html-template.md) and follow this **exact section order**:

1. **Title (`<h1 class="note-title">`)**: Convert only the user's explicit `**keyword**` spans to `<span class="title-em">keyword</span>`. If no `**...**` spans are provided, keep the title plain (or emphasize at most one unmistakable core anchor term—never over-bold multiple phrases unprompted).
2. **Lead paragraph**: One short, direct paragraph (legacy paradigm evolution → what this batch of papers addresses).
   - **Concise org list**: Name at most **2–3 representative orgs + “等”** (e.g., `Google、Meta、字节等`); never enumerate 5+ institutions in one sentence.
   - **NO** empty hype clauses (e.g., “把 Scaling Law 跑通到线上低延迟场景”).
   - **NO** `.lead-meta` line and **NO** overview `.paper-chip` card grids.
   - Optional: 1 overview paradigm comparison figure immediately after the lead paragraph.
3. **`一、横向对比`** (`<h2 id="comparison" data-toc-text="一、横向对比">`):
   - Keep **ONLY** two subsections:
     - `（1）N 篇论文的共同相同点` (`<ul>` bullets)
     - `（2）分组相同点：按架构/演进范式划分为 X 大流派` (`.group-grid` of `.group-card`s — **keep categories compact, default 3 groups** even for 8–10+ papers, and order `二、逐篇精读` by group)
   - **Pure abstraction — stop at what is shared**: In both `（1）` and `（2）`, state **only** the high-level common problem, constraint, or paradigm shift. **NEVER** tack on a parenthetical or list enumerating how individual papers differ (ban patterns like `（A、B 或 C）`, `构造、对齐或绕开`, `拿 X、Y、Z 或 W`, `要么……要么……`). Leave paper-specific implementations strictly to `二、逐篇精读`.
   - **DO NOT ADD**: `a. 相同点` wrapper headings, `b. 不同点` / core innovation cards, cross-cutting mechanism groups, giant comparison tables, or benchmark tables.
4. **`二、逐篇精读`** (`<h2 id="deep-dive" data-toc-text="二、逐篇精读">`):
   - For each paper, use this exact sequence:
     1. `<h3 id="<paper>" data-toc-text="k. PaperName">k. PaperName</h3>`
     2. `<p class="paper-fulltitle">Full English Paper Title</p>`
     3. `<div class="paper-meta">` with **3 short `.meta-pill`s** (org/venue, clickable arXiv link, short core-idea tag — keep each brief enough to stay single-line in 640px screenshot export).
     4. **`Motivation：` strip** (`.motive-box`, `<strong class="m-tag">Motivation：</strong>` — always English `Motivation：`, never `动机：` or `a. 动机：`).
     5. **`Insight：` strip — STRICTLY OPTIONAL (omit by default)**: Include a second `.motive-box` (`<strong class="m-tag">Insight：</strong>`, directly below `Motivation：` with `-8px` top margin) **ONLY when the paper authors explicitly highlight a distinct conceptual or empirical insight** (e.g., an explicit `"Our key insight is..."` or author-surfaced non-obvious principle). **NEVER** fabricate an `Insight：` box by recapping the method pipeline, stacking module names/stages, or citing benchmark/A/B metrics; if the paper has no explicit author-stated insight, omit `Insight：` and go straight to `<figure>`.
     6. Official architecture `<figure class="paper-fig">` — place the whole-figure spatial map directly inside `<figcaption>` (see §2 Caption rule); **NO** `模型结构` / `b. 模型结构精读（对照 Figure ...）` subheading before the figure, and **NO** dashed `.flow-strip` pill flowchart underneath.
     7. **Architecture prose** (main focus): Organize each paper's body into **2–4 crisp native `<h4>` subsections** by logical module/stage (sidebar TOC ignores `<h4>`, and screenshot pagination binds `<h4>` to the block below it). Inside each `<h4>`, divide formatting roles cleanly: brief `<p>` for context/bridge, `<ol>` for figure-grounded steps, `<ul>` for parallel conclusions/rules/rewards. Do **not** repeat the whole-figure spatial overview already written in `<figcaption>`; cover **only the main backbone shown in the figure + 1–2 headline innovations**. For long engineering/system reports (e.g., 30–50 pages), deliberately cut deep unpictured subsections instead of cramming them into dense prose.
5. **STOP after the last paper.**
   - **DO NOT ADD** a `三、演进脉络与选型速记` / summary / cheatsheet section at the end.

### 4. Writing Style & Pitfalls Checklist
- **Clear visual hierarchy, zero AI card boxes**: Never split model architecture with `.part-card`, `.block-parts`, `.takeaway-box`, bordered boxes, or divider lines. Instead of dumping 6–8 flat `<p>` paragraphs in a row, use **2–4 native `<h4>` subheadings** per paper and concise 2–4 line `<p>` / `<ol>` / `<ul>` blocks.
- **No sudden leaps — define before using**:
  - **Symbols & equations**: Introduce every key matrix, variable, and mapping (e.g., $W_r \to \mathbf{e}_i^r = E_r(\mathbf{v}_i)$) *before* the display equation where it appears, and explain the intuitive/geometric meaning right after. Never drop undefined symbols into a formula.
  - **Concepts & conclusions**: Before giving a finding or trade-off about a mechanism (e.g., "filtering isn't strictly better"), first state *why* that mechanism exists and *what* options were compared.
- **Terminology consistency & natural Chinese**:
  - Pick **one** consistent Chinese term per core concept across a paper/note and never drift mid-section (e.g., stick to `推理过程` rather than alternating randomly between `理由` and `推理`; stick to one term for `隐式推理状态` / `排序坑位`).
  - Avoid awkward compressed calques (e.g., prefer `连同推理过程一起微调` over `带理由微调`).
- **One topic/module per paragraph**: Start a new `<p>` whenever the subject switches to a different diagram component (e.g., shared `Experiment Journal` → `Online Agent`), stage, or angle (e.g., positive trajectory → reward-hacking case). Keep each `<p>` / `<li>` readable (roughly ≤ 200–240 visible characters); avoid embedding display `$$...$$` inside tall `<li>` items—promote them to sibling `<p>` + `$$...$$` blocks instead.
- **Focus on architecture, drop noise**: Omit peripheral training tricks (e.g., multi-epoch parameter resets), unpictured minor sub-modules (internal weight tables, schema linters, secondary ablation tiers), and benchmark/A/B score dumps (especially never paste A/B or offline metrics into `Motivation：` or optional `Insight：`).
- **Break lines wherever items are parallel**:
  - Inside `Motivation：` (or optional `Insight：`), if there are **2+ parallel points**, use a compact `<ol><li>...</li></ol>`. **Never** cram inline `① ...；② ...；③ ...` into one paragraph. Keep single-sentence boxes inline.
  - Split multi-role or multi-stage sequences (3+ parallel agents, skills, operators, or validation gates) using a clean borderless `<ul>` or `<ol>`.
- **Plain engineer Chinese first — zero translationese**: Write the way a senior ML engineer explains a paper to a teammate, not like a compressed abstract translator.
  - Lead with **plain intuition + a concrete example**, then put the English/paper-coined term in parentheses — especially for non-standard Agent/system terms (e.g., `Harness`, `Persona`, `semantic gradient`, `Paired Replay`).
  - **Ban literal academic calques** that stall reading on first pass (e.g., avoid `欠规格请求规范化`, `残差批次`, `失败资产化`, `损失地形`, `架构固化`, `最小可辩护改动`; say what actually happens with a short concrete example instead).
  - Briefly explain domain shorthand inline when first referenced (e.g., candidate-specific subsequences retrieved by SIM rather than bare `如 SIM`).
- **No template filler**: Never write `（对照原图拆解 Block）` or numbered tutorial prefixes like `a.` / `b.`.
- **Keep screenshot export compatible**: Leave `<body class="note-page" data-active="notes" data-root="../">` and place direct blocks inside `<article class="prose">` so [export-shots.js](../../../assets/export-shots.js) paginates whole paragraphs, whole figures, and whole formulas cleanly into ~3:4 PNGs. Do not hand-write a navbar or footer (`assets/app.js` injects navbar, TOC, reading progress, search, 2-state theme toggle, image zoom, and the `导出截图` camera button automatically).

### 5. KaTeX Math Rules (Local Self-Hosted)
- Load `../assets/katex/katex.min.css` before `../assets/style.css`, and load `katex.min.js` + `auto-render.min.js` right before `../assets/app.js`.
- Write **all math in standard LaTeX** (`$...$` inline, `$$...$$` display). Never hand-roll `<i>`, `<b>`, `<sub>`, `<sup>`, `.frac`, or `.cases` for math.
- In HTML text nodes, write `\lt` and `\gt` instead of raw `<` / `>` inside LaTeX to avoid HTML tag misparsing.
- **Multi-step sequential equations MUST use multi-line alignment**:
  ```latex
  $$\begin{aligned}
  \mathbf{z}_i &= \dots \\[6pt]
  \mathbf{o}_i &= \dots
  \end{aligned}$$
  ```
  Never place step 1 and step 2 on the same line separated by `, \qquad`. Reference them as “上式第一行 / 第二行” (not “上式右半”).
- **Real computation only — skip pseudo-formulas**: Use display `$$...$$` selectively for equations with genuine mathematical/computational meaning (neural layer ops, real optimization objectives, loss/stability-scoring formulas). In Agent/system papers, **do NOT** reproduce symbol-wrapped flowcharts, set-update notation, or plain weighted scoring checklists (e.g., `S = \lambda_o O + \lambda_b B + \dots`, `g = E_{\mathrm{agent}}(h; \mathcal{T}, \mathcal{R})`); explain those in plain Chinese instead. Keep trivial indexing/pooling descriptions inline.

### 6. Register in `notes/notes.js`
Prepend a new object to `window.NOTES`:
- `title`: plain text without markup (for search indexing)
- `titleHtml`: optional HTML wrapping emphasized phrases in `<strong>...</strong>` (for bold black highlight on `/notes/`)
- `file`: `"<slug>.html"`
- `createdAt`: local timestamp `"YYYY-MM-DD HH:mm"` (used by the `/notes/` time sort tab)
- `keywords`: space-separated paper names and Chinese/English domain terms

### 7. Validate & Publish
Note for Windows PowerShell 5.1: use `;` + `$LASTEXITCODE` (never `&&`/`||`), here-strings `@' ... '@ | python -` (never `<< 'EOF'`), and `npm.cmd`.

Run all checks before committing:
1. `node --check notes/notes.js`
2. **Strict KaTeX check** via local `./assets/katex/katex.min.js`: parse every `$$...$$` and `$...$` inside `<article class="prose">` (excluding `<code>`/`<pre>`) with `katex.renderToString(tex, { displayMode, throwOnError: true, strict: "error" })` — require **0 errors, 0 unclosed delimiters**.
3. **HTML & style hygiene check** via Python `HTMLParser` + regex:
   - Balanced tags (0 errors, 0 unclosed non-void tags; ignore void tags in `handle_endtag` for XHTML-style `<meta ... />`).
   - Zero legacy math tags (`class="m"`, `class="eq-box"`, `<i>`, `<b>`, `<sub>`, `<sup>`) and zero raw Markdown (`**`, backticks) inside `<article class="prose">`.
   - Zero raw `<` or `>` inside LaTeX math (use `\lt` / `\gt`).
   - Zero forbidden elements/strings (`part-card`, `block-parts`, `flow-strip`, `takeaway-box`, `zoom-hint`, `点击放大`, `对照原图`, `<p><strong>模型结构</strong></p>`, inline `①②③④⑤`, `arXiv` inside `<figcaption>`).
   - Every paper has one `Motivation：` strip; any `Insight：` strip is strictly optional and only present when explicitly grounded in an author-stated insight in the source paper.
   - Every `<img src="../images/...">` resolves to an existing file on disk, and **zero orphan images** remain inside `images/<slug>/`.
   - Flag any `<p>` or leaf `<li>` text exceeding ~220–240 visible characters and split cleanly where appropriate.
   - Optionally start `python -m http.server` briefly to visually spot-check rendered formulas, diagrams, and dark mode if any layout is unusual.
4. **Safe Git commit & push**:
   - Explicitly stage **only** the note's files: `git add notes/<slug>.html notes/notes.js images/<slug>`.
   - **NEVER** run `git add -A` or `git add .` (avoid sweeping up unstaged user edits such as `index.html`).
   - Commit and `git push origin main`.

### 8. Output Xiaohongshu Copy (Reuse Blog Title & Lead)
In the final reply (after a brief factual confirmation of the committed note & live URL `https://gaojiachang.github.io/notes/<slug>.html`), output **ready-to-paste Xiaohongshu copy** consisting strictly of:
1. **Title**: Exact plain-text blog note title (`notes.js` `title`, no candidate title list or subtitle options).
2. **Body**: Reuse the note's **first paragraph (lead `<p>`) verbatim as plain text** (strip HTML tags like `<strong>`). Do **not** write new summary copy, emoji bullet lists, bookmark cues, or comment questions.
3. **Tags**: 8–10 targeted `#hashtags` on the last line.

- Do **not** add posting tips or extra commentary.
- Do **not** put bare external URLs inside the Xiaohongshu text (avoids platform reach throttling).
