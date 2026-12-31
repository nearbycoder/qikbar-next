/** Shader themes: one WebGL canvas behind the bar. It draws only while the bar is open and in view. */
import type { UI } from './internal.js'
import type { Theme } from './types.js'
import { shaders } from './shaders.js'

const css = /* css */ `
.fx{background:none;border-color:#0000;box-shadow:none;overflow:visible}
.fx>header{overflow-x:clip}
.fx>section .r[aria-selected=true]{background:none}
dialog>canvas{color:var(--a);outline-color:var(--b);caret-color:var(--f);position:absolute;z-index:-1;pointer-events:none}
`

/** What every shader can use. `paint` gets a point in pixels from the top left corner of the bar, and returns a colour. */
const head = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 size, mouse;
uniform vec4 row;
uniform vec3 accent, bg, fg;
uniform float time, since, dark, radius, room, scale, high;
uniform vec2 edge;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p) { float n = 0., a = .5; for (int i = 0; i < 4; i++) { n += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return n; }
float box(vec2 p, vec4 b, float r) { vec2 q = abs(p - b.xy - b.zw * .5) - b.zw * .5 + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float bar(vec2 p) { return box(p, vec4(0, 0, size), min(radius, 24.)); }
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float cover(float d) { return clamp(.5 - d, 0., 1.); }
vec4 over(vec4 a, vec4 b) { float n = a.a + b.a * (1. - a.a); return vec4((a.rgb * a.a + b.rgb * b.a * (1. - a.a)) / max(n, 1e-4), n); }
#line 1
`
const foot = '\n' + /* glsl */ `
void main() { vec4 c = clamp(paint(vec2(gl_FragCoord.x, high - gl_FragCoord.y) / scale - edge), 0., 1.); color = vec4(c.rgb * c.a, c.a); }
`

interface Effect { set(theme: Theme): void; stop(): void }
const running = new WeakMap<UI, Effect & { source: string }>()

/** Start, change or stop the shader of a bar. */
export function shader(bar: UI, theme: Theme) {
  // Forced colours replace all others, so there is nothing to paint.
  const name = matchMedia('(forced-colors:active)').matches ? '' : theme.shader
  const old = running.get(bar)
  if (old && old.source != name) {
    old.stop()
    running.delete(bar)
  }
  if (!name) return
  if (!running.has(bar)) {
    // One that can't start is not tried again until it changes.
    running.set(bar, { source: name, set() {}, stop() {} })
    const effect = start(bar, shaders[name as keyof typeof shaders]?.code ?? name)
    if (effect) running.set(bar, { ...effect, source: name })
  }
  running.get(bar)?.set(theme)
}

const EDGE = 48

function start(bar: UI, code: string): Effect | undefined {
  const dialog = bar.root.querySelector('dialog')!
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' })
  // Without WebGL the theme keeps its plain colours.
  if (!gl) return
  const program = gl.createProgram()
  for (const [type, text] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1,0,1);}'], [gl.FRAGMENT_SHADER, head + code + foot]] as const) {
    const part = gl.createShader(type)!
    gl.shaderSource(part, text)
    gl.compileShader(part)
    gl.attachShader(program, part)
    const log = !gl.getShaderParameter(part, gl.COMPILE_STATUS) && !gl.isContextLost() && gl.getShaderInfoLog(part)
    if (log) {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      throw new Error(`Shader, line ${log.replace(/^ERROR: -?\d+:/, '').split('\n')[0]}`)
    }
  }
  gl.linkProgram(program)
  gl.useProgram(program)
  const places: Record<string, WebGLUniformLocation | null> = {}
  const send = (name: string, ...values: number[]) => {
    const at = (places[name] ??= gl.getUniformLocation(program, name))
    if (at) gl[`uniform${values.length as 1}fv`](at, values)
  }

  bar.style('shader', css)
  canvas.ariaHidden = 'true'
  dialog.append(canvas)
  const still = matchMedia('(prefers-reduced-motion:reduce)')
  const ink = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  /** A computed colour as numbers from 0 to 1. */
  const rgb = (value: string) => {
    ink.clearRect(0, 0, 1, 1)
    ink.fillStyle = value
    ink.fillRect(0, 0, 1, 1)
    return [...ink.getImageData(0, 0, 1, 1).data].slice(0, 3).map((n) => n / 255)
  }
  let request = 0
  let opened = 0
  let before = 0
  let slow = 0
  let quality = 1
  let last = ''
  let drawn = ''
  let night = 0
  let from = 0
  let row: number[] | undefined
  let mouse = [-999, -999]
  const move = (e: PointerEvent) => { mouse = [e.clientX, e.clientY] }

  const draw = (now: number) => {
    request = requestAnimationFrame(draw)
    const calm = still.matches
    const box = dialog.getBoundingClientRect()
    if (box.bottom < 0 || box.top > innerHeight || !box.width) return
    const list = dialog.querySelector('.f:not([hidden]) .l')?.getBoundingClientRect()
    const el = dialog.querySelector('.f:not([hidden]) .r[aria-selected=true]')?.getBoundingClientRect()
    let next = [0, 0, 0, 0]
    if (list && el) {
      const top = Math.max(el.top, list.top)
      next = [el.left - box.left, top - box.top, el.width, Math.max(0, Math.min(el.bottom, list.bottom) - top)]
    }
    // Read here and not in `set`: Safari has old values for a closed dialog, and none in one that was just added.
    const { color, outlineColor, caretColor } = getComputedStyle(canvas)
    const { borderTopLeftRadius } = getComputedStyle(dialog)
    const look = [color, outlineColor, caretColor, borderTopLeftRadius].join()
    if (look != last) {
      last = look
      send('accent', ...rgb(color))
      send('bg', ...rgb(outlineColor))
      send('fg', ...rgb(caretColor))
      send('radius', parseFloat(borderTopLeftRadius) || 0)
    }
    // The slab flows from row to row.
    row = calm || !row?.[3] || !next[3] ? next : row.map((n, i) => n + (next[i]! - n) * Math.min(1, (now - before) / 60))
    // Leave out what a slow machine can't keep up with: first sharpness.
    if (!calm && now - before > 34) slow++
    else slow = Math.max(0, slow - 0.25)
    if (slow > 20 && quality > 0.4) quality *= 0.75, slow = 0
    before = now
    const room = bar.config.inline ? 90 : Math.min(220, Math.max(60, innerHeight - box.bottom))
    // Not past the window: the page would get wider.
    const [left, right] = [box.left, document.documentElement.clientWidth - box.right].map((n) => Math.max(0, Math.min(EDGE, n))) as [number, number]
    const wide = left + box.width + right
    const high = box.height + EDGE + room
    const scale = Math.min(devicePixelRatio, 2) * quality
    const state = [...row, left, wide, box.height, high, scale, night, last].join()
    if (calm && state == drawn) return
    drawn = state
    const [w, hh] = [Math.round(wide * scale), Math.round(high * scale)]
    if (canvas.width != w || canvas.height != hh || from != left) {
      from = left
      Object.assign(canvas, { width: w, height: hh })
      Object.assign(canvas.style, { width: wide + 'px', height: high + 'px', left: -left - dialog.clientLeft + 'px', top: -EDGE - dialog.clientTop + 'px' })
      gl.viewport(0, 0, w, hh)
    }
    send('size', box.width, box.height)
    send('mouse', mouse[0]! - box.left, mouse[1]! - box.top)
    send('row', ...row)
    send('time', calm ? 8 : now / 1000)
    send('since', calm ? 8 : (now - opened) / 1000)
    send('room', room)
    send('scale', scale)
    send('high', hh)
    send('edge', left, EDGE)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    dialog.classList.add('fx')
  }
  const run = () => {
    cancelAnimationFrame(request)
    opened = before = performance.now()
    row = undefined
    addEventListener('pointermove', move, { passive: true })
    request = requestAnimationFrame(draw)
  }
  const rest = () => {
    cancelAnimationFrame(request)
    removeEventListener('pointermove', move)
  }
  const forget = bar.on((e) => { e.type == 'open' ? run() : e.type == 'close' && rest() })
  const stop = () => {
    rest()
    forget()
    dialog.classList.remove('fx')
    dialog.style.backdropFilter = ''
    canvas.remove()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  canvas.addEventListener('webglcontextlost', () => {
    if (canvas.isConnected) stop(), running.delete(bar)
  })
  if (bar.isOpen) run()
  return {
    stop,
    set({ shader, blur = shaders[shader as 'glass']?.blur, mode }: Theme & { mode?: string }) {
      send('dark', night = +(mode == 'dark'))
      dialog.style.backdropFilter = blur ? `blur(${blur}) saturate(1.7)` : ''
    },
  }
}
