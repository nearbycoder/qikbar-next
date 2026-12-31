/** One layer over the page, or under it. It never takes a click, and it always goes away again. */

const root = document.documentElement

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const isDark = () => (root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) == 'dark'
export const ease = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

export interface Layer {
  canvas: HTMLCanvasElement
  /** Listeners with this signal go when the layer does. */
  signal: AbortSignal
  /** A color of the page, such as `--red`, as numbers from 0 to 255. */
  color(name: string): [number, number, number]
  /** Gives the canvas the size of its box, and tells how many pixels one of the page's has. */
  fit(most?: number, least?: number): number
  /** Fades it out, or takes it away at once. */
  end(now?: boolean): void
}

interface Options {
  /** Behind the text of the page. */
  under?: boolean
  /** More styles of the canvas. */
  style?: Partial<CSSStyleDeclaration>
  /** Where it goes. Default: the body. */
  into?: Element
  /** Gets the seconds since the start and since the last frame. `false` ends it. */
  draw(time: number, step: number): void | false
  done?: () => void
}

let last: Layer | undefined

/** Shows a canvas until `draw` returns `false`, someone presses Escape or another one starts. */
export function layer({ under, style, into = document.body, draw, done }: Options): Layer {
  last?.end()
  const canvas = document.createElement('canvas')
  canvas.ariaHidden = 'true'
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: under ? '-1' : '9' }, style)
  const gone = new AbortController()
  const { signal } = gone
  let time = 0
  let before = 0
  let slow = 0
  const self: Layer = {
    canvas,
    signal,
    color(name) {
      canvas.style.color = `var(${name})`
      return getComputedStyle(canvas).color.match(/[\d.]+/g)!.slice(0, 3).map(Number) as [number, number, number]
    },
    fit(most = 2, least = 0) {
      const scale = Math.max(least, Math.min(devicePixelRatio, most))
      const [w, h] = [Math.round(canvas.clientWidth * scale), Math.round(canvas.clientHeight * scale)]
      if (canvas.width != w || canvas.height != h) Object.assign(canvas, { width: w, height: h })
      return scale
    },
    async end(now) {
      if (signal.aborted) return
      gone.abort()
      if (last == self) last = undefined
      if (!now) await canvas.animate({ opacity: 0 }, { duration: 450, fill: 'forwards' }).finished.catch(() => {})
      canvas.remove()
      done?.()
    },
  }
  const frame = (now: number) => {
    if (signal.aborted) return
    // A tab in the background gets no frames, and goes on where it was.
    const step = before ? Math.min(0.05, (now - before) / 1000) : 0
    // A machine that can't keep up is left alone.
    if (step == 0.05 && now - before > 160 && ++slow > 12) return self.end()
    before = now
    let on: void | false = false
    try { on = draw((time += step), step) } catch {}
    if (on === false) self.end()
    else requestAnimationFrame(frame)
  }
  addEventListener('keydown', (e) => { if (e.key == 'Escape') self.end() }, { signal, capture: true })
  addEventListener('beforeprint', () => self.end(true), { signal })
  into.append(canvas)
  requestAnimationFrame(frame)
  return (last = self)
}
