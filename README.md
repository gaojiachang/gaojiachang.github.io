# gaojiachang.github.io

零依赖、纯静态 HTML 个人主页与论文阅读笔记（无构建步骤、无 `node_modules`、无 Ruby/Docker）。

## 本地快速预览

- **最简单**：直接**双击 `index.html`**（或任意 `notes/*.html`）即可在浏览器中查看。
- **推荐（支持站内全文搜索）**：在项目根目录启动任意静态服务：
  ```powershell
  python -m http.server 8000
  ```
  浏览器打开 `http://localhost:8000`（或用 VS Code 的 **Live Server** 插件右键预览）。

## 目录结构

| 路径 | 作用 |
| :--- | :--- |
| `index.html` | 首页（`about`） |
| `notes/index.html` | 笔记列表页（自动从 `notes/notes.js` 渲染） |
| `notes/notes.js` | **笔记清单**（新增一篇只需加一行） |
| `notes/*.html` | AI 生成的 HTML 论文笔记 |
| `images/` | 本地配图（正文用 `../images/xxx.png` 引用） |
| `assets/style.css` | 极简样式与白天/夜晚 2 态主题变量 |
| `assets/app.js` | 共享顶栏、明暗切换、搜索弹窗、自动目录、图片点击放大 |
| `.github/workflows/deploy.yml` | 推送 `main` 后约 10 秒同步到 `gh-pages` 分支 |

## 发布一篇 AI 生成的 HTML 笔记

1. 把 HTML 文件放到 `notes/` 下（例如 `notes/scaling-laws.html`），支持两种形式：
   - **融入全站风格**：复制 `notes/unified-modeling.html`，把 AI 生成的正文 HTML 放进 `<article class="prose">...</article>`，自动拥有统一顶栏、白天/夜晚切换、代码复制、图片点击放大，以及 ≥ 2 个 `<h2>`/`<h3>` 时的左侧跟随目录。
   - **完全独立页面**：直接保存 AI 生成的完整 `<!doctype html>...</html>`，自定义 CSS/SVG/交互图表零冲突。
2. 在 `notes/notes.js` 中加一条：
   ```js
   window.NOTES = [
     { title: "新专题标题", file: "scaling-laws.html" },
     { title: "统一序列建模和特征交互", file: "unified-modeling.html" },
   ];
   ```
3. 本地刷新确认无误后 `git add .` → `git commit` → `git push`，约 10 秒上线。
