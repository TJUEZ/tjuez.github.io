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

## 同步到知乎 / CSDN

博客是唯一源头。`scripts/syndicate.ts` 把文章转换成两边都能识别的 Markdown（去掉主题专用语法、链接改成绝对地址、文末加原文链接），再通过 [Wechatsync](https://github.com/wechatsync/Wechatsync) 用本机 Chrome 的登录态存成**草稿**。

一次性准备：Chrome 安装 [文章同步助手](https://www.wechatsync.com/#install) 扩展，并在 Chrome 里登录知乎和 CSDN。

```bash
pnpm sync:status                        # 哪些文章还没同步、哪些同步后改过
pnpm sync:publish algo-graph            # 存为知乎 + CSDN 草稿
pnpm sync:publish algo-graph -p csdn    # 只同步某个平台
pnpm sync:export algo-graph             # 只导出到 syndicate/，手动粘贴
```

然后到两边检查草稿、设置标签 / 原创声明并发布，最后提交 `syndicate.json`（同步记录）。只在本机运行，不要放进 CI。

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
