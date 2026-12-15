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

Given a **title** (optional `**emphasized**` spans) and **paper list** (arXiv IDs/URLs, titles, PDFs, or screenshots), produce: official figures in `images/<slug>/`, a minimal HTML note at `notes/<slug>.html` (skeleton in [html-template.md](./references/html-template.md)), a registry entry in `notes/notes.js`, a validated push to `origin/main`, and Xiaohongshu copy.

## 1. Sources & Official Figures
- **Ground truth only**: Resolve exact title, arXiv ID/version, org/venue, and date. Fetch full text from `https://arxiv.org/html/<id>` (fallback: PDF/LaTeX) into the scratch directory (never commit scratch text). Never invent mechanisms, equations, symbols, or metrics.
- **Diagrams (`images/<slug>/`)**: Prefer self-contained `.svg` (valid `viewBox`, zero external `<image>` / non-`#` `href`, zero `<foreignObject>`); if a LaTeXML SVG contains `<foreignObject>`, crop from the official arXiv PDF via `pymupdf` (`show_pdf_page` + `get_svg_image(text_as_path=1)`) or export 300-DPI `.png`. Downsample PNGs wider than 2400px to ~2000px.
- **Figure markup & caption**: Wrap every image in `<figure class="paper-fig"><div class="fig-canvas"><img ... loading="lazy" /></div><figcaption>...</figcaption></figure>` (use `.fig-narrow` for narrow diagrams). Format captions as `<strong>Paper Fig. X</strong>：全图宏观导览` — put the **whole-figure spatial walkthrough** (colored regions / left-to-right / top-to-bottom module map) right inside `<figcaption>` so prose skips figure recap. Never write `点击放大` or `arXiv` IDs in captions.

## 2. Note Structure (`notes/<slug>.html`)
Copy the skeleton from [html-template.md](./references/html-template.md) and keep `<article class="prose">` flat for `export-shots.js` (never hand-write navbar/footer). Follow this **exact order**:

1. **Title (`<h1 class="note-title">`)**: Convert only the user's explicit `**keyword**` spans to `<span class="title-em">`; if none given, keep plain or emphasize at most one core term.
2. **Lead paragraph**: One concise paragraph (paradigm context → what these papers tackle). Name at most **2–3 orgs + “等”**; no empty hype, no `.lead-meta`, no `.paper-chip` grids. Optional: 1 overview figure below.
3. **`一、横向对比`** (`id="comparison"`): Include **ONLY** two subsections:
   - `（1）N 篇论文的共同相同点` (`<ul>`)
   - `（2）分组相同点：按架构/演进范式划分为 X 大流派` (`.group-grid`, default 3 compact groups; order `二、逐篇精读` by group)
   - **Pure abstraction — stop at what is shared**: State **only** high-level common problems, constraints, or paradigm shifts. **NEVER** tack on parenthetical/list enumerations of how individual papers differ (ban `（A、B 或 C）`, `构造、对齐或绕开`, `拿 X、Y、Z 或 W`, `要么……要么……`). Leave paper-specific mechanisms to `二、逐篇精读`.
   - **NEVER add** `b. 不同点`, comparison tables, or benchmark tables.
4. **`二、逐篇精读`** (`id="deep-dive"`): Exact per-paper sequence:
   1. `<h3 id="<paper>" data-toc-text="k. PaperName">k. PaperName</h3>`
   2. Single-row `<div class="paper-meta">` containing `<span class="paper-fulltitle">Full English Title</span>` followed inline by **only 2 `.meta-pill`s** (`Org · Venue` and clickable `arXiv` link — no 3rd keyword/summary tag).
   3. **`Motivation：` strip** (`.motive-box`, always English `Motivation：`).
   4. **`Insight：` strip — STRICTLY OPTIONAL (omit by default)**: Add a second `.motive-box` (`Insight：`, `-8px` top margin) **ONLY** when the paper authors explicitly highlight a genuine conceptual/empirical insight. Never recap the method pipeline, stack module names, or cite metrics; omit and go straight to `<figure>` otherwise.
   5. Official `<figure class="paper-fig">` (no `模型结构` heading before it, no `.flow-strip` below it).
   6. **Architecture prose**: Split into **2–4 native `<h4>` subsections** by module/stage (TOC ignores `<h4>`). Cover **only the main pictured backbone + 1–2 headline innovations**; skip figure spatial recap (already in `<figcaption>`) and cut deep unpictured sub-modules in long reports.
5. **STOP after the last paper** — never add a `三、总结 / 选型速记` section.

## 3. Writing & Math Style
- **Clean hierarchy, zero card clutter**: Never use `.part-card`, `.block-parts`, `.takeaway-box`, bordered boxes, dividers, or filler labels (`对照原图`, `a.`/`b.`). Use `<p>` for transitions, `<ol>` for steps, `<ul>` for parallel items. Inside `Motivation：` (or optional `Insight：`), use `<ol>` for 2+ parallel points — never inline `①②③`.
- **One topic per short block**: Start a new `<p>` when switching components, stages, or angles. Keep `<p>` / `<li>` concise (≤ ~220 visible chars); promote display `$$...$$` out of tall `<li>` into sibling `<p>` + `$$...$$`. Drop peripheral tricks and benchmark/A/B dumps.
- **Define before using**: Introduce every key matrix, variable, and mapping *before* its display equation and explain its intuition right after. Before stating a conclusion or trade-off about a mechanism, first explain *why* it exists and *what* options were compared.
- **Plain engineer Chinese & consistent terms**: Explain as a senior ML engineer to a teammate — lead with intuition + a concrete example, then parenthetical English terms; gloss domain shorthand on first mention (e.g., SIM retrieval). Keep standard ML English terms untranslated (`embedding`, `beam search`, `token`, `logit`, `KV Cache` — never `嵌入` / `嵌入器` / `束搜索`). Pick **one** Chinese term per concept across a paper and ban awkward calques (e.g., avoid `欠规格请求规范化`, `残差批次`, `失败资产化`, `带理由微调`).
- **KaTeX math rules**:
  - Standard LaTeX only (`$...$` / `$$...$$`); zero legacy tags (`<i>`, `<b>`, `<sub>`, `<sup>`, `.frac`, `.cases`); write `\lt` / `\gt` instead of raw `<` / `>` inside LaTeX.
  - Multi-step equations **MUST** use `\begin{aligned} ... \\[6pt] ... \end{aligned}` (never `, \qquad` on one line) and be referenced as “上式第一行 / 第二行”.
  - **Real computation only**: Skip pseudo-formulas wrapping Agent flowcharts, set updates, or plain weighted checklists — explain those in plain Chinese.

## 4. Register, Validate & Publish
1. **Register in `notes/notes.js`**: Prepend `{ title, titleHtml?, file: "<slug>.html", createdAt: "YYYY-MM-DD HH:mm", keywords }`.
2. **Validate** (Windows PowerShell 5.1: use `;` + `$LASTEXITCODE`, `@' ... '@ | python -`, `npm.cmd` — never `&&`/`||` or `<< 'EOF'`):
   - `node --check notes/notes.js`
   - Run the strict KaTeX + forbidden-markup script from [html-template.md](./references/html-template.md) (0 KaTeX errors, 0 unclosed `$`/`$$`, 0 legacy tags, 0 raw `**`/backticks, 0 raw `<`/`>` in math).
   - Run Python `HTMLParser` + regex hygiene check: balanced tags (ignore void tags in `handle_endtag`), zero forbidden strings (`part-card`, `block-parts`, `flow-strip`, `takeaway-box`, `zoom-hint`, `点击放大`, `对照原图`, `<p><strong>模型结构</strong></p>`, `①②③④⑤`, `arXiv` in `<figcaption>`), 1 `Motivation：` per paper (+ optional author-grounded `Insight：`), all `<img src>` exist on disk with **0 orphan images** in `images/<slug>/`, and no bloated `<p>`/`<li>` (> ~220–240 visible chars).
3. **Commit & push safely**: Explicitly run `git add notes/<slug>.html notes/notes.js images/<slug>` (**NEVER** `git add -A` or `git add .`), commit, and `git push origin main`.

## 5. Xiaohongshu Copy
After confirming the commit and live URL (`https://gaojiachang.github.io/notes/<slug>.html`), output **strictly**:
1. **Title**: Exact plain-text blog title (`notes.js` `title` — no alternatives).
2. **Body**: Verbatim plain-text lead `<p>` (strip HTML tags — no rewritten summary, bullet lists, or call-to-actions).
3. **Tags**: 8–10 targeted `#hashtags` on the last line.

No posting tips, extra commentary, or bare external URLs inside the copy.
