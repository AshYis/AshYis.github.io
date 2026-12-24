import { defineConfig } from 'vitepress'

// https://vitepress.dev/reference/site-config
export default defineConfig({
  lang: 'zh-CN',
  title: 'AshYis 的博客',
  description: '记录学习笔记、项目实践与成长思考',
  // 用户站点仓库 AshYis.github.io，发布在根路径，base 用 /
  base: '/',
  // 强制深色并隐藏明暗切换：保证 html 带 .dark，Shiki 才会用亮色 token（代码可读）
  appearance: 'force-dark',
  head: [
    ['meta', { name: 'theme-color', content: '#0a0f1f' }],
    ['meta', { name: 'color-scheme', content: 'dark' }]
  ],
  // 本地受限环境下不清空输出目录，直接覆盖构建产物（CI 全新 checkout 不受影响）
  vite: {
    build: { emptyOutDir: false }
  },
  themeConfig: {
    search: { provider: 'local' },
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    nav: [
      { text: '首页', link: '/' },
      { text: '笔记', link: '/notes/hello' },
      { text: '备赛', link: '/notes/testing-plan' },
      { text: '关于', link: '/about' }
    ],
    sidebar: {
      '/notes/': [
        {
          text: '起步',
          items: [
            { text: '我的第一篇博客', link: '/notes/hello' },
            { text: '备赛路线图', link: '/notes/testing-plan' }
          ]
        },
        {
          text: '建站笔记',
          items: [
            { text: '用 VitePress 搭博客', link: '/notes/vitepress-guide' },
            { text: '液态玻璃视觉笔记', link: '/notes/liquid-glass' }
          ]
        },
        {
          text: '测试竞赛 A / B / C',
          items: [
            { text: 'A 接口测试', link: '/notes/api-testing' },
            { text: 'B UI 自动化', link: '/notes/ui-automation' },
            { text: 'C 白盒测试', link: '/notes/white-box-testing' }
          ]
        }
      ],
      '/about': [
        {
          text: '关于',
          items: [
            { text: '关于我', link: '/about' },
            { text: '回到首页', link: '/' }
          ]
        }
      ]
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/AshYis' }
    ],
    footer: {
      message: '基于 VitePress + GitHub Pages 构建',
      copyright: '© 2026 AshYis'
    }
  }
})
