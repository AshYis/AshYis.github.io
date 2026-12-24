# My-Info（个人博客）

基于 [VitePress](https://vitepress.dev/) + GitHub Pages 的个人博客，文章用 Markdown 编写，推送后由 GitHub Actions 自动构建发布。

## 本地开发

```bash
# 安装依赖（首次）
npm install

# 本地预览，默认 http://localhost:5173/My-Info/
npm run docs:dev

# 本地构建，产物在 docs/.vitepress/dist
npm run docs:build

# 本地预览构建产物
npm run docs:preview
```

## 目录结构

```
My-Info/
├── docs/
│   ├── .vitepress/
│   │   ├── config.mts      # 站点配置（标题、导航、侧边栏、base 等）
│   │   └── theme/
│   │       ├── index.ts    # 扩展默认主题，注入样式与客户端动效
│   │       ├── style.css   # 统一液态玻璃设计系统
│   │       └── motion.ts   # JS 动效实现
│   ├── notes/              # 文章（按 sidebar 分组）
│   │   ├── hello.md
│   │   ├── testing-plan.md
│   │   ├── vitepress-guide.md
│   │   ├── liquid-glass.md
│   │   ├── api-testing.md
│   │   ├── ui-automation.md
│   │   └── white-box-testing.md
│   ├── about.md            # 关于我
│   └── index.md            # 首页
├── .github/workflows/
│   └── deploy.yml           # GitHub Actions 自动部署流程
├── .gitignore
└── package.json
```

## 写新文章

1. 在 `docs/notes/` 下新建 `.md` 文件，例如 `docs/notes/second.md`；
2. 在 `docs/.vitepress/config.mts` 的 `sidebar` 中把新文章加入对应分组；
3. 提交并推送到 `main` 分支，Actions 自动部署。

## 内容结构

`config.mts` 的 `sidebar` 按三个分组组织文章，导航对应「首页 / 笔记 / 备赛 / 关于」：

| 分组 | 文章 | 方向 |
| --- | --- | --- |
| 起步 | `hello.md`、`testing-plan.md` | 第一篇博客、备赛路线图 |
| 建站笔记 | `vitepress-guide.md`、`liquid-glass.md` | 搭建流程、视觉实现 |
| 测试竞赛 A / B / C | `api-testing.md`、`ui-automation.md`、`white-box-testing.md` | 接口测试、UI 自动化、白盒测试 |

## 主题与动效

自定义主题位于 `docs/.vitepress/theme/`，视觉统一为**液态玻璃**：

- `style.css`：`--glass-*` 一组 token 统一配色、模糊、圆角、边框与内高光，改主题只需改变量。分两组：小组件（顶栏、按钮、菜单、卡片、目录、搜索框、回到顶部）保留 12px 轻模糊玻璃；文档块（代码块、表格、引用、自定义块）用实色玻璃；侧栏、页脚、窄屏大纲栏回归实底直边。代码块为 `#0b1226` 深底 + Shiki 亮色 token。
- `motion.ts`：Canvas 粒子星空（约 30fps、O(n) 连线）、静态氛围光斑、首页入场（IntersectionObserver，仅 Hero / 卡片，正文立即可见）、阅读进度条、卡片 3D 倾斜（缓存 rect + rAF 节流）、Hero 打字机、回到顶部；客户端路由切换后自动重新挂载。
- `index.ts`：扩展 VitePress 默认主题并注册上述内容。

性能约束：不在 `mousemove` 中改全屏 CSS 变量，不用全屏 `filter: blur` / `mix-blend-mode` / 无限位移动画，避免大面积 `backdrop-filter`。含窄屏适配与 `prefers-reduced-motion` 降级。

`config.mts` 里 `appearance: 'force-dark'` 强制深色并隐藏切换按钮——关键是让 `<html>` 带上 `.dark`，Shiki 才会使用 `--shiki-dark` 亮色 token（否则深色背景下会用浅色 token 导致代码看不清）；`search.provider: 'local'` 开启本地搜索，搜索弹层靠顶部对齐。`vite.build.emptyOutDir: false` 只是为了让受限的本地环境可以重复构建，CI 全新 checkout 不受影响。

生成可离线 / 任意子路径托管的相对路径版本（不改变默认的 `/My-Info/` 部署配置）：

```bash
node node_modules/vitepress/bin/vitepress.js build docs --base "./" --outDir ../blog-lib-dist
```

注意：相对 base 构建时，`notes/` 下所有页面的 `./assets/` 需改成 `../assets/`、`./notes/xxx.html` 改成 `./xxx.html`、`./` 改成 `../`，否则静态托管下资源与站内链接会 404。构建器对所有页面使用同一前缀，这一步需要批量处理。

## 本地部署

相对路径版已部署到 `D:/My-Info/site/`（50 个文件，入口 `index.html`，根路径直达、无需子路径前缀），本地静态服务示例：

```bash
python3 -m http.server 4188 --bind 127.0.0.1 --directory D:/My-Info/site
```

`D:/My-Info/AshYis个人博客.zip` 是同一份产物的打包备份。更新内容后重新构建并覆盖 `site/` 即可，注意清掉旧 hash 的 assets 文件。

## 部署到 GitHub

- 仓库名：`AshYis/AshYis.github.io`，线上访问地址：`https://ashyis.github.io/`
- 仓库 Settings → Pages → Source 选择 **GitHub Actions**。
- 用户站点发布在根路径，`config.mts` 中的 `base: '/'`，否则样式和资源会 404。
