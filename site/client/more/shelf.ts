import { calm, ease, layer, mix } from './stage'

type P = [number, number]
const lerp = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
/** Room above and below the line it walks on. */
const UP = 96, DOWN = 26

/** Where the knee is, for a leg between two points. `way` is the side it bends to. */
function knee(a: P, b: P, upper: number, lower: number, way: number): P {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const far = Math.min(Math.hypot(dx, dy), upper + lower - 0.01)
  const turn = Math.acos(Math.max(-1, Math.min(1, (upper * upper + far * far - lower * lower) / (2 * upper * far))))
  const angle = Math.atan2(dy, dx) + turn * way
  return [a[0] + Math.cos(angle) * upper, a[1] + Math.sin(angle) * upper]
}

interface Pose {
  /** 0 on its feet, 1 sitting down. */
  sit: number
  /** Where in a step it is. */
  walk: number
  /** How long the steps are. */
  pace: number
  /** Where it looks, from -1 to 1. */
  look: P
  /** Eyes: 1 open, 0 closed. */
  open: number
  /** How far a front paw reaches down over the edge. */
  reach: number
  time: number
}

function draw(ctx: CanvasRenderingContext2D, ink: string, eye: string, band: string, { sit, walk, pace, look, open, reach, time }: Pose) {
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.strokeStyle = ctx.fillStyle = ink
  const line = (points: P[], from: number, to: number) => {
    // A row of discs: a stroke that gets thinner.
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1]!, points[i]!]
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.7) || 1
      for (let j = 0; j <= n; j++) {
        const p = lerp(a, b, j / n)
        ctx.beginPath()
        ctx.arc(p[0], p[1], mix(from, to, (i - 1 + j / n) / (points.length - 1)), 0, 7)
        ctx.fill()
      }
    }
  }
  const curve = (a: P, b: P, c: P, d: P, n = 14): P[] => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t
    return [0, 1].map((k) => u * u * u * a[k]! + 3 * u * u * t * b[k]! + 3 * u * t * t * c[k]! + t * t * t * d[k]!) as P
  })
  const bob = Math.sin(walk * 12.566) * 1.1 * pace * (1 - sit)
  const breath = Math.sin(time * 2.1) * 0.4
  const hip = lerp([-22, -28 + bob], [-9, -12], sit)
  const chest = lerp([15, -28 - bob * 0.6], [7 + reach * 5, -28 - breath + reach * 5], sit)
  const head = lerp([31, -41 - bob * 0.5], [12 + reach * 8, -50 - breath + reach * 9], sit)

  // Tail
  const wag = Math.sin(time * 1.7), tip = Math.sin(time * 3.1 + 1)
  const root: P = [hip[0] - 7, hip[1] - mix(3, -6, sit)]
  const stand = curve(root, [root[0] - 15, root[1] + 5], [root[0] - 21 + wag * 2, root[1] - 14], [root[0] - 15 + wag * 5, root[1] - 30 + tip * 2])
  const rest = curve(root, [root[0] - 11, 1], [root[0] - 24, -1], [root[0] - 28 - wag * 1.5, -4 - 5 * Math.max(0, tip)])
  line(stand.map((p, i) => lerp(p, rest[i]!, sit)), 3.1, 1.9)

  // Legs: the far ones first.
  const foot = (phase: number, x: number): P => {
    const t = (((walk + phase) % 1) + 1) % 1
    const stance = 0.6
    const reach = 11 * pace
    if (t < stance) return [x + mix(reach, -reach, t / stance), -1.6]
    const s = (t - stance) / (1 - stance)
    return [x + mix(-reach, reach, s * s * (3 - 2 * s)), -1.6 - Math.sin(s * Math.PI) * 6 * pace]
  }
  const leg = (from: P, to: P, upper: number, lower: number, way: number, thick: number) => {
    line([from, knee(from, to, upper, lower, way), to], thick, 2)
    ctx.beginPath()
    ctx.ellipse(to[0] + 1.6, to[1] - 0.2, 3.5, 2.1, 0, 0, 7)
    ctx.fill()
  }
  for (const [side, back, front] of [[2.5, 0.5, 0.75], [-1.5, 0, 0.25]] as const) {
    leg([hip[0] - 1 + side, hip[1] + 3], lerp(foot(back, hip[0] - 2 + side), [hip[0] + 13 + side, -1.6], sit), 14, 15, mix(-1, -1.2, sit), 5.4)
    // The near paw reaches over the edge.
    const paw = side < 0 ? reach : 0
    leg([chest[0] + 1 + side, chest[1] + 5], lerp(lerp(foot(front, chest[0] + 2 + side), [chest[0] + 5 + side, -1.6], sit), [chest[0] + 16, 12 + Math.sin(time * 11) * 3], paw), 13 + paw * 5, 14 + paw * 5, 1, 4.4)
  }

  // Body, haunch and neck
  const middle: P = lerp([(hip[0] + chest[0]) / 2, hip[1] + 1.5], [0, -20], sit)
  line(curve(hip, lerp(hip, middle, 0.8), lerp(chest, middle, 0.8), chest), mix(10, 13, sit), mix(9.6, 8.8, sit))
  if (sit > 0.05) {
    ctx.beginPath()
    ctx.ellipse(hip[0] + 2, hip[1] - 1, 14 * sit, 12.5 * sit, 0.3, 0, 7)
    ctx.fill()
  }
  line([chest, head], 8.6, 7)
  // A red band
  const [a, b] = [lerp(chest, head, 0.5), Math.atan2(head[1] - chest[1], head[0] - chest[0])]
  ctx.strokeStyle = band
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.moveTo(a[0] + Math.sin(b) * 7.2, a[1] - Math.cos(b) * 7.2)
  ctx.quadraticCurveTo(a[0] - Math.cos(b) * 3.5, a[1] - Math.sin(b) * 3.5, a[0] - Math.sin(b) * 7.2, a[1] + Math.cos(b) * 7.2)
  ctx.stroke()

  // Head: it turns to what it looks at.
  const [lx, ly] = look
  ctx.save()
  ctx.translate(head[0], head[1])
  ctx.rotate(lx * 0.08)
  ctx.beginPath()
  ctx.ellipse(0, 0, 11.6, 9.8, 0, 0, 7)
  ctx.fill()
  for (const s of [-1, 1]) {
    const twitch = Math.sin(time * 0.9 + s) > 0.985 ? 1.5 : 0
    ctx.beginPath()
    ctx.moveTo(s * 10.6 + lx, -3)
    ctx.quadraticCurveTo(s * (10.6 + twitch) + lx, -11, s * (9 + twitch) + lx * 0.6, -16.5 + twitch)
    ctx.quadraticCurveTo(s * 4 + lx, -12.5, s * 1.5 + lx, -8.5)
    ctx.fill()
  }
  ctx.fillStyle = eye
  for (const s of [-1, 1]) {
    ctx.save()
    ctx.translate(s * 4.6 + lx * 3.2, -0.6 + ly * 2)
    ctx.rotate(s * -0.16)
    ctx.beginPath()
    ctx.ellipse(0, 0, 2.7, Math.max(0.35, 2.7 * open), 0, 0, 7)
    ctx.fill()
    if (open > 0.4) {
      ctx.fillStyle = ink
      ctx.beginPath()
      ctx.ellipse(lx * 0.9, ly * 0.7, 1.25, 2.1 * open, 0, 0, 7)
      ctx.fill()
      ctx.fillStyle = eye
    }
    ctx.restore()
  }
  ctx.restore()
}

/** Someone comes by. On top of `box` if there is room above it, or else along the bottom of the window. */
export function shelf(box?: HTMLInputElement) {
  const still = calm()
  const text = box?.value
  let aim: P | undefined
  let look: P = [0.6, 0]
  let x = -50
  let walk = 0
  let speed = 0
  let leaving = 0
  let sitting = 0
  let shown = false
  const view = layer({
    style: { inset: 'auto', ...(still && { opacity: '0' }) },
    draw(time, step) {
      const place = box?.parentElement!.getBoundingClientRect()
      const roof = place && place.top > UP - 20 && place.top < innerHeight ? place : new DOMRect(0, innerHeight, document.documentElement.clientWidth)
      Object.assign(canvas.style, { left: roof.left + 'px', top: roof.top - UP + 'px', width: roof.width + 'px', height: UP + DOWN + 'px' })
      // Sharper than the screen: its outline is many discs, whose edges add up.
      const scale = fit(3, 2)
      const size = roof.width < 500 ? 1 : 1.12
      // Beside what was typed, or in the middle.
      const stop = roof == place ? Math.min(roof.width - 60, 92 + (text?.length ?? 0) * 9.4) : roof.width * 0.5
      if (still) x = stop, sitting = 1
      else if (!leaving && (time > 14 || (sitting == 1 && box && box.value != text))) leaving = time
      const goal = leaving || still ? 1e4 : stop
      const quick = leaving ? 330 : roof == place ? 74 : 120
      const near = Math.min(1, Math.max(0.12, (goal - x) / 26))
      const arrived = x >= goal - 1
      if (arrived || (leaving && sitting > 0.25)) speed *= Math.exp(-step * 14)
      else speed += (quick * near - speed) * (1 - Math.exp(-step * (leaving ? 2.4 : 6)))
      x += speed * step
      walk += (speed * step) / (leaving ? 62 : 38)
      sitting = still ? 1 : Math.min(1, Math.max(0, sitting + (arrived && !leaving ? step * 1.9 : -step * 3.2)))
      const pose = ease(0, 1, sitting)

      const here = [roof.left + (x + 12) * size, roof.top - 50 * size] as const
      const to: P = aim && !leaving ? [aim[0] - here[0], aim[1] - here[1]] : [leaving ? 1 : 0.5, leaving ? 0 : 0.2]
      const far = Math.max(1, Math.hypot(...to) / (aim && !leaving ? Math.min(1, Math.hypot(...to) / 90) : 1))
      look = lerp(look, [to[0] / far, to[1] / far], 1 - Math.exp(-step * 7))
      const since = sitting == 1 ? time % 100 : 0
      // A slow blink is how they say they like you.
      const beat = since % 5.2
      const open = still ? 1 : 1 - Math.max(0, 1 - Math.abs(beat - 4.4) / 0.42)
      const wave = sitting == 1 && roof == place && !leaving ? ease(8.2, 8.7, time) - ease(10, 10.4, time) : 0

      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      ctx.clearRect(0, 0, roof.width, UP + DOWN)
      ctx.setTransform(scale * size, 0, 0, scale * size, x * size * scale, UP * scale)
      draw(ctx, ink, paper, red, { sit: pose, walk, pace: Math.min(1.25, speed / 74), look, open, reach: wave, time })
      if (still && !shown) shown = true, canvas.animate({ opacity: [0, 1, 1, 0] }, { duration: 6000, fill: 'forwards' }).finished.then(() => view.end(), () => {})
      return x * size > roof.width + 60 ? false : undefined
    },
  })
  const { canvas, fit, color, signal } = view
  const ctx = canvas.getContext('2d')!
  const css = (name: string) => `rgb(${color(name).join(' ')})`
  const [ink, paper, red] = [css('--ink'), css('--bg'), css('--red')] as const
  addEventListener('pointermove', (e) => { aim = [e.clientX, e.clientY] }, { signal, passive: true })
}
