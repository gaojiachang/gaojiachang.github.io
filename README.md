# gaojiachang.github.io

基于精简版 [al-folio](https://github.com/alshedivat/al-folio)（v1.x，`al_folio_core 1.0.15`）搭建的个人学术主页与专题论文阅读笔记站点。

已剔除 Docker、上游测试脚本、示例文章与多余 workflow，推送到 `main` 分支后由 GitHub Actions（`.github/workflows/deploy.yml`）自动构建并发布到 `gh-pages` 分支。

## 首次上线设置（GitHub 仓库后台）

1. **开启 Actions 写权限**：`Settings` → `Actions` → `General` → `Workflow permissions` → 选择 **Read and write permissions** → `Save`。
2. **等待首次构建完成**：在仓库 `Actions` 标签页确认 `Deploy site` 运行成功（约 2～4 分钟），完成后会自动生成 `gh-pages` 分支。
3. **设置 Pages 发布分支**：`Settings` → `Pages` → `Build and deployment` → `Source` 选 **Deploy from a branch** → Branch 选 **`gh-pages`** / **`/(root)`** → `Save`。
4. 访问 `https://gaojiachang.github.io/`。

## 日常维护速查

| 你想改什么 | 修改哪个文件 |
| :--- | :--- |
| 姓名、站点标题、描述、导航/标签展示 | `_config.yml` |
| 个人头像 | 替换 `assets/img/prof_pic.png`（若换 `.jpg`，同步改 `_pages/about.md` 中 `profile.image`） |
| 首页简介、教育经历、实习经历 | `_pages/about.md` |
| 社交链接（GitHub / 邮箱 / Scholar / 微信二维码） | `_data/socials.yml` |
| 完整 CV 页面 | `_data/cv.yml`（如需 PDF 下载按钮，把简历放 `assets/pdf/cv.pdf` 并在 `_pages/cv.md` 取消 `cv_pdf` 注释） |
| 发表论文 / 在投工作 | `_bibliography/papers.bib`（加 `selected = {true}` 会自动出现在首页） |
| 会议徽章颜色 | `_data/venues.yml` |
| 发布新的专题论文阅读笔记 | 复制 `_drafts/paper-roundup-template.md` 到 `_posts/YYYY-MM-DD-topic.md` |
| 笔记配图 | 放入 `assets/img/notes/<专题名>/`，正文用 `/assets/img/notes/<专题名>/xxx.png` 引用 |

## 写作注意事项

- **LaTeX 数学公式（MathJax 3 + Kramdown）**：行内公式与块级公式**统一使用 `$$ ... $$`**（例如行内写 `$$ E = mc^2 $$`，块级单独成段）。
- **Tags / Categories 命名**：请使用**英文 / ASCII slug**（如 `unified-modeling`、`ctr`、`recsys`），避免 Jekyll 默认 `slugify` 过滤器移除中文字符导致标签链接异常。如新增常用标签，可在 `_config.yml` 的 `display_tags` 中同步添加。
- **左侧目录简称**：长标题下方加一行 `{:data-toc-text="简短名称"}` 可让侧边栏目录更整洁。
- **开启评论（可选）**：前往 [giscus.app](https://giscus.app/) 开启仓库 Discussions 后，把 `repo_id` 和 `category_id` 填入 `_config.yml` 的 `giscus:` 段即可。
- **依赖锁定**：如无本地 Ruby 环境，请勿手动修改 `Gemfile`，保持 `Gemfile` 与 `Gemfile.lock` 一致以确保 GitHub Actions 缓存正常构建。
