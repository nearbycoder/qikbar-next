import { $ } from '../dom'
import { calm, isDark, layer, mix } from './stage'

interface Spark { x: number; y: number; vx: number; vy: number; life: number; full: number; size: number; color: string; to?: [number, number] }

/** Points along the edges of a text, around its middle. */
async function points(text: string, wide: number) {
  await document.fonts.load('200px Title', text).catch(() => {})
  const canvas = document.createElement('canvas')
  const [w, h] = [420, 170]
  Object.assign(canvas, { width: w, height: h })
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.font = '150px Title, monospace'
  ctx.textAlign = 'center'
  ctx.letterSpacing = '10px'
  ctx.fillText(text, w / 2, 150)
  const { data } = ctx.getImageData(0, 0, w, h)
  const solid = (x: number, y: number) => data[(y * w + x) * 4 + 3]! > 100
  const found: [number, number][] = []
  for (let y = 4; y < h - 4; y += 3) for (let x = 4; x < w - 4; x += 3)
    if (solid(x, y) && !(solid(x - 5, y) && solid(x + 5, y) && solid(x, y - 5) && solid(x, y + 5))) found.push([((x - w / 2) / w) * wide, ((y - h / 2) / w) * wide])
  return found
}

/** Drawn with a brush: sparks leave strokes on the paper, and the strokes fade. */
export async function burst(year: number) {
  const still = calm()
  // Where nothing hides it: on the landing page that is beside and below the bar.
  const bar = $('#bar')?.getBoundingClientRect()
  const beside = bar && bar.left > innerWidth * 0.35
  const [midX, midY] = beside ? [bar.left / 2 / innerWidth, Math.min(0.72, Math.max(0.3, (bar.bottom + 10) / innerHeight))] : [0.5, 0.4]
  const digits = await points(String(year), beside ? Math.min(bar.left * 0.8, 480) : Math.min(innerWidth * 0.8, 560))
  const sparks: Spark[] = []
  const shells: { at: number; x: number; y: number; from: number; big: number; last?: boolean; done?: boolean }[] = [
    { at: 0.2, x: 0.24, y: 0.36, from: 0.32, big: 0.9 },
    { at: 1.1, x: 0.8, y: 0.26, from: 0.72, big: 1.1 },
    { at: 2, x: 0.56, y: 0.2, from: 0.52, big: 0.8 },
    { at: 2.9, x: 0.14, y: 0.24, from: 0.2, big: 0.8 },
    { at: 3.5, x: midX, y: midY, from: midX, big: 1.1, last: true },
  ]
  const RISE = 0.9
  const night = isDark()
  let scale = 1
  const view = layer({
    under: true,
    style: { opacity: still ? '0' : night ? '.9' : '.85' },
    draw(time, step) {
      scale = fit()
      const [w, h] = [innerWidth, innerHeight]
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      if (still) {
        if (sparks.length) return
        sparks.push({} as Spark)
        ctx.lineCap = 'round'
        for (const shell of shells) if (!shell.last) flower(shell.x * w, shell.y * h, Math.min(w, h) * 0.2 * shell.big)
        ctx.fillStyle = red
        for (const [x, y] of digits) dot(midX * w + x, midY * h + y, 1.7)
        canvas.animate({ opacity: [0, 0.85, 0.85, 0] }, { duration: 7000, fill: 'forwards' }).finished.then(() => view.end(), () => {})
        return
      }
      // What is there gets paler, not gone at once.
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = `rgb(0 0 0 / ${Math.min(1, step * (time > 9 ? 3.4 : 1.7))})`
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'source-over'
      ctx.lineCap = 'round'
      for (const shell of shells) {
        const t = (time - shell.at) / RISE
        if (t < 0 || shell.done) continue
        const up = (n: number) => 1 - (1 - Math.min(1, n)) ** 2
        const place = (n: number): [number, number] => [mix(shell.from, shell.x, up(n)) * w + Math.sin(n * 9) * 3 * (1 - n), mix(1.02, shell.y, up(n)) * h]
        stroke(place(Math.max(0, t - step / RISE)), place(t), 2.6 * (1.15 - Math.min(1, t)), black)
        if (t >= 1) shell.done = true, open(shell.x * w, shell.y * h, Math.min(w, h * 1.1) * shell.big, shell.last)
      }
      for (let i = sparks.length; i--; ) {
        const s = sparks[i]!
        const old: [number, number] = [s.x, s.y]
        s.life -= step
        if (s.life < 0) { sparks.splice(i, 1); continue }
        const left = s.life / s.full
        if (s.to) {
          // These know where to go, and stay there a while.
          const pull = 1 - Math.exp(-step * mix(1.2, 7, Math.min(1, (1 - left) * 4)))
          s.x += (s.to[0] - s.x) * pull
          s.y += (s.to[1] - s.y) * pull
          stroke(old, [s.x + Math.random() * 0.8, s.y + Math.random() * 0.8], s.size * Math.min(1, left * 4), s.color)
          continue
        }
        const drag = Math.exp(-step * 2.3)
        s.vx *= drag
        s.vy = s.vy * drag + 62 * step
        s.x += s.vx * step
        s.y += s.vy * step
        stroke(old, [s.x, s.y], s.size * left ** 0.7, s.color)
      }
      return time > 12.5 ? false : undefined
    },
  })
  const { canvas, color, fit } = view
  const ctx = canvas.getContext('2d')!
  const css = (name: string) => `rgb(${color(name).join(' ')})`
  const [red, black, dim] = [css('--red'), css('--ink'), css('--dim')] as const
  const dot = (x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }
  const stroke = (a: [number, number], b: [number, number], width: number, style: string) => {
    if (width < 0.1) return
    ctx.lineWidth = width
    ctx.strokeStyle = style
    ctx.beginPath()
    ctx.moveTo(...a)
    ctx.lineTo(...b)
    ctx.stroke()
  }
  const flower = (x: number, y: number, r: number) => {
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * 6.283, long = r * (0.7 + 0.3 * Math.random()), bend = long * long * 0.0009
      ctx.strokeStyle = i % 3 ? red : black
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.moveTo(x + Math.cos(a) * r * 0.16, y + Math.sin(a) * r * 0.16)
      ctx.quadraticCurveTo(x + Math.cos(a) * long * 0.7, y + Math.sin(a) * long * 0.7, x + Math.cos(a) * long, y + Math.sin(a) * long + bend)
      ctx.stroke()
    }
  }
  const open = (x: number, y: number, r: number, last?: boolean) => {
    // Three rings, like the chrysanthemums on old prints.
    for (const [n, speed, tone, size] of [[72, 1, red, 2.2], [48, 0.68, last ? dim : black, 1.8], [26, 0.36, red, 2.4]] as const)
      for (let i = 0; i < n; i++) {
        const a = ((i + Math.random() * 0.5) / n) * 6.283
        const v = r * 0.62 * speed * (0.9 + 0.2 * Math.random())
        const full = 1.5 + Math.random() * 0.9
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: full, full, size, color: tone })
      }
    if (last) for (const to of digits) {
      const full = 5.6 + Math.random()
      sparks.push({ x, y, vx: 0, vy: 0, life: full, full, size: 2.3, color: red, to: [x + to[0], y + to[1]] })
    }
  }
}

/** The next one, or the one that has just begun. */
export const year = (now = new Date()) => now.getFullYear() + +(now.getMonth() > 5)
