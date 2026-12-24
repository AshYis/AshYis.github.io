import { defineConfig } from 'vitepress'

// https://vitepress.dev/reference/site-config
export default defineConfig({
  lang: 'zh-CN',
  title: 'AshYis 的博客',
  description: '记录学习笔记、项目实践与成长思考',
  // 仓库名为 My-Info，站点挂在 /My-Info/ 子路径下，首尾斜杠不能省略
  base: '/My-Info/',
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '笔记', link: '/notes/hello' }
    ],
    sidebar: {
      '/notes/': [
        {
          text: '学习笔记',
          items: [
            { text: '第一篇博客', link: '/notes/hello' }
          ]
        }
      ]
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/AshYis' }
    ],
    footer: {
      message: '基于 VitePress + GitHub Pages 构建'
    }
  }
})
