# tjuez.github.io

TJUEZ 的博客 · https://tjuez.github.io

基于 [Astro](https://astro.build) 与 [Firefly](https://github.com/CuteLeaf/Firefly) 主题。push 到 `main` 后由 GitHub Actions 构建并部署到 GitHub Pages。

## 写文章

```bash
pnpm install
pnpm new-post my-post     # 生成 src/content/posts/my-post.md
pnpm dev                  # http://localhost:4321 实时预览
```

Front matter 常用字段：`title`、`published`、`description`、`tags`、`category`、`series` / `seriesOrder`、`draft`。

## 配置

站点信息、侧边栏、字体、评论、统计等都在 `src/config/`。文章排版的自定义样式在 `src/styles/markdown.css` 末尾（`TJUEZ:` 注释处）。

## 升级主题

```bash
git remote add upstream https://github.com/CuteLeaf/Firefly.git   # 只需一次
git fetch upstream && git merge upstream/master
pnpm install && pnpm build
```

依赖由 Dependabot 每周检查并开 PR。

旧版 Jekyll 站点保存在 `legacy-jekyll` 分支。
