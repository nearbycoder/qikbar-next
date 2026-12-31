import { lose, noise, program, triangle } from './gl'
import { calm, ease, layer, mix } from './stage'

const SKY = /* glsl */ `${noise}
uniform vec2 size, mid, off;
uniform vec3 red;
uniform float r, time, k, full, ring, tilt;
/* What gives this color after the light is added up. */
vec3 raw(vec3 c) { return -log(1. - min(c, .97)) / 1.5; }
/* Rough, as if printed. */
float disc(vec2 p, float r, float seed) { return length(p) - r * (1. + .02 * (fbm(p / r * 5. + seed) - .5) * (1. - full)); }
void main() {
  float u = min(size.x, size.y), px = 1.5 / u;
  vec2 p = (vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - mid) / u;
  float l = length(p), x = l / r;
  vec2 way = p / max(l, 1e-4);
  vec3 c = vec3(.020, .016, .022) * (1. + .6 * exp(-l * 2.));
  /* stars */
  vec2 cell = floor(p * 26.), f = fract(p * 26.) - .5;
  float h = hash(cell + 3.);
  c += vec3(1., .93, .9) * smoothstep(.05 + .05 * hash(cell), .0, length(f - .6 * (vec2(hash(cell + 9.), hash(cell + 17.)) - .5))) * step(.86, h) * (.35 + .3 * sin(time * 1.4 + h * 90.)) * full * smoothstep(1.2, 3., x);
  /* corona: long streamers near the equator, short brushes at the poles */
  float a = atan(p.y, p.x) + tilt, lobes = .62 + .38 * cos(2. * a);
  vec2 turn = vec2(cos(a), sin(a));
  float fine = fbm(turn * 9. + vec2(log(x + .2) * .8 - time * .018, 3.));
  float broad = fbm(turn * 2.4 + vec2(5., log(x + .2) * .5 + time * .012));
  float hair = noise(turn * 26. + 3. * fine + vec2(0, log(x + .1) * 1.6 - time * .05));
  float ray = pow(clamp(broad * 1.55 - .12, 0., 1.4), 2.2) * (.55 + .9 * fine) * (.75 + .4 * hair);
  float out_ = max(x, 1.);
  float glow = 1.25 * pow(out_, -5.5) + (.95 * ray + .10) * pow(out_, mix(-3.4, -1.75, clamp(lobes * broad * 1.7, 0., 1.)));
  vec3 pearl = mix(vec3(1., .92, .89), red * 1.15 + .08, smoothstep(1.05, 3.4, x) * .75);
  c += pearl * glow * full * smoothstep(.97, 1.02, x) * .92;
  /* the thin red rim and what leaps from it */
  float leap = pow(noise(turn * 4. + vec2(time * .04, 40.)), 5.) * .26 * (.5 + noise(turn * 19. + 9.)) + .010;
  float flame = smoothstep(leap, leap * .3, (x - 1.) * (.8 + 1.5 * noise(p / r * 26. + time * .1)));
  c = mix(c, vec3(1., .20, .24) * 1.15, flame * full * smoothstep(.985, 1.0, x) * .95);
  /* the sun is ink, then light */
  float sun = disc(p, r, 4.);
  c = mix(c, mix(raw(red), raw(red * 1.12 + .02), smoothstep(r, 0., l)), smoothstep(px, -px, sun));
  c += red * .35 * exp(-max(sun, 0.) / r * 3.) * (1. - full);
  /* the moon */
  vec2 q = p - off;
  float moon = disc(q, r * 1.004, 9.), sea = fbm(q / r * 2.6 + 2.);
  c = mix(c, vec3(.022, .018, .023) + .014 * sea * full, smoothstep(px, -px, moon));
  /* the last and the first light */
  vec2 at = -normalize(off + vec2(1e-4, 0)) * r, d = p - at;
  float dd = length(d) / r;
  float cross_ = exp(-abs(d.y / r) * 34.) * exp(-abs(d.x / r) * 2.1) + .6 * exp(-abs(d.x / r) * 34.) * exp(-abs(d.y / r) * 3.);
  c += ring * (vec3(1., .96, .93) * (.030 / (dd * dd + .008)) * .55 + vec3(1., .75, .72) * cross_ * .8 + red * .5 * exp(-dd * 1.6));
  c = 1. - exp(-c * 1.5);
  c += (hash(gl_FragCoord.xy + fract(time)) - .5) / 160.;
  /* The two discs are there before the sky is. */
  float own = max(max(smoothstep(px, -px, sun), smoothstep(px, -px, moon)), 0.);
  float all = max(k, own * smoothstep(0., .08, time) * step(.02, k + step(time, 3.)));
  color = vec4(clamp(c, 0., 1.) * all, all);
}`

const LENGTH = 13.5

export function mode() {
  const still = calm()
  const button = document.querySelector('[data-mode]')?.getBoundingClientRect()
  let leaving = 0
  const view = layer({
    style: still ? { opacity: '0' } : {},
    done: () => gl && lose(gl),
    draw(time) {
      if (!gl || gl.isContextLost()) return false
      const scale = fit(1.5)
      const [w, h] = [canvas.width, canvas.height]
      const u = Math.min(w, h)
      const t = still ? 7 : time
      // It grows out of the button, and goes back into it.
      const near = ease(0, 1.7, t) * (1 - ease(LENGTH - 1.7, LENGTH - 0.1, t))
      const from = button ? [(button.x + button.width / 2) * scale, (button.y + button.height / 2) * scale] : [w / 2, 0]
      const send = sky()
      gl.viewport(0, 0, w, h)
      send('size', w, h)
      send('mid', mix(from[0]!, w / 2, near), mix(from[1]!, h * 0.45, near))
      const r = mix((6 * scale) / u, 0.17, near * near)
      send('r', r)
      // How far the moon still is, in sun radii: the button is half covered.
      const gap = 1.05 * (1 - ease(1, 4.4, t)) - 1.05 * ease(8.6, 12, t) + (t > 4.4 && t < 8.6 ? 0.012 * (6.5 - t) : 0)
      send('off', gap * r * 0.97, gap * r * 0.24)
      send('time', t)
      send('k', ease(0.7, 3.6, t) * (1 - ease(LENGTH - 3.4, LENGTH - 0.9, t)))
      send('full', ease(3.7, 4.7, t) * (1 - ease(8.4, 9.3, t)))
      send('ring', still ? 0 : 0.55 * Math.exp(-(((t - 4.15) / 0.35) ** 2)) + 1.25 * Math.exp(-(((t - 8.95) / 0.5) ** 2)))
      send('tilt', -0.35)
      send('red', ...red)
      triangle(gl)
      if (still && !leaving++) canvas.animate({ opacity: [0, 1, 1, 0] }, { duration: 6000, fill: 'forwards' }).finished.then(() => view.end(), () => {})
      return !still && time > LENGTH ? false : undefined
    },
  })
  const { canvas, fit, color, signal } = view
  fit(1.5)
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false })!
  if (!gl) return view.end()
  const sky = program(gl, SKY)
  const red = color('--red').map((n) => n / 255)
  // It covers the page, so whoever goes on with something sees the page at once. The first moment is still the clicking.
  setTimeout(() => {
    for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(type, view.end, { signal, passive: true, capture: true })
  }, 1500)
}
