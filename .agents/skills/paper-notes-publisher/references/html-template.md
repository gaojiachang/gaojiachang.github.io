# Minimal Note HTML Template

Copy this clean skeleton for every new `notes/<slug>.html`. It omits legacy unused classes (`.part-card`, `.flow-strip`, `.takeaway-box`, `.paper-chip`, `.lead-meta`, `.zoom-hint`, hand-rolled math CSS) and works automatically with:
- Shared navbar, sticky left TOC, reading progress bar, `Ctrl+K` full-text search, 2-state light/dark theme, click-to-zoom lightbox (`assets/app.js`)
- Local self-hosted KaTeX 0.19.1 (`assets/katex/`, offline `file://` safe)
- Dynamic ~3:4 screenshot ZIP export button (`导出截图`, `assets/export-shots.js`)

```html
<!doctype html>
<html lang="zh-CN" data-theme="light">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>PLAIN_TITLE | Jiachang Gao</title>
    <link rel="icon" type="image/svg+xml" href="../assets/favicon.svg" />
    <script>
      try {
        if (localStorage.getItem("theme") === "dark") {
          document.documentElement.setAttribute("data-theme", "dark");
        }
      } catch (e) {}
    </script>
    <link rel="stylesheet" href="../assets/katex/katex.min.css" />
    <link rel="stylesheet" href="../assets/style.css" />
    <style>
      .title-em {
        font-weight: 700;
        color: var(--accent);
      }

      /* Taxonomy / group cards */
      .group-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
        margin: 16px 0 22px;
      }

      .group-card {
        padding: 14px 16px;
        border: 1px solid var(--divider);
        border-top: 3px solid var(--accent);
        border-radius: 7px;
        background: var(--bg-subtle);
        font-size: 0.92rem;
        line-height: 1.65;
      }

      .group-card h4 {
        margin: 0 0 6px !important;
        font-size: 0.96rem !important;
        color: var(--text-strong);
      }

      .group-card .members {
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--accent);
        margin-bottom: 6px;
      }

      .group-card p {
        margin: 0;
        font-size: 0.88rem;
        color: var(--text);
      }

      /* Paper header metadata */
      .paper-fulltitle {
        margin: 0 0 14px;
        font-size: 0.9rem;
        font-style: italic;
        color: var(--text-muted);
      }

      .paper-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 10px;
        align-items: center;
        margin: -6px 0 14px;
        font-size: 0.82rem;
        color: var(--text-muted);
      }

      .meta-pill {
        display: inline-flex;
        align-items: center;
        padding: 2px 9px;
        border-radius: 999px;
        border: 1px solid var(--divider);
        background: var(--bg-subtle);
        color: var(--text);
        font-size: 0.78rem;
      }

      .meta-pill a {
        color: var(--accent);
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      }

      /* Motivation & Insight stacked strips */
      .motive-box {
        padding: 12px 16px;
        margin: 12px 0 18px;
        border-left: 3px solid var(--accent);
        background: var(--bg-subtle);
        border-radius: 0 6px 6px 0;
        font-size: 0.95rem;
        line-height: 1.75;
      }

      .motive-box + .motive-box {
        margin-top: -8px;
      }

      .motive-box strong.m-tag {
        color: var(--accent);
        margin-right: 4px;
      }

      .prose .motive-box ol {
        margin: 4px 0 0;
        padding-left: 1.35em;
      }

      .prose .motive-box li {
        margin: 4px 0;
        line-height: 1.72;
      }

      .prose .motive-box li:last-child {
        margin-bottom: 0;
      }

      /* Official figure wrapper (white canvas guarantees dark-mode legibility) */
      .prose figure.paper-fig {
        margin: 18px 0 22px;
        padding: 12px 12px 10px;
        border: 1px solid var(--divider);
        border-radius: 8px;
        background: var(--bg-subtle);
      }

      .prose figure.paper-fig .fig-canvas {
        background: #ffffff;
        border-radius: 5px;
        padding: 12px;
        overflow: hidden;
      }

      .prose figure.paper-fig img {
        margin: 0 auto;
        border: 0;
        border-radius: 2px;
        width: 100%;
        height: auto;
        background: #ffffff;
      }

      .prose figure.paper-fig.fig-narrow img {
        max-width: 560px;
      }

      .prose figure.paper-fig figcaption {
        margin-top: 9px;
        font-size: 0.82rem;
        line-height: 1.55;
        color: var(--text-muted);
        text-align: left;
      }

      .zoom-overlay img {
        padding: 14px;
        background: #ffffff;
      }

      @media (max-width: 720px) {
        .group-grid {
          grid-template-columns: 1fr;
        }
      }
    </style>
  </head>
  <body class="note-page" data-active="notes" data-root="../">
    <main class="note-shell page-container">
      <div>
        <h1 class="note-title">
          前缀<span class="title-em">强调词1</span>与<span class="title-em">强调词2</span>
        </h1>

        <article class="prose">
          <p><!-- 1 concise lead paragraph --></p>

          <!-- Optional overview figure -->

          <h2 id="comparison" data-toc-text="一、横向对比">一、横向对比</h2>

          <h3 id="common-similarities" data-toc-text="共同相同点">（1）N 篇论文的共同相同点</h3>
          <ul>
            <li><strong>要点</strong>：说明。</li>
          </ul>

          <h3 id="group-similarities" data-toc-text="分组相同点">（2）分组相同点：按架构范式划分为 X 大流派</h3>
          <!-- Adjust repeat(X, ...) if X != 3 -->
          <div class="group-grid">
            <div class="group-card">
              <h4>流派一 · 名称</h4>
              <div class="members">PaperA / PaperB</div>
              <p>核心共性说明。</p>
            </div>
          </div>

          <h2 id="deep-dive" data-toc-text="二、逐篇精读">二、逐篇精读</h2>

          <h3 id="paper-a" data-toc-text="1. PaperA">1. PaperA</h3>
          <p class="paper-fulltitle">Full English Title of PaperA</p>
          <div class="paper-meta">
            <span class="meta-pill">Org · Venue</span>
            <span class="meta-pill"><a href="https://arxiv.org/abs/XXXX.XXXXX" target="_blank" rel="noopener">arXiv:XXXX.XXXXXv1</a></span>
            <span class="meta-pill">一句话核心机制</span>
          </div>

          <div class="motive-box">
            <strong class="m-tag">Motivation：</strong>
            单句直接写；若有 2 条以上并列要点改用 <code>&lt;ol&gt;</code>。
          </div>

          <!-- Optional: include Insight ONLY when paper authors explicitly highlight a genuine insight (never recap the method pipeline)
          <div class="motive-box">
            <strong class="m-tag">Insight：</strong>
            作者在论文中明确点出的核心洞见（严禁复述做法步骤或堆砌指标）。
          </div>
          -->

          <figure class="paper-fig">
            <div class="fig-canvas">
              <img src="../images/SLUG/paper_a_arch.svg" alt="PaperA 官方架构图 Figure 2" loading="lazy" />
            </div>
            <figcaption>
              <strong>PaperA Fig. 2</strong>：按区域简明导览全图（左/右或上/下各模块分工），不含 arXiv 编号与“点击放大”。
            </figcaption>
          </figure>

          <h4>它在干嘛？（输入、输出与核心模块）</h4>
          <ul>
            <li><strong>输入 $\mathbf{x}$</strong>：先举具体例子说明输入长什么样。</li>
            <li><strong>输出 $\mathbf{y}$</strong>：说明最终产出什么结果。</li>
            <li>
              <strong>核心改法为什么有效？</strong>
              <ul>
                <li><strong>卡点</strong>：旧做法在这里卡在哪里。</li>
                <li><strong>改法</strong>：先用白话讲清具体改动，再交代映射 $f(\cdot)$ 与 $g(\cdot)$。</li>
                <li><strong>直觉</strong>：一句话点透为什么这么改就通了。</li>
              </ul>
            </li>
          </ul>
          <p>把上述前向过程形式化写出来就是：</p>
          $$\begin{aligned}
          \mathbf{z} &= f(\mathbf{x}) \\[6pt]
          \mathbf{y} &= g(\mathbf{z})
          \end{aligned}$$
        </article>
      </div>
    </main>

    <script src="../assets/katex/katex.min.js"></script>
    <script src="../assets/katex/auto-render.min.js"></script>
    <script src="./notes.js"></script>
    <script src="../assets/app.js"></script>
  </body>
</html>
```

## Strict Validation Snippets (PowerShell 5.1)

```powershell
# 1. Registry JS syntax
node --check notes/notes.js

# 2. Strict KaTeX compile check (replace SLUG)
@'
const fs = require("fs");
const katex = require("./assets/katex/katex.min.js");
const html = fs.readFileSync("notes/SLUG.html", "utf8");
const prose = html.match(/<article class="prose">([\s\S]*?)<\/article>/)[1];
for (const pat of [/class="m"/, /class="eq-box"/, /class="frac"/, /class="cases"/, /<\/?(i|b|sub|sup)\b/, /\*\*/, /`/]) {
  if (pat.test(prose)) throw new Error("Forbidden markup/tag: " + pat);
}
const stripped = prose
  .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, "")
  .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/g, "")
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/<[^>]+>/g, " ");
let i = 0, d = 0, n = 0;
while (i < stripped.length) {
  if (stripped[i] === "$" && stripped[i + 1] === "$") {
    const end = stripped.indexOf("$$", i + 2);
    if (end === -1) throw new Error("Unclosed $$");
    const tex = stripped.slice(i + 2, end).trim();
    if (/[<>]/.test(tex)) throw new Error("Raw angle bracket in display math: " + tex);
    katex.renderToString(tex, { displayMode: true, throwOnError: true, strict: "error" });
    d++; i = end + 2;
  } else if (stripped[i] === "$") {
    const end = stripped.indexOf("$", i + 1);
    if (end === -1) throw new Error("Unclosed $");
    const tex = stripped.slice(i + 1, end);
    if (/[<>]/.test(tex)) throw new Error("Raw angle bracket in inline math: " + tex);
    katex.renderToString(tex, { displayMode: false, throwOnError: true, strict: "error" });
    n++; i = end + 1;
  } else i++;
}
console.log(`KaTeX OK: ${d} display, ${n} inline`);
'@ | node -
```
