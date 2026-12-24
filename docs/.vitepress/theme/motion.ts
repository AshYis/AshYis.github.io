/**
 * 博客客户端动效（性能优化版）
 * - 只在浏览器执行，SSR 构建阶段不访问 window / document
 * - 尊重 prefers-reduced-motion，自动降级为静态呈现
 * - 不使用 innerHTML，不发起任何网络请求
 * - 性能约束：~30fps、无全屏 blur/混合模式、mousemove 只更新目标值，
 *   缓动与绘制都在单帧 rAF 中完成
 */

type Cleanup = () => void

const REDUCE_QUERY = '(prefers-reduced-motion: reduce)'

function prefersReduced(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(REDUCE_QUERY).matches
}

function listen(target: EventTarget, type: string, fn: EventListenerOrEventListenerObject, opts?: any): Cleanup {
  target.addEventListener(type, fn, opts)
  return () => target.removeEventListener(type, fn, opts)
}

let cleanups: Cleanup[] = []
let canvasReady = false
let canvasRaf = 0
let canvasRunning = false
let blobsReady = false

function disposeMotion(): void {
  cleanups.splice(0).forEach((fn) => {
    try { fn() } catch (_) { /* 忽略卸载时的清理异常 */ }
  })
}

/* ---------- 1. 伪 3D 背景：透视星野 + 地面网格（单例，跨路由复用，约 30fps） ---------- */
function ensureCanvas(): void {
  if (canvasReady || prefersReduced() || typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.className = 'motion-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) { canvas.remove(); return }
  canvasReady = true

  type Star = { x: number; y: number; z: number; r: number; a: number }
  const DEPTH = 1400          // 纵深范围
  const FOCAL = 560           // 焦距：越小透视越夸张
  const SPEED = 120           // 每秒推进的 z 深度，约 12 秒穿越一次
  let w = 0, h = 0, cx = 0, cy = 0
  let stars: Star[] = []
  let last = 420              // 让首帧 dt 计算更平稳
  let gridShift = 0
  // 鼠标视差：当前值向目标值缓动，范围 -1..1
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }

  const rand = (a: number, b: number) => a + Math.random() * (b - a)

  const spawn = (z: number): Star => ({
    x: rand(-w * .62, w * .62),
    y: rand(-h * .58, h * .58),
    z,
    r: rand(.7, 2.4),
    a: rand(.25, .7)
  })

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    w = window.innerWidth; h = window.innerHeight
    cx = w / 2; cy = h * .46
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr)
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px'
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const count = Math.max(36, Math.min(96, Math.round(w * h / 16000)))
    stars = []
    for (let i = 0; i < count; i++) stars.push(spawn(rand(0, DEPTH)))
  }

  const move = (e: MouseEvent) => {
    pointer.tx = (e.clientX / Math.max(1, w)) * 2 - 1
    pointer.ty = (e.clientY / Math.max(1, h)) * 2 - 1
  }

  // 伪 3D 地面：消失点在画面中下方；横线近疏远密并向观察者滚动，纵线从消失点向底部辐射
  const drawFloor = (horizon: number) => {
    const bottom = h + 4
    const rows = 13
    const cols = 15
    const span = Math.max(w, 1000)
    const step = span / cols
    const shift = gridShift % 1

    ctx.lineWidth = 1
    for (let i = 0; i < rows; i++) {
      const f = (i + shift) / rows          // 0 = 远处，1 = 近处
      const d = f * f * f                    // 远处压缩、近处拉开，模拟透视
      const y = horizon + (bottom - horizon) * d
      ctx.strokeStyle = 'rgba(126,152,255,' + (.04 + .15 * d).toFixed(3) + ')'
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke()
    }

    const grad = ctx.createLinearGradient(0, horizon, 0, bottom)
    grad.addColorStop(0, 'rgba(126,152,255,0)')
    grad.addColorStop(.4, 'rgba(126,152,255,.05)')
    grad.addColorStop(1, 'rgba(126,152,255,.14)')
    ctx.strokeStyle = grad
    const px = pointer.x * 22
    for (let j = -cols; j <= cols; j++) {
      const bx = cx + px + j * step
      ctx.beginPath(); ctx.moveTo(cx + px * .3, horizon); ctx.lineTo(bx, bottom); ctx.stroke()
    }
  }

  const frame = (ts: number) => {
    if (!canvasRunning) return
    canvasRaf = requestAnimationFrame(frame)
    if (ts - last < 32) return             // 限帧，降低持续 GPU/CPU 占用
    const dt = Math.min(64, ts - last) / 1000
    last = ts

    pointer.x += (pointer.tx - pointer.x) * .05
    pointer.y += (pointer.ty - pointer.y) * .05

    ctx.clearRect(0, 0, w, h)

    const horizon = cy + h * .08
    drawFloor(horizon)

    // 地平线微光
    const glow = ctx.createLinearGradient(0, horizon - 90, 0, horizon + 30)
    glow.addColorStop(0, 'rgba(120,140,255,0)')
    glow.addColorStop(.75, 'rgba(120,140,255,.045)')
    glow.addColorStop(1, 'rgba(120,140,255,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, horizon - 90, w, 120)

    gridShift += dt * .38

    // 3D 星点：z 向相机推进，透视投影 k = FOCAL / (FOCAL + z)
    const parX = pointer.x * 90
    const parY = pointer.y * 60
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i]
      s.z -= SPEED * dt
      if (s.z <= 4) {
        const ns = spawn(DEPTH)
        s.x = ns.x; s.y = ns.y; s.z = DEPTH; s.r = ns.r; s.a = ns.a
      }
      const k = FOCAL / (FOCAL + s.z)
      const px = cx + (s.x + parX) * k
      const py = cy + (s.y + parY) * k
      if (px < -24 || px > w + 24 || py < -24 || py > h + 24) continue
      const alpha = Math.min(.8, s.a * k * 1.4)
      const radius = Math.max(.4, s.r * k * 1.5)
      ctx.beginPath(); ctx.arc(px, py, radius, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(150,184,255,' + alpha.toFixed(3) + ')'
      ctx.fill()
    }
  }

  const start = () => {
    if (canvasRunning || document.hidden) return
    canvasRunning = true
    canvasRaf = requestAnimationFrame(frame)
  }
  const stop = () => { canvasRunning = false; cancelAnimationFrame(canvasRaf) }
  const onVisibility = () => { if (document.hidden) stop(); else start() }

  resize()
  listen(window, 'resize', resize)
  listen(window, 'mousemove', move as EventListener, { passive: true })
  listen(document, 'visibilitychange', onVisibility)
  start()
}

/* ---------- 1.5 静态氛围光斑（不监听鼠标、不做视差） ---------- */
function ensureLiquidBlobs(): void {
  if (blobsReady || prefersReduced() || typeof document === 'undefined') return
  const wrap = document.createElement('div')
  wrap.className = 'liquid-blobs'
  wrap.setAttribute('aria-hidden', 'true')
  ;['a', 'b', 'c'].forEach((k) => {
    const blob = document.createElement('div')
    blob.className = 'liquid-blob ' + k
    wrap.appendChild(blob)
  })
  document.body.appendChild(wrap)
  blobsReady = true
}

/* ---------- 2. 文档页入场动画（正文块 + 页脚） ----------
   首页 Hero / 特性卡片用纯 CSS 关键帧（见 style.css），不走这里 */
function mountReveal(): void {
  if (document.querySelector('.VPHome')) return
  const nodes: HTMLElement[] = []
  const doc = document.querySelector('.vp-doc') as HTMLElement | null
  if (doc) {
    // 新版 VitePress 会把完整正文包在一层 <div> 里，此时取内层直接子块逐个入场
    const only = doc.children.length === 1 ? (doc.firstElementChild as HTMLElement | null) : null
    const scope = only && only.tagName === 'DIV' ? only : doc
    const blocks = Array.prototype.slice.call(scope.children) as HTMLElement[]
    for (let i = 0; i < blocks.length; i++) nodes.push(blocks[i])
  }
  const footer = document.querySelector('.VPFooter') as HTMLElement | null
  if (footer) nodes.push(footer)
  if (!nodes.length) return
  if (prefersReduced() || typeof IntersectionObserver === 'undefined') {
    nodes.forEach((n) => n.classList.add('is-visible'))
    return
  }
  nodes.forEach((n, i) => {
    n.classList.add('reveal')
    n.style.setProperty('--reveal-delay', ((i % 6) * 46) + 'ms')
  })
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        ;(e.target as HTMLElement).classList.add('is-visible')
        io.unobserve(e.target)
      }
    })
  }, { threshold: .1, rootMargin: '0px 0px -4% 0px' })
  nodes.forEach((n) => io.observe(n))
  cleanups.push(() => io.disconnect())
}

/* ---------- 3. 阅读进度条 + 回到顶部 ---------- */
function mountProgress(): void {
  const bar = document.createElement('div')
  bar.className = 'motion-progress'
  bar.setAttribute('aria-hidden', 'true')
  const fill = document.createElement('div')
  fill.className = 'motion-progress-fill'
  bar.appendChild(fill)
  document.body.appendChild(bar)

  const top = document.createElement('button')
  top.className = 'motion-backtop'
  top.type = 'button'
  top.setAttribute('aria-label', '回到顶部')
  top.textContent = '↑'
  document.body.appendChild(top)

  let ticking = false
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
    fill.style.transform = 'scaleX(' + p + ')'
    top.classList.toggle('is-visible', window.scrollY > 320)
    ticking = false
  }
  const onScroll = () => {
    if (ticking) return
    ticking = true
    requestAnimationFrame(update)
  }
  const onTop = () => window.scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' })

  cleanups.push(listen(window, 'scroll', onScroll as EventListener, { passive: true }))
  cleanups.push(listen(top, 'click', onTop as EventListener))
  update()
  cleanups.push(() => { bar.remove(); top.remove() })
}

/* ---------- 4. 卡片 3D 倾斜（缓存 rect + rAF 节流） ---------- */
function mountTilt(): void {
  if (prefersReduced()) return
  const cards = Array.prototype.slice.call(document.querySelectorAll('.VPFeature')) as HTMLElement[]
  cards.forEach((card) => {
    let rect: DOMRect | null = null
    let ticking = false
    let lx = 0, ly = 0
    const enter = () => { rect = card.getBoundingClientRect() }
    const move = (e: MouseEvent) => {
      if (window.innerWidth < 720 || !rect) return
      lx = e.clientX; ly = e.clientY
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const r = rect as DOMRect
        const x = (lx - r.left) / r.width - .5
        const y = (ly - r.top) / r.height - .5
        card.style.setProperty('--tilt-x', (-y * 7).toFixed(2) + 'deg')
        card.style.setProperty('--tilt-y', (x * 7).toFixed(2) + 'deg')
        card.style.setProperty('--glow-x', ((x + .5) * 100).toFixed(1) + '%')
        card.style.setProperty('--glow-y', ((y + .5) * 100).toFixed(1) + '%')
        ticking = false
      })
    }
    const leave = () => {
      card.style.setProperty('--tilt-x', '0deg')
      card.style.setProperty('--tilt-y', '0deg')
      rect = null
    }
    cleanups.push(listen(card, 'mouseenter', enter as EventListener))
    cleanups.push(listen(card, 'mousemove', move as EventListener, { passive: true }))
    cleanups.push(listen(card, 'mouseleave', leave as EventListener))
  })
}

/* ---------- 5. Hero 打字机 ---------- */
function mountTypewriter(): void {
  if (prefersReduced()) return
  const el = document.querySelector('.VPHero .tagline') as HTMLElement | null
  if (!el) return
  const original = el.getAttribute('data-motion-text') || el.textContent || ''
  if (!original) return
  el.setAttribute('data-motion-text', original)
  el.classList.add('motion-typing')
  el.textContent = ''
  let i = 0
  let timer = 0
  const tick = () => {
    if (!el.isConnected) return
    i += 1
    el.textContent = original.slice(0, i)
    if (i < original.length) {
      timer = window.setTimeout(tick, 52)
    } else {
      el.classList.remove('motion-typing')
      el.classList.add('motion-typed')
    }
  }
  timer = window.setTimeout(tick, 320)
  cleanups.push(() => window.clearTimeout(timer))
}

/* ---------- 入口：每次客户端路由切换后重新挂载 ---------- */
export function initMotion(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  disposeMotion()
  const root = document.documentElement
  root.classList.add('motion-ready')
  root.classList.toggle('motion-off', prefersReduced())
  ensureCanvas()
  ensureLiquidBlobs()
  mountProgress()
  mountReveal()
  mountTilt()
  mountTypewriter()
}