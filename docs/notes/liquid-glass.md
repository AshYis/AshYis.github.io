---
title: 液态玻璃：CSS 视觉笔记
date: 2026-12-24
tags: [CSS, 设计, 前端]
---

# 液态玻璃：CSS 视觉笔记

> 本站主题用的就是这套思路：一层半透明介质、一层模糊、一层高光边缘，再让背景的光从下面透上来。

## 四个必要层

液态玻璃（Liquid Glass / Glassmorphism）不是"把背景调透明"这么简单，它至少由四层叠出来：

1. **介质层**：半透明白或深色 `background`，让背后的颜色能透过来；
2. **折射层**：`backdrop-filter: blur() saturate()`，把背后的光晕揉开；
3. **边缘层**：1px 亮边框 + `inset` 高光，模拟光线在曲面边缘的汇集；
4. **环境层**：页面底部缓慢流动的彩色光斑，玻璃才有东西可"透"。

```css
:root {
  --glass-bg: rgba(255, 255, 255, .07);
  --glass-border: rgba(255, 255, 255, .18);
  --glass-sheen: rgba(255, 255, 255, .38);
  --glass-blur: 22px;
  --glass-radius: 20px;
}

.glass {
  background: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(160%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(160%);
  border: 1px solid var(--glass-border);
  border-radius: var(--glass-radius);
  box-shadow:
    inset 0 1px 0 var(--glass-sheen),
    inset 0 -1px 0 rgba(0, 0, 0, .22),
    0 16px 44px rgba(0, 0, 0, .36);
}
```

## 统一比好看更重要

如果每个组件各写一套透明度、圆角、模糊值，页面会显得"每块玻璃不一样厚"。做法是把数值收进变量，再让所有容器共享同一段声明：

```css
:is(.VPNavBar, .VPSidebar, .VPFeature, .VPButton,
    .VPFooter, .VPButton, .motion-backtop) {
  background: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(160%);
  border: 1px solid var(--glass-border);
  border-radius: var(--glass-radius);
}
```

改主题时只动 `--glass-*` 一组变量，顶栏、侧栏、卡片、按钮、弹层会一起变。

## 高光要跟着光走

静态高光容易显得像塑料。把鼠标位置写进 CSS 变量，让高光和光斑跟着指针轻微移动，玻璃就有了"液态"的感觉：

```js
requestAnimationFrame(() => {
  document.documentElement.style.setProperty('--pointer-x', e.clientX + 'px')
  document.documentElement.style.setProperty('--pointer-y', e.clientY + 'px')
})
```

```css
body {
  background:
    radial-gradient(700px 500px at var(--pointer-x) var(--pointer-y),
      rgba(130, 110, 255, .22), transparent 60%),
    #0a0f1f;
}
```

::: warning 性能与可读性
`backdrop-filter` 对大面积、多层嵌套的元素开销明显，尽量只用在真正需要"透"的容器上；正文区保持较高对比度，不要让文字压在强光斑上。另外一定要给 `prefers-reduced-motion` 留降级分支。
:::

## 本站的落地清单

| 部位 | 处理方式 |
| --- | --- |
| 顶栏 / 侧栏 / 本地导航 | 共享玻璃变量 + 模糊 |
| 首页特性卡片 | 玻璃 + 3D 倾斜 + 跟随光斑 |
| 按钮 / 回到顶部 | 玻璃 + 上浮 + 边框变亮 |
| 代码块 / 表格 / 引用 | 圆角与内高光统一 |
| 背景 | 漂移动画的光斑 + 粒子画布 |

## 小结

液态玻璃的关键是**一致的物理规则**：同一套透明度、模糊、圆角和高光方向，配上会流动的背景。变量化之后，风格统一是结构上的结果，不需要逐块手工对齐。
