---
title: 用 VitePress 搭一个静态博客
date: 2026-12-24
tags: [VitePress, 建站, 前端]
---

# 用 VitePress 搭一个静态博客

> 这个博客本身就是一个可复现的实验：Markdown 写文章，VitePress 生成静态站，GitHub Actions 负责发布。

## 为什么选静态站

个人博客的内容大多"写一次、读很多次"，不需要数据库和登录。静态站把页面提前渲染成 HTML，访问时直接读文件：

| 关注点 | 静态站做法 | 带来的好处 |
| --- | --- | --- |
| 内容 | Markdown 文件 | 可以用任意编辑器写，天然进 Git |
| 构建 | 本地 / CI 一次性生成 | 线上没有运行时依赖 |
| 部署 | 推送静态目录到 Pages | 成本低，回滚就是切版本 |
| 样式 | 覆盖默认主题 CSS 变量 | 不用从零写整套布局 |

## 最小可用结构

```text
My-Info/
├── docs/
│   ├── .vitepress/
│   │   ├── config.mts      # 站点配置
│   │   └── theme/          # 自定义主题（可选）
│   ├── notes/              # 文章
│   └── index.md            # 首页
├── .github/workflows/deploy.yml
└── package.json
```

`package.json` 里只需要三条脚本：

```json
{
  "scripts": {
    "docs:dev": "vitepress dev docs",
    "docs:build": "vitepress build docs",
    "docs:preview": "vitepress preview docs"
  },
  "devDependencies": { "vitepress": "^1.6.4" }
}
```

## base 是最容易踩的坑

部署到 `https://<用户名>.github.io/<仓库名>/` 时，站点挂在子路径下，`config.mts` 必须写：

```ts
export default defineConfig({
  base: '/My-Info/',   // 首尾斜杠都不能省略
  themeConfig: { /* ... */ }
})
```

`base` 写错的表现是所有 CSS / JS / 字体 404，页面只剩裸 HTML。反过来，如果要生成一份能放在任意子目录的离线版本，可以用相对 base 单独构建：

```bash
node node_modules/vitepress/bin/vitepress.js build docs --base "./" --outDir ../dist-relative
```

::: tip 相对 base 的注意点
相对 base 下，子目录页面（例如 `notes/hello.html`）里的资源前缀 `./assets/` 需要改成 `../assets/`，否则静态托管时会 404。这是构建器按同一前缀渲染所有页面导致的。
:::

## 一篇文章的发布链路

1. 在 `docs/notes/` 下新建 `.md`，写上 `title` / `date` frontmatter；
2. 在 `config.mts` 的 `sidebar` 分组里加入链接；
3. `npm run docs:build` 本地确认；
4. 推送到 `main`，Actions 自动构建并部署到 Pages。

## 小结

静态站把"写内容"和"维护服务"分开了：日常只需要关心 Markdown 与配置，样式和动效作为主题文件独立演进。后续想加搜索、目录、页脚，都是配置项而不是新系统。
