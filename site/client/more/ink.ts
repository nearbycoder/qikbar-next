/** Ink in water: a small fluid simulation. The pointer stirs it. */

import { $ } from '../dom'
import { lose, noise, program, triangle } from './gl'
import { calm, ease, isDark, layer } from './stage'

const ADVECT = /* glsl */ `
uniform sampler2D flow, what;
uniform float dt, loss, wide;
void main() { color = texture(what, uv - dt * texture(flow, uv).xy / vec2(wide, 1)) / (1. + loss * dt); }`

/** Ink is heavier than water, eddies keep turning, and the water is never quite still. */
const PUSH = /* glsl */ `${noise}
uniform sampler2D flow, dye;
uniform vec2 px;
uniform float dt, time, weight, stir, wide;
vec2 at(vec2 o) { return texture(flow, uv + o * px).xy; }
float curl(vec2 o) { return at(o + vec2(1, 0)).y - at(o - vec2(1, 0)).y - at(o + vec2(0, 1)).x + at(o - vec2(0, 1)).x; }
void main() {
  vec2 v = at(vec2(0));
  float c = curl(vec2(0));
  vec2 g = vec2(abs(curl(vec2(0, 1))) - abs(curl(vec2(0, -1))), abs(curl(vec2(-1, 0))) - abs(curl(vec2(1, 0))));
  v += dt * 4.5 * c * g / (length(g) + 1e-4);
  vec2 d = texture(dye, uv).xy, p = uv * vec2(wide, 1);
  v.y -= dt * weight * min(d.x + d.y, 1.4);
  vec2 q = p * 3.2 + vec2(0, time * .16);
  float e = .02, n = fbm(q);
  v += dt * stir * vec2(fbm(q + vec2(0, e)) - n, n - fbm(q + vec2(e, 0))) / e;
  vec2 rim = smoothstep(vec2(0), vec2(.03), uv) * smoothstep(vec2(0), vec2(.03), 1. - uv);
  color = vec4(v * rim.x * mix(.6, 1., rim.y) / (1. + .25 * dt), 0, 1);
}`

const SPREAD = /* glsl */ `
uniform sampler2D flow;
uniform vec2 px;
void main() { color = vec4(.5 * (texture(flow, uv + vec2(px.x, 0)).x - texture(flow, uv - vec2(px.x, 0)).x + texture(flow, uv + vec2(0, px.y)).y - texture(flow, uv - vec2(0, px.y)).y)); }`

const PRESS = /* glsl */ `
uniform sampler2D press, spread;
uniform vec2 px;
void main() { color = vec4(.25 * (texture(press, uv + vec2(px.x, 0)).x + texture(press, uv - vec2(px.x, 0)).x + texture(press, uv + vec2(0, px.y)).x + texture(press, uv - vec2(0, px.y)).x - texture(spread, uv).x)); }`

const EVEN = /* glsl */ `
uniform sampler2D flow, press;
uniform vec2 px;
void main() { color = vec4(texture(flow, uv).xy - .5 * vec2(texture(press, uv + vec2(px.x, 0)).x - texture(press, uv - vec2(px.x, 0)).x, texture(press, uv + vec2(0, px.y)).x - texture(press, uv - vec2(0, px.y)).x), 0, 1); }`

/** Adds a round blot of ink, or a push. */
const DROP = /* glsl */ `
uniform sampler2D what;
uniform vec2 at, much;
uniform float size, wide;
void main() { vec2 p = (uv - at) * vec2(wide, 1); color = texture(what, uv) + vec4(much * exp(-dot(p, p) / size / size), 0, 0); }`

/** The letters soak in, unevenly. */
const SOAK = /* glsl */ `${noise}
uniform sampler2D what, mask;
uniform float time, wide;
void main() {
  float n = fbm(uv * vec2(wide, 1) * 9.);
  vec4 m = texture(mask, vec2(uv.x, 1. - uv.y));
  color = max(texture(what, uv), vec4(m.r, m.b, 0, 0) * smoothstep(n - .12, n + .3, time) * (.75 + .5 * n));
}`

const SHOW = /* glsl */ `${noise}
uniform sampler2D dye;
uniform vec2 px;
uniform vec3 red, ink;
uniform float dark, wide;
void main() {
  vec2 d = max(texture(dye, uv).xy, 0.);
  float all = d.x + d.y;
  vec2 g = vec2(dot(texture(dye, uv + vec2(px.x, 0)).xy - texture(dye, uv - vec2(px.x, 0)).xy, vec2(1)), dot(texture(dye, uv + vec2(0, px.y)).xy - texture(dye, uv - vec2(0, px.y)).xy, vec2(1)));
  float edge = min(length(g) * 1.4, 1.), grain = noise(uv * vec2(wide, 1) * 700.);
  float a = 1. - exp(-all * (2.6 + .5 * grain) - edge * .5 * smoothstep(0., .3, all));
  vec3 c = mix(red, ink, smoothstep(.15, .85, d.y / (all + 1e-3)));
  // Thick ink is deeper on paper, and brighter in the dark.
  c = mix(c * mix(1.12, .8, dark), c * mix(.68, 1.15, dark), smoothstep(.15, 1.3, all + edge * .4));
  color = vec4(min(c, 1.) * a, a);
}`

interface Field { to: WebGLFramebuffer; texture: WebGLTexture; w: number; h: number }

/** What happens: the name of the site dissolves, ink springs from below, or it runs in from above. */
export type Kind = 'word' | 'spring' | 'pour'

export function ink(kind: Kind) {
  const still = calm()
  const night = isDark()
  const wide = innerWidth / innerHeight
  const length = still ? 6 : 15
  let drops: [x: number, y: number, dx: number, dy: number, ink: number][] = []
  let pointer: [number, number] | undefined
  let steps = 0

  const view = layer({
    // Like ink on a printed page: what is under it can still be read.
    style: { mixBlendMode: night ? 'screen' : 'multiply', ...(still && { opacity: '0' }) },
    done: () => gl && lose(gl),
    draw(time, step) {
      if (!gl || gl.isContextLost()) return false
      if (still) {
        // Up to a good moment in one go, then only that picture.
        for (let i = 0; i < 8 && steps < 130; i++) advance(++steps / 60, 1 / 60)
        if (steps < 130) return
        if (steps++ == 130) show(), view.canvas.animate({ opacity: [0, 1, 1, 0] }, { duration: length * 1000, fill: 'forwards' }).finished.then(() => view.end(), () => {})
        return
      }
      if (step) advance(time, step)
      show()
      return time < length ? undefined : false
    },
  })
  const { canvas, signal, color, fit } = view
  const scale = fit(1.5)
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false })!
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return view.end()

  const field = (h: number): [Field, Field] => {
    const make = () => {
      const w = Math.round(h * wide)
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, w, h, 0, gl.RG, gl.HALF_FLOAT, null)
      for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, name, value)
      const to = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, to)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
      return { to, texture, w, h }
    }
    return [make(), make()]
  }
  const tall = wide < 1
  const flow = field(tall ? 300 : 190)
  const press = field(tall ? 300 : 190)
  const [spread] = field(tall ? 300 : 190)
  const dye = field(Math.min(900, Math.round(innerHeight * scale)))
  const mask = gl.createTexture()

  const parts = { advect: ADVECT, push: PUSH, spread: SPREAD, press: PRESS, even: EVEN, drop: DROP, soak: SOAK, show: SHOW }
  const programs = Object.fromEntries(Object.entries(parts).map(([name, code]) => [name, program(gl, code)])) as Record<keyof typeof parts, ReturnType<typeof program>>

  /** Draws one pass into a field, or onto the page. */
  const pass = (name: keyof typeof parts, to: Field | undefined, inputs: Record<string, WebGLTexture>, values: Record<string, number | number[]>) => {
    const send = programs[name]()
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.to ?? null)
    gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height)
    Object.entries(inputs).forEach(([key, texture], i) => send(key, [texture, i]))
    send('wide', wide)
    for (const [key, value] of Object.entries(values)) send(key, ...[value].flat())
    triangle(gl)
  }
  const swap = (pair: [Field, Field], name: keyof typeof parts, inputs: Record<string, WebGLTexture>, values: Record<string, number | number[]>) => {
    pass(name, pair[1], inputs, values)
    pair.reverse()
  }
  const drop = (at: [number, number], push: [number, number], much: [number, number], size: number) => {
    if (push[0] || push[1]) swap(flow, 'drop', { what: flow[0].texture }, { at, much: push, size: size * 1.4 })
    if (much[0] || much[1]) swap(dye, 'drop', { what: dye[0].texture }, { at, much, size })
  }

  const advance = (time: number, dt: number) => {
    const px = [1 / flow[0].w, 1 / flow[0].h]
    if (kind == 'word' && time < 1.7) swap(dye, 'soak', { what: dye[0].texture, mask }, { time: time / 1.3 })
    if (kind == 'spring' && time < 5) {
      const force = ease(0, 0.5, time) * (1 - ease(3.4, 5, time))
      const sway = Math.sin(time * 2.3) * 0.5 + Math.sin(time * 5.1) * 0.3
      drop([0.5 + sway * 0.012, 0.015], [sway * 7 * dt * force, 21 * dt * force], [4.6 * dt * force, 0], 0.035)
      drop([0.5 - sway * 0.02, 0.02], [0, 9 * dt * force], [0, 2.2 * dt * force], 0.02)
    }
    if (kind == 'pour' && time < 4.6) {
      const force = ease(0, 1, time) * (1 - ease(3, 4.6, time))
      for (let i = 0; i < 6; i++) {
        const own = Math.max(0, Math.sin(time * (0.7 + i * 0.13) + i * 2.1))
        drop([(i + 0.5 + 0.3 * Math.sin(i * 7)) / 6, 0.99], [Math.sin(time + i) * dt, -5 * dt * force * own], i % 3 == 1 ? [0, 2.6 * dt * force * own] : [3.4 * dt * force * own, 0], 0.03)
      }
    }
    for (const [x, y, dx, dy, much] of drops.splice(0, 6)) drop([x, y], [dx, dy], much > 1 ? [0, much - 1] : [much, 0], much ? 0.035 : 0.045)
    drops = []

    const loose = kind == 'word' ? ease(1.1, 3.4, time) : 1
    swap(flow, 'push', { flow: flow[0].texture, dye: dye[0].texture }, { px, dt, time, weight: (kind == 'spring' ? 0.75 : 0.42) * loose, stir: (kind == 'word' ? 0.3 : 0.12) * loose })
    pass('spread', spread, { flow: flow[0].texture }, { px })
    for (let i = 0; i < 18; i++) swap(press, 'press', { press: press[0].texture, spread: spread.texture }, { px })
    swap(flow, 'even', { flow: flow[0].texture, press: press[0].texture }, { px })
    swap(flow, 'advect', { flow: flow[0].texture, what: flow[0].texture }, { dt, loss: 0.1 })
    swap(dye, 'advect', { flow: flow[0].texture, what: dye[0].texture }, { dt, loss: 0.09 * loose + 1.5 * ease(length - 6, length, time) })
  }
  const [red, black] = [color('--red'), color('--ink')].map((c) => c.map((n) => n / 255)) as [number[], number[]]
  const show = () => pass('show', undefined, { dye: dye[0].texture }, { px: [1 / dye[0].w, 1 / dye[0].h], red, ink: black, dark: +night })

  // The name of the site as it is drawn at the top of the page: red goes to one channel, black to another.
  const print = document.createElement('canvas')
  const art = $('.logo svg')
  if (kind == 'word' && art) {
    Object.assign(print, { width: dye[0].w, height: dye[0].h })
    const ctx = print.getContext('2d')!
    const zoom = (print.width * (tall ? 0.84 : 0.56)) / 290
    ctx.setTransform(zoom, 0, 0, zoom, (print.width - 292 * zoom) / 2, print.height * 0.4 + 40 * zoom)
    for (const path of art.querySelectorAll('path')) {
      const fill = path.getAttribute('fill')!
      ctx.save()
      ctx.translate(Number(/[\d.]+/.exec(path.getAttribute('transform') ?? '')?.[0] ?? 0), 0)
      // The letters on the slab are holes in it.
      ctx.globalCompositeOperation = /bg/.test(fill) ? 'destination-out' : 'source-over'
      ctx.fillStyle = /ink/.test(fill) ? '#00f' : '#f00'
      ctx.fill(new Path2D(path.getAttribute('d')!))
      ctx.restore()
    }
  } else print.width = print.height = 1
  gl.bindTexture(gl.TEXTURE_2D, mask)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  if (still) return
  addEventListener('pointermove', (e) => {
    const now: [number, number] = [e.clientX / innerWidth, 1 - e.clientY / innerHeight]
    if (pointer) drops.push([...now, (now[0] - pointer[0]) * wide * 9, (now[1] - pointer[1]) * 9, 0])
    pointer = now
  }, { signal, passive: true })
  let turn = 0
  addEventListener('pointerdown', (e) => { drops.push([e.clientX / innerWidth, 1 - e.clientY / innerHeight, 0, 0.02, ++turn % 3 ? 0.9 : 1.9]) }, { signal, passive: true })
}
