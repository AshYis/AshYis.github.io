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
│   │   └── config.mts      # 站点配置（标题、导航、侧边栏、base 等）
│   ├── notes/
│   │   └── hello.md        # 第一篇笔记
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

## 部署到 GitHub

- 仓库名：`AshYis/My-Info`，线上访问地址：`https://ashyis.github.io/My-Info/`
- 仓库 Settings → Pages → Source 选择 **GitHub Actions**。
- `config.mts` 中的 `base: '/My-Info/'` 必须与仓库名保持一致，否则样式和资源会 404。
