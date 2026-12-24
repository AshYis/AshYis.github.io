import DefaultTheme from 'vitepress/theme'
import './style.css'
import { initMotion } from './motion'

// 扩展 VitePress 默认主题，仅注入视觉样式与客户端动效，不改文章内容
export default {
  extends: DefaultTheme,
  enhanceApp({ router }: { router: any }) {
    if (typeof window === 'undefined') return

    // 1) 首屏渲染前先挂一次：给根节点加 motion-ready、正文块标记为待入场，避免先整页可见再闪一下
    initMotion()

    // 2) Vue 水合/挂载完成后校准一次，补上被 hydration patch 冲掉的类
    const rebind = () => window.setTimeout(initMotion, 0)
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', rebind, { once: true })
    } else {
      rebind()
    }

    // 3) VitePress 客户端路由切换后 DOM 重建，需要重新挂载动效
    if (typeof router.onAfterRouteChanged === 'function') {
      router.onAfterRouteChanged(() => {
        window.setTimeout(initMotion, 80)
      })
    }
  }
}