# gaojiachang.github.io

基于极简版 [al-folio](https://github.com/alshedivat/al-folio)（v1.x）搭建的个人主页与论文阅读笔记，推送到 `main` 后由 GitHub Actions 自动构建并发布到 `gh-pages` 分支。

## 目录结构

| 路径 | 作用 |
| :--- | :--- |
| `_pages/about.md` | 首页（`about`，纯英文教育经历） |
| `_pages/blog.md` | 笔记列表页（`notes`，对应 `/blog/`） |
| `_pages/404.md` | 404 跳转页 |
| `_posts/*.md` | 论文阅读笔记（命名 `YYYY-MM-DD-slug.md`） |
| `assets/img/notes/` | 笔记配图（正文用 `/assets/img/notes/xxx.png` 引用） |
| `assets/js/theme.js` | 2 态明暗切换（仅 `light` / `dark`） |
| `_includes/header.liquid` | 精简导航栏（仅放大镜搜索图标，无 `ctrl k`） |
| `_includes/footer.liquid` | 禁用全站页脚 |
| `_config.yml` | 站点配置 |
| `.github/workflows/deploy.yml` | GitHub Actions 自动构建部署 |
| `Gemfile` / `Gemfile.lock` / `purgecss.config.js` | 构建依赖锁定与 CSS 清理（无本地 Ruby 时勿手改 `Gemfile`） |

## 写作提示

- **新增笔记**：在 `_posts/` 下新建 `YYYY-MM-DD-topic.md`：
  ```markdown
  ---
  layout: post
  title: "专题标题"
  date: 2026-12-08 00:00:00 +0800
  related_posts: false
  ---
  ```
- **LaTeX 公式（MathJax 3 + Kramdown）**：行内和块级公式统一使用 `$$ ... $$`。
- **左侧目录（可选）**：在文章 front matter 中添加：
  ```yaml
  toc:
    sidebar: left
  ```
- **配图**：直接放到 `assets/img/notes/<专题名>/`，构建时会自动生成多尺寸 WebP。
