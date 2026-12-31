/** Read a hex color, or let the browser read any other CSS color. */
function parse(text) {
  const hex = text.match(/^#?([\da-f]{3}|[\da-f]{6})$/i)?.[1]
  if (hex) return (hex[3] ? hex.match(/../g) : [...hex].map((c) => c + c)).map((c) => parseInt(c, 16))
  const el = document.body.appendChild(document.createElement('i'))
  el.style.color = `color-mix(in srgb, ${text}, ${text})`
  const found = /^color\(srgb (\S+) (\S+) ([^ )]+)/.exec(getComputedStyle(el).color)
  el.remove()
  return found?.slice(1).map((v) => Math.round(255 * Math.min(1, Math.max(0, v))))
}

const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
const swatch = (color) => `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="${color}" stroke="#8888"/></svg>`

/** sRGB from 0 to 255 to OKLab and back (Björn Ottosson). */
function toLab(rgb) {
  const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
function fromLab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(
    (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055),
  )
}

/** The color with this lightness and hue, and as much of the chroma as sRGB can show. */
function fit(L, chroma, hue) {
  for (let c = chroma; ; c -= 0.002) {
    const rgb = fromLab([L, Math.max(c, 0) * Math.cos(hue), Math.max(c, 0) * Math.sin(hue)])
    if (c <= 0 || rgb.every((v) => v > -0.5 && v < 255.5)) return rgb.map((v) => Math.min(255, Math.max(0, v)))
  }
}

// Step, lightness and share of the full chroma: the average of Tailwind's colorful palettes.
const STEPS = [[50, 0.977, 0.08], [100, 0.95, 0.2], [200, 0.905, 0.38], [300, 0.84, 0.63], [400, 0.754, 0.86], [500, 0.683, 0.95], [600, 0.598, 0.93], [700, 0.515, 0.81], [800, 0.446, 0.67], [900, 0.395, 0.54], [950, 0.278, 0.38]]

/** Eleven shades. The color itself takes the place of the step with the nearest lightness. */
function shades(rgb) {
  const [L, a, b] = toLab(rgb)
  const away = STEPS.map((s) => Math.abs(s[1] - L))
  const own = away.indexOf(Math.min(...away))
  return STEPS.map(([step, l, c], i) => [step, hex(i === own ? rgb : fit(l, (Math.hypot(a, b) * c) / STEPS[own][2], Math.atan2(b, a))), i === own])
}

export default {
  id: 'color-shades',
  title: 'Color Shades',
  about: 'Make a scale from 50 to 950 out of one color, as CSS variables or a Tailwind theme.',
  icon: 'layers',
  tags: ['Design'],
  items: [
    {
      title: 'Generate Color Shades',
      keywords: ['palette', 'scale', 'tints', 'tailwind', '50', '500', '950', 'colour', 'brand'],
      run: () => ({
        title: 'Color Shades',
        placeholder: '#22d3ee, teal, rgb(…) or oklch(…)',
        empty: 'Type a CSS color, such as #22d3ee or teal',
        wait: 0,
        list(query) {
          const rgb = query.trim() && parse(query.trim())
          if (!rgb) return []
          const all = shades(rgb)
          const css = (title, start, name) => ({ title, icon: 'code', run: () => ({ copy: `${start} {\n${all.map(([step, color]) => `  --${name}-${step}: ${color};\n`).join('')}}` }) })
          const actions = [css('Copy as CSS Variables', ':root', 'brand'), css('Copy as Tailwind Theme', '@theme', 'color-brand')]
          return all.map(([step, color, own]) => ({ id: String(step), title: `${step}  ${color}`, subtitle: own ? 'Your color' : '', icon: swatch(color), copy: color, actions }))
        },
      }),
    },
  ],
}

export const demo = 'color shades'

/** happy-dom does not know color-mix(), so this answers for the browser. */
const browser = ({ window }) => {
  let asked
  Object.defineProperty(window.CSSStyleDeclaration.prototype, 'color', { configurable: true, set: (v) => void (asked = v) })
  Object.assign(window, { getComputedStyle: () => ({ color: /tomato/.test(asked) ? 'color(srgb 1 0.388235 0.278431)' : 'rgb(0, 0, 0)' }) })
}
export const tests = [
  { item: 0, rows: 0, shows: 'Type a CSS color' },
  // 700 and 950 were computed with culori. 50 has less chroma than asked for, to fit sRGB.
  { item: 0, type: '#3b82f6', rows: 11, first: '50  #f3f8ff', shows: ['600  #3b82f6\nYour color', '700  #2763c3', '950  #10274d'], then: { pick: '700', copies: '#2763c3' } },
  { item: 0, type: '#3b82f6', action: 'CSS Variables', copies: /^:root \{\n  --brand-50: #f3f8ff;\n(.+\n){9}  --brand-950: #10274d;\n\}$/ },
  { item: 0, type: '#3b82f6', action: 'Tailwind Theme', copies: /^@theme \{\n  --color-brand-50: #f3f8ff;\n/ },
  { item: 0, type: '808080', shows: ['600  #808080', '500  #999999', '50  #f7f7f7'] },
  { item: 0, type: '#fff', first: '50  #ffffff' },
  { before: browser, item: 0, type: 'tomato', shows: '#ff6347' },
  { before: browser, item: 0, type: 'reddish', rows: 0 },
]
