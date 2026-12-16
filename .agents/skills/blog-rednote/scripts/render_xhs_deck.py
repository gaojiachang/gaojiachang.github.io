#!/usr/bin/env python3
"""Render a 3:4 high-DPI (2160x2880) Xiaohongshu carousel PNG deck from a JSON spec.

Usage:
    python render_xhs_deck.py <deck.json> <output_dir> [--img-dir <images_dir>]
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ALLOWED_HTML_TAGS = {"strong", "span", "br", "em", "code", "b"}
UNESCAPED_TAG_RE = re.compile(r"<(/?)([A-Za-z][A-Za-z0-9_-]*)(\s[^>]*)?>")


def find_browser() -> str:
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        shutil.which("google-chrome") or "",
        shutil.which("chromium") or "",
        shutil.which("chromium-browser") or "",
    ]
    for path in candidates:
        if path and os.path.exists(path):
            return path
    raise RuntimeError("Could not locate Chrome or Edge executable for headless rendering.")


def check_unescaped_tokens(obj, path="root", errors=None):
    if errors is None:
        errors = []
    if isinstance(obj, dict):
        for k, v in obj.items():
            check_unescaped_tokens(v, f"{path}.{k}", errors)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            check_unescaped_tokens(v, f"{path}[{i}]", errors)
    elif isinstance(obj, str):
        for m in UNESCAPED_TAG_RE.finditer(obj):
            tag = m.group(2).lower()
            if tag not in ALLOWED_HTML_TAGS:
                errors.append(f"{path}: unescaped token <{m.group(1)}{m.group(2)}> (use &lt;...&gt;)")
    return errors


def resolve_img_uri(name: str, img_dir: Path | None) -> str:
    p = Path(name)
    if not p.is_absolute():
        if img_dir is None:
            raise FileNotFoundError(f"Relative image '{name}' requires --img-dir")
        p = (img_dir / name).resolve()
    if not p.exists():
        raise FileNotFoundError(f"Missing image file: {p}")
    return p.as_uri()


BASE_CSS = """
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  width: 1080px;
  height: 1440px;
  overflow: hidden;
  background: #ffffff;
  color: #18181b;
  font-family: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

:root {
  --accent: #5b3df5;
  --accent-soft: #f3f0ff;
  --accent-border: #d8ccff;
  --teal: #0d9488;
  --teal-soft: #eefcf9;
  --teal-border: #99e6da;
  --blue: #2563eb;
  --blue-soft: #eff6ff;
  --blue-border: #bfdbfe;
  --ink: #18181b;
  --ink-2: #3f3f46;
  --muted: #71717a;
  --line: #e4e4e7;
  --surface: #f8f9fc;
}

.card {
  width: 1080px;
  height: 1440px;
  padding: 46px 56px 40px;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  position: relative;
}

.card.theme-purple {
  --theme: var(--accent);
  --theme-soft: var(--accent-soft);
  --theme-border: var(--accent-border);
}

.card.theme-teal {
  --theme: var(--teal);
  --theme-soft: var(--teal-soft);
  --theme-border: var(--teal-border);
}

.card.theme-blue {
  --theme: var(--blue);
  --theme-soft: var(--blue-soft);
  --theme-border: var(--blue-border);
}

.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
  flex-shrink: 0;
}

.stream-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 16px;
  border-radius: 999px;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--theme);
  background: var(--theme-soft);
  border: 1.5px solid var(--theme-border);
}

.stream-badge .dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--theme);
}

.page-num {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 21px;
  font-weight: 700;
  color: #a1a1aa;
  letter-spacing: 0.06em;
}

.paper-head {
  margin-bottom: 18px;
  flex-shrink: 0;
}

.paper-title {
  font-size: 46px;
  font-weight: 800;
  line-height: 1.18;
  color: var(--ink);
  letter-spacing: -0.02em;
}

.paper-title .idx {
  color: var(--theme);
  margin-right: 6px;
}

.meta-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 14px;
  border-radius: 999px;
  font-size: 19px;
  font-weight: 600;
  background: var(--surface);
  color: var(--ink-2);
  border: 1px solid var(--line);
}

.pill.venue {
  background: var(--theme-soft);
  color: var(--theme);
  border-color: var(--theme-border);
  font-weight: 700;
}

.pill.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 18px;
  color: var(--muted);
}

.tagline {
  margin-top: 12px;
  font-size: 24px;
  font-weight: 600;
  color: var(--ink-2);
  line-height: 1.45;
}

.fig-box {
  background: #ffffff;
  border: 1.5px solid var(--line);
  border-radius: 16px;
  padding: 16px 18px 14px;
  margin-bottom: 18px;
  box-shadow: 0 4px 18px rgba(15, 23, 42, 0.045);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.fig-box img {
  width: 100%;
  max-height: 430px;
  object-fit: contain;
  display: block;
}

.fig-box.dual {
  gap: 12px;
  padding: 14px 18px 12px;
}

.fig-divider {
  width: 100%;
  height: 1px;
  background: #eceef2;
}

.fig-cap {
  width: 100%;
  margin-top: 10px;
  font-size: 17px;
  color: var(--muted);
  text-align: left;
  line-height: 1.4;
}

.motive {
  background: var(--theme-soft);
  border-left: 5px solid var(--theme);
  border-radius: 0 12px 12px 0;
  padding: 14px 18px;
  margin-bottom: 18px;
  font-size: 22px;
  line-height: 1.52;
  color: var(--ink-2);
  flex-shrink: 0;
}

.motive strong {
  color: var(--theme);
  font-weight: 800;
}

.steps {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
}

.step-item {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  background: var(--surface);
  border: 1px solid #eceef3;
  border-radius: 13px;
  padding: 14px 18px;
}

.step-num {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: var(--theme);
  color: #ffffff;
  font-size: 18px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
}

.step-body {
  font-size: 22.5px;
  line-height: 1.52;
  color: var(--ink-2);
}

.step-body strong {
  color: var(--ink);
  font-weight: 800;
}

.code-chip {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.88em;
  background: #ececf4;
  color: #27272a;
  padding: 1px 7px;
  border-radius: 6px;
  font-weight: 700;
}

.note-strip {
  margin-top: 12px;
  padding: 11px 16px;
  border-radius: 10px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  font-size: 19.5px;
  line-height: 1.48;
  color: #78350f;
  flex-shrink: 0;
}

.note-strip strong {
  color: #92400e;
}

.footer {
  margin-top: auto;
  padding-top: 16px;
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 18px;
  color: var(--muted);
  flex-shrink: 0;
}

.footer strong {
  color: var(--ink-2);
  font-weight: 700;
}
"""

COVER_CSS = """
.cover-card {
  padding: 46px 46px 32px;
  background: linear-gradient(180deg, #faf9ff 0%, #ffffff 28%, #ffffff 100%);
}

.cover-h1 {
  font-size: 84px;
  font-weight: 900;
  line-height: 1.12;
  letter-spacing: -0.028em;
  color: #111114;
  margin-bottom: 12px;
}

.cover-h1 .em {
  color: var(--accent);
}

.cover-sub {
  font-size: 32px;
  font-weight: 700;
  color: #3f3f46;
  line-height: 1.32;
  margin-bottom: 22px;
}

/* Single-hero cover route bar */
.route-bar {
  display: grid;
  align-items: stretch;
  gap: 14px;
  margin-bottom: 22px;
}

.route-bar.cols-2 {
  grid-template-columns: 1fr 34px 1fr;
  gap: 0;
  align-items: center;
}

.route-bar.cols-3 {
  grid-template-columns: repeat(3, 1fr);
}

.route-box {
  padding: 20px 22px;
  border-radius: 15px;
  border: 2px solid;
}

.route-box.t-purple { background: var(--accent-soft); border-color: var(--accent-border); }
.route-box.t-teal   { background: var(--teal-soft);   border-color: var(--teal-border); }
.route-box.t-blue   { background: var(--blue-soft);   border-color: var(--blue-border); }

.route-label {
  font-size: 23px;
  font-weight: 800;
  margin-bottom: 6px;
  white-space: nowrap;
}

.route-box.t-purple .route-label { color: var(--accent); }
.route-box.t-teal   .route-label { color: var(--teal); }
.route-box.t-blue   .route-label { color: var(--blue); }

.route-models {
  font-size: 19px;
  font-weight: 600;
  color: #3f3f46;
  line-height: 1.4;
}

.route-desc {
  margin-top: 6px;
  font-size: 17.5px;
  color: #52525b;
  line-height: 1.42;
}

.route-arrow {
  text-align: center;
  font-size: 32px;
  font-weight: 900;
  color: #a1a1aa;
}

/* Single-hero stage */
.hero-stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 18px;
  min-height: 0;
}

.hero-frame {
  width: 100%;
  flex: 1;
  min-height: 0;
  background: #ffffff;
  border: 2px solid #e4e4e7;
  border-radius: 20px;
  padding: 20px 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10px 30px rgba(91, 61, 245, 0.075);
}

.hero-frame img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

.hero-takeaway {
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-left: 5px solid var(--accent);
  border-radius: 0 14px 14px 0;
  padding: 16px 22px;
  font-size: 22px;
  font-weight: 600;
  color: var(--ink-2);
  line-height: 1.48;
  flex-shrink: 0;
}

.hero-takeaway strong {
  color: var(--accent);
  font-weight: 800;
}

/* Dual-panel contrasting cover (fills 3:4 vertically with zero blank void) */
.dual-panels {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.hero-panel {
  flex: 1;
  min-height: 0;
  background: #ffffff;
  border: 2px solid;
  border-radius: 18px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.055);
}

.hero-panel.t-purple { border-color: var(--accent-border); }
.hero-panel.t-teal   { border-color: var(--teal-border); }
.hero-panel.t-blue   { border-color: var(--blue-border); }

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 20px;
  flex-shrink: 0;
}

.hero-panel.t-purple .panel-head { background: var(--accent-soft); border-bottom: 1.5px solid var(--accent-border); }
.hero-panel.t-teal   .panel-head { background: var(--teal-soft);   border-bottom: 1.5px solid var(--teal-border); }
.hero-panel.t-blue   .panel-head { background: var(--blue-soft);   border-bottom: 1.5px solid var(--blue-border); }

.panel-label {
  font-size: 23px;
  font-weight: 800;
  white-space: nowrap;
}

.hero-panel.t-purple .panel-label { color: var(--accent); }
.hero-panel.t-teal   .panel-label { color: var(--teal); }
.hero-panel.t-blue   .panel-label { color: var(--blue); }

.panel-models {
  font-size: 18px;
  font-weight: 600;
  color: #52525b;
  white-space: nowrap;
}

.panel-body {
  flex: 1;
  min-height: 0;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
}

.panel-body img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

.panel-bridge {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 10px 0;
  flex-shrink: 0;
}

.bridge-pill {
  padding: 5px 18px;
  border-radius: 999px;
  background: #f4f4f6;
  border: 1px solid #e4e4e7;
  font-size: 19px;
  font-weight: 700;
  color: #3f3f46;
}

.cover-foot {
  margin-top: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
}

.cover-fig-note {
  font-size: 16.5px;
  color: #a1a1aa;
  font-weight: 600;
}

.blog-corner {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 7px;
  background: #f4f4f6;
  border: 1px solid #e4e4e7;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 15.5px;
  font-weight: 700;
  color: #52525b;
  letter-spacing: 0.01em;
}

.blog-corner .b-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}
"""

OVERVIEW_CSS = """
.ov-title {
  font-size: 43px;
  font-weight: 900;
  color: var(--ink);
  letter-spacing: -0.02em;
  margin-bottom: 18px;
}

.ov-title span { color: var(--accent); }

.paradigm-grid {
  display: grid;
  gap: 14px;
  margin-bottom: 18px;
}

.paradigm-grid.cols-2 { grid-template-columns: repeat(2, 1fr); }
.paradigm-grid.cols-3 { grid-template-columns: repeat(3, 1fr); }

.p-card {
  border-radius: 14px;
  padding: 15px 18px;
  border: 1.5px solid;
}

.p-card.t-purple { background: var(--accent-soft); border-color: var(--accent-border); border-top: 5px solid var(--accent); }
.p-card.t-teal   { background: var(--teal-soft);   border-color: var(--teal-border);   border-top: 5px solid var(--teal); }
.p-card.t-blue   { background: var(--blue-soft);   border-color: var(--blue-border);   border-top: 5px solid var(--blue); }

.p-card h3 {
  font-size: 21.5px;
  font-weight: 800;
  margin-bottom: 6px;
}

.p-card.t-purple h3 { color: var(--accent); }
.p-card.t-teal   h3 { color: var(--teal); }
.p-card.t-blue   h3 { color: var(--blue); }

.p-card p {
  font-size: 18.5px;
  line-height: 1.48;
  color: var(--ink-2);
}

.matrix-wrap {
  border: 1.5px solid var(--line);
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 18px;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
}

table.matrix {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

table.matrix thead th {
  background: #18181b;
  color: #ffffff;
  font-size: 19px;
  font-weight: 700;
  text-align: left;
  padding: 13px 14px;
}

table.matrix tbody tr {
  border-bottom: 1px solid #eceef2;
}

table.matrix tbody tr:last-child { border-bottom: 0; }
table.matrix tbody tr:nth-child(even) { background: #fafafc; }

table.matrix tbody td {
  padding: 13.5px 14px;
  font-size: 19px;
  line-height: 1.42;
  color: var(--ink-2);
  vertical-align: middle;
}

.m-name {
  font-weight: 800;
  color: var(--ink);
  font-size: 20px;
  display: block;
}

.m-org {
  font-size: 16px;
  color: var(--muted);
  font-weight: 600;
  margin-top: 2px;
  display: block;
  white-space: nowrap;
}

.m-tag {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 7px;
  font-size: 16.5px;
  font-weight: 700;
  white-space: nowrap;
}

.m-tag.t-purple { background: var(--accent-soft); color: var(--accent); }
.m-tag.t-teal   { background: var(--teal-soft);   color: var(--teal); }
.m-tag.t-blue   { background: var(--blue-soft);   color: var(--blue); }

.common-box {
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-radius: 14px;
  padding: 18px 22px;
}

.common-title {
  font-size: 22px;
  font-weight: 800;
  color: var(--ink);
  margin-bottom: 10px;
}

.common-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 20px;
}

.common-item {
  font-size: 19px;
  line-height: 1.48;
  color: var(--ink-2);
}

.common-item strong {
  color: var(--accent);
  font-weight: 800;
}
"""

OUTRO_CSS = """
.outro-card {
  padding: 54px 56px 46px;
  background: linear-gradient(155deg, #111322 0%, #191d36 52%, #131628 100%);
  color: #f4f4f5;
}

.outro-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 30px;
}

.outro-badge {
  padding: 8px 18px;
  border-radius: 999px;
  background: rgba(124, 92, 255, 0.2);
  border: 1.5px solid rgba(167, 139, 250, 0.45);
  color: #c4b5fd;
  font-size: 20px;
  font-weight: 700;
}

.outro-page {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 21px;
  font-weight: 700;
  color: #71717a;
}

.outro-h2 {
  font-size: 54px;
  font-weight: 900;
  line-height: 1.22;
  color: #ffffff;
  margin-bottom: 32px;
  letter-spacing: -0.02em;
}

.outro-h2 span { color: #a78bfa; }

.evo-track {
  display: grid;
  grid-template-columns: 1fr 34px 1fr 34px 1fr;
  align-items: stretch;
  margin-bottom: 36px;
}

.evo-track.no-arrows {
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}

.evo-node {
  background: rgba(255, 255, 255, 0.06);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  border-radius: 15px;
  padding: 20px 18px;
}

.evo-node.highlight {
  background: rgba(20, 184, 166, 0.14);
  border-color: rgba(45, 212, 191, 0.45);
}

.evo-step {
  font-size: 17px;
  font-weight: 800;
  color: #a78bfa;
  margin-bottom: 6px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.evo-node.highlight .evo-step { color: #5eead4; }

.evo-main {
  font-size: 24px;
  font-weight: 800;
  color: #ffffff;
  margin-bottom: 6px;
}

.evo-sub {
  font-size: 18px;
  color: #a1a1aa;
  line-height: 1.42;
}

.evo-arr {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  font-weight: 900;
  color: #71717a;
}

.takeaways {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin-bottom: 30px;
}

.tk-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.13);
  border-left: 6px solid #8b5cf6;
  border-radius: 0 16px 16px 0;
  padding: 26px 30px;
}

.tk-card.t-teal { border-left-color: #2dd4bf; }
.tk-card.t-blue { border-left-color: #60a5fa; }

.tk-head {
  font-size: 30px;
  font-weight: 800;
  color: #ffffff;
  margin-bottom: 12px;
}

.tk-body {
  font-size: 25px;
  line-height: 1.62;
  color: #d4d4d8;
}

.debate-box {
  background: rgba(250, 204, 21, 0.1);
  border: 1.5px solid rgba(250, 204, 21, 0.35);
  border-radius: 15px;
  padding: 24px 28px;
  margin-bottom: 26px;
  font-size: 24px;
  font-weight: 700;
  color: #fef08a;
  line-height: 1.55;
  flex-shrink: 0;
}

.debate-box span {
  color: #ffffff;
  font-weight: 600;
}

.outro-foot {
  padding-top: 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 18px;
  color: #a1a1aa;
  flex-shrink: 0;
}

.outro-blog-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(167, 139, 250, 0.35);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 17.5px;
  font-weight: 700;
  color: #e4e4e7;
}

.outro-blog-pill .o-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #a78bfa;
}
"""


def wrap_doc(title: str, extra_css: str, body: str) -> str:
    return (
        "<!doctype html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"utf-8\" />\n"
        f"<title>{title}</title>\n<style>\n{BASE_CSS}\n{extra_css}\n</style>\n</head>\n"
        f"<body>\n{body}\n</body>\n</html>\n"
    )


def render_cover(deck: dict, img_dir: Path | None) -> str:
    c = deck["cover"]
    blog_home = deck.get("blog_home", "gaojiachang.github.io")
    fig_note = c.get("hero_note", "")

    if c.get("hero_panels"):
        panels = c["hero_panels"]
        bridge = c.get("panel_bridge", "↓")
        panel_parts = []
        for idx, p in enumerate(panels):
            uri = resolve_img_uri(p["image"], img_dir)
            flex_val = p.get("flex", 1)
            panel_parts.append(
                f"""    <div class="hero-panel t-{p.get('theme', 'purple')}" style="flex: {flex_val};">
      <div class="panel-head">
        <span class="panel-label">{p['label']}</span>
        <span class="panel-models">{p.get('models', '')}</span>
      </div>
      <div class="panel-body">
        <img src="{uri}" alt="{p['label']}" />
      </div>
    </div>"""
            )
            if idx < len(panels) - 1:
                panel_parts.append(
                    f'    <div class="panel-bridge"><span class="bridge-pill">{bridge}</span></div>'
                )
        main_html = '  <div class="dual-panels">\n' + "\n".join(panel_parts) + "\n  </div>"
    else:
        routes = c.get("routes", [])
        route_html = ""
        if len(routes) == 2:
            d0 = f'<div class="route-desc">{routes[0]["desc"]}</div>' if routes[0].get("desc") else ""
            d1 = f'<div class="route-desc">{routes[1]["desc"]}</div>' if routes[1].get("desc") else ""
            route_html = f"""  <div class="route-bar cols-2">
    <div class="route-box t-{routes[0].get('theme', 'purple')}">
      <div class="route-label">{routes[0]['label']}</div>
      <div class="route-models">{routes[0]['models']}</div>{d0}
    </div>
    <div class="route-arrow">→</div>
    <div class="route-box t-{routes[1].get('theme', 'teal')}">
      <div class="route-label">{routes[1]['label']}</div>
      <div class="route-models">{routes[1]['models']}</div>{d1}
    </div>
  </div>"""
        elif len(routes) >= 3:
            boxes = "\n".join(
                f"""    <div class="route-box t-{r.get('theme', 'purple')}">
      <div class="route-label">{r['label']}</div>
      <div class="route-models">{r['models']}</div>{f'<div class="route-desc">{r["desc"]}</div>' if r.get("desc") else ''}
    </div>"""
                for r in routes
            )
            route_html = f'  <div class="route-bar cols-3">\n{boxes}\n  </div>'

        hero_uri = resolve_img_uri(c["hero_image"], img_dir)
        takeaway_html = (
            f'    <div class="hero-takeaway">{c["hero_takeaway_html"]}</div>\n'
            if c.get("hero_takeaway_html")
            else ""
        )
        main_html = f"""{route_html}
  <div class="hero-stage">
    <div class="hero-frame">
      <img src="{hero_uri}" alt="Hero Architecture" />
    </div>
{takeaway_html}  </div>"""

    return wrap_doc(
        "01 Cover",
        COVER_CSS,
        f"""<div class="card cover-card">
  <h1 class="cover-h1">{c['title_html']}</h1>
  <div class="cover-sub">{c['subtitle']}</div>
{main_html}
  <div class="cover-foot">
    <span class="cover-fig-note">{fig_note}</span>
    <span class="blog-corner"><span class="b-dot"></span>{blog_home}</span>
  </div>
</div>""",
    )


def render_overview(deck: dict, total_pages: int) -> str:
    ov = deck["overview"]
    author = deck.get("author", "@与忘")
    cols_cls = "cols-2" if len(ov["paradigms"]) <= 2 else "cols-3"
    p_cards = "\n".join(
        f"""    <div class="p-card t-{p.get('theme', 'purple')}">
      <h3>{p['title']}</h3>
      <p>{p['desc']}</p>
    </div>"""
        for p in ov["paradigms"]
    )
    widths = ov.get("table_widths", ["25%", "20%", "19%", "36%"])
    headers = "\n".join(
        f'          <th style="width: {w};">{h}</th>'
        for h, w in zip(ov["table_headers"], widths)
    )
    rows_html = "\n".join(
        f"""        <tr>
          <td><span class="m-name">{r['name']}</span><span class="m-org">{r['org']}</span></td>
          <td><span class="m-tag t-{r.get('tag_theme', 'purple')}">{r['tag']}</span></td>
          <td>{r['col3']}</td>
          <td>{r['col4']}</td>
        </tr>"""
        for r in ov["rows"]
    )
    commons_html = "\n".join(
        f'      <div class="common-item"><strong>{cm["lead"]}</strong>：{cm["text"]}</div>'
        for cm in ov["commons"]
    )
    return wrap_doc(
        "02 Overview",
        OVERVIEW_CSS,
        f"""<div class="card theme-purple">
  <div class="top-bar">
    <span class="stream-badge"><span class="dot"></span>{ov.get('badge', '一图速查 · 横向全景对比')}</span>
    <span class="page-num">02 / {total_pages:02d}</span>
  </div>
  <h2 class="ov-title">{ov['title_html']}</h2>
  <div class="paradigm-grid {cols_cls}">
{p_cards}
  </div>
  <div class="matrix-wrap">
    <table class="matrix">
      <thead><tr>
{headers}
      </tr></thead>
      <tbody>
{rows_html}
      </tbody>
    </table>
  </div>
  <div class="common-box">
    <div class="common-title">{ov['common_title']}</div>
    <div class="common-grid">
{commons_html}
    </div>
  </div>
  <div class="footer">
    <span><strong>{author}</strong> · 搜广推论文精读（建议先收藏对照）</span>
    <span>左滑逐篇拆解架构图 →</span>
  </div>
</div>""",
    )


def render_paper(
    deck: dict, paper: dict, page_idx: int, total_pages: int, is_last_paper: bool, img_dir: Path | None
) -> str:
    author = deck.get("author", "@与忘")
    series = deck.get("series_footer", "搜广推论文精读")
    theme = paper.get("theme", "purple")
    imgs = paper.get("images") or ([paper["image"]] if "image" in paper else [])
    if len(imgs) == 2:
        h1, h2 = paper.get("dual_heights", [215, 285])
        fig_inner = (
            f'    <img src="{resolve_img_uri(imgs[0], img_dir)}" style="max-height:{h1}px;" alt="" />\n'
            '    <div class="fig-divider"></div>\n'
            f'    <img src="{resolve_img_uri(imgs[1], img_dir)}" style="max-height:{h2}px;" alt="" />'
        )
        fig_cls = "fig-box dual"
    else:
        mh = paper.get("fig_max_height", 430)
        fig_inner = f'    <img src="{resolve_img_uri(imgs[0], img_dir)}" style="max-height:{mh}px;" alt="" />'
        fig_cls = "fig-box"

    steps_html = "\n".join(
        f"""    <div class="step-item">
      <span class="step-num">{i}</span>
      <div class="step-body"><strong>{st['head']}</strong>：{st['body']}</div>
    </div>"""
        for i, st in enumerate(paper["steps"], 1)
    )
    note_html = f'  <div class="note-strip">{paper["note_strip"]}</div>' if paper.get("note_strip") else ""
    footer_right = "左滑看核心总结与博客直达 →" if is_last_paper else "完整公式版见主页博客 · 左滑下一篇 →"
    return wrap_doc(
        f"{page_idx:02d} {paper['title']}",
        "",
        f"""<div class="card theme-{theme}">
  <div class="top-bar">
    <span class="stream-badge"><span class="dot"></span>{paper['stream_label']}</span>
    <span class="page-num">{page_idx:02d} / {total_pages:02d}</span>
  </div>
  <div class="paper-head">
    <h2 class="paper-title"><span class="idx">{paper['idx']}.</span>{paper['title']}</h2>
    <div class="meta-row">
      <span class="pill venue">{paper['venue']}</span>
      <span class="pill mono">{paper['arxiv']}</span>
    </div>
    <div class="tagline">{paper['tagline']}</div>
  </div>
  <div class="{fig_cls}">
{fig_inner}
    <div class="fig-cap">{paper['fig_caption']}</div>
  </div>
  <div class="motive"><strong>Motivation：</strong>{paper['motive']}</div>
  <div class="steps">
{steps_html}
  </div>
{note_html}
  <div class="footer">
    <span><strong>{author}</strong> · {series}</span>
    <span>{footer_right}</span>
  </div>
</div>""",
    )


def render_outro(deck: dict, total_pages: int) -> str:
    o = deck["outro"]
    author = deck.get("author", "@与忘")
    blog_home = deck.get("blog_home", o.get("blog_home", "gaojiachang.github.io"))
    phases = o["phases"]
    show_arrows = o.get("phase_arrows", True)
    if show_arrows:
        parts = []
        for idx, ph in enumerate(phases):
            hi = " highlight" if ph.get("highlight") else ""
            parts.append(
                f"""    <div class="evo-node{hi}">
      <div class="evo-step">{ph['step']}</div>
      <div class="evo-main">{ph['main']}</div>
      <div class="evo-sub">{ph['sub']}</div>
    </div>"""
            )
            if idx < len(phases) - 1:
                parts.append('    <div class="evo-arr">→</div>')
        evo_html = f'  <div class="evo-track">\n' + "\n".join(parts) + "\n  </div>"
    else:
        parts = [
            f"""    <div class="evo-node{' highlight' if ph.get('highlight') else ''}">
      <div class="evo-step">{ph['step']}</div>
      <div class="evo-main">{ph['main']}</div>
      <div class="evo-sub">{ph['sub']}</div>
    </div>"""
            for ph in phases
        ]
        evo_html = '  <div class="evo-track no-arrows">\n' + "\n".join(parts) + "\n  </div>"

    tks = "\n".join(
        f"""    <div class="tk-card t-{tk.get('theme', 'purple')}">
      <div class="tk-head">{tk['head']}</div>
      <div class="tk-body">{tk['body']}</div>
    </div>"""
        for tk in o["takeaways"]
    )
    return wrap_doc(
        f"{total_pages:02d} Outro",
        OUTRO_CSS,
        f"""<div class="card outro-card">
  <div class="outro-top">
    <span class="outro-badge">{o.get('badge', '核心复盘 · 演进判断')}</span>
    <span class="outro-page">{total_pages:02d} / {total_pages:02d}</span>
  </div>
  <h2 class="outro-h2">{o['title_html']}</h2>
{evo_html}
  <div class="takeaways">
{tks}
  </div>
  <div class="debate-box">
    评论区聊聊：<span>{o['debate_prompt']}</span>
  </div>
  <div class="outro-foot">
    <span>{author} · 完整网页笔记（含公式与原图）见主页博客</span>
    <span class="outro-blog-pill"><span class="o-dot"></span>{blog_home}</span>
  </div>
</div>""",
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Render 3:4 Retina Xiaohongshu carousel PNGs.")
    parser.add_argument("deck_json", type=Path, help="Path to JSON deck specification")
    parser.add_argument("output_dir", type=Path, help="Directory to write exported PNGs")
    parser.add_argument("--img-dir", type=Path, default=None, help="Base directory for relative image names")
    args = parser.parse_args()

    deck = json.loads(args.deck_json.read_text(encoding="utf-8"))
    unescaped = check_unescaped_tokens(deck)
    if unescaped:
        print("ERROR: Unescaped angle-bracket tokens found in JSON:", file=sys.stderr)
        for err in unescaped:
            print("  -", err, file=sys.stderr)
        return 1

    browser = find_browser()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    html_dir = args.output_dir / "_html"
    html_dir.mkdir(parents=True, exist_ok=True)

    papers = deck["papers"]
    total_pages = len(papers) + 3
    slides: list[tuple[str, str]] = [
        ("01_cover", render_cover(deck, args.img_dir)),
        ("02_overview", render_overview(deck, total_pages)),
    ]
    for i, paper in enumerate(papers):
        page_idx = i + 3
        slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", paper.get("slug", paper["title"])).strip("_").lower()
        slides.append(
            (
                f"{page_idx:02d}_{slug}",
                render_paper(deck, paper, page_idx, total_pages, i == len(papers) - 1, args.img_dir),
            )
        )
    slides.append((f"{total_pages:02d}_outro", render_outro(deck, total_pages)))

    for name, html in slides:
        html_path = html_dir / f"{name}.html"
        png_path = args.output_dir / f"{name}.png"
        html_path.write_text(html, encoding="utf-8")
        cmd = [
            browser,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--force-device-scale-factor=2",
            "--window-size=1080,1440",
            "--virtual-time-budget=2000",
            f"--screenshot={png_path}",
            html_path.resolve().as_uri(),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        if res.returncode != 0 or not png_path.exists():
            print(f"FAIL {name}: rc={res.returncode}\n{res.stderr[:400]}", file=sys.stderr)
            return 1

    try:
        import pymupdf

        print(f"Rendered {len(slides)} cards to {args.output_dir}:")
        for name, _ in slides:
            png_path = args.output_dir / f"{name}.png"
            pix = pymupdf.Pixmap(str(png_path))
            ratio = pix.width / pix.height
            size_kb = png_path.stat().st_size / 1024
            print(f"  {name}.png  {pix.width}x{pix.height}  ratio={ratio:.4f}  {size_kb:.1f} KB")
            if pix.width != 2160 or pix.height != 2880:
                print(f"WARNING: unexpected dimensions for {name}.png", file=sys.stderr)
    except ImportError:
        print(f"Rendered {len(slides)} cards to {args.output_dir} (install pymupdf to verify dimensions).")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
