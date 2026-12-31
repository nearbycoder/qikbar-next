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

/** Colors in a text: anything between spaces or commas that are not inside brackets. */
const split = (text) => text.match(/[\w-]+\([^)]*\)?|[#\w-]+/g) ?? []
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

function rows(query) {
  const share = query.match(/([\d.]+)\s*%\s*$/)
  const names = split(share ? query.slice(0, share.index) : query).filter((w) => !/^(and|with|to)$/i.test(w))
  const [a, b] = names.map(parse)
  if (!a || !b || names[2] || share?.[1] > 100) return []
  const [from, to] = [a, b].map(toLab)
  return (share ? [+share[1]] : [10, 20, 30, 40, 50, 60, 70, 80, 90]).map((p) => {
    const color = hex(fromLab(from.map((v, i) => v + ((to[i] - v) * p) / 100)).map((v) => Math.min(255, Math.max(0, v))))
    return {
      id: String(p),
      title: color,
      hint: `${p}% ${names[1]}`,
      icon: swatch(color),
      copy: color,
      actions: [{ title: 'Copy as color-mix()', icon: 'code', run: () => ({ copy: `color-mix(in oklab, ${hex(a)}, ${hex(b)} ${p}%)` }) }],
    }
  })
}

export default {
  id: 'color-mixer',
  title: 'Color Mixer',
  about: 'Mix two colors in even steps, or in any share you type.',
  icon: 'drop',
  tags: ['Design'],
  items: [
    {
      title: 'Mix Two Colors',
      keywords: ['blend', 'between', 'interpolate', 'color-mix', 'oklab', 'tint', 'colour', 'midpoint'],
      run: () => ({
        title: 'Color Mixer',
        placeholder: 'Two colors: #f00 #00f, or #f00 #00f 25%',
        empty: 'Type two colors, such as #f00 #00f. Add 25% for one exact mix.',
        wait: 0,
        list: rows,
      }),
    },
  ],
}

export const demo = 'mix two colors'

/** happy-dom does not know color-mix(), so this answers for the browser. */
const browser = ({ window }) => {
  let asked
  Object.defineProperty(window.CSSStyleDeclaration.prototype, 'color', { configurable: true, set: (v) => void (asked = v) })
  Object.assign(window, { getComputedStyle: () => ({ color: /tomato/.test(asked) ? 'color(srgb 1 0.388235 0.278431)' : 'rgb(0, 0, 0)' }) })
}
export const tests = [
  { item: 0, rows: 0, shows: 'Type two colors' },
  // The same as color-mix(in oklab, …) in browsers; computed with culori.
  { item: 0, type: '#f00 #00f', rows: 9, shows: ['#8c53a2', '#ba4d79', '50% #00f'], then: { pick: '#8c53a2', copies: '#8c53a2' } },
  { item: 0, type: '#fff, #000 50%', rows: 1, first: '#636363', then: { action: 'color-mix', copies: 'color-mix(in oklab, #ffffff, #000000 50%)' } },
  { item: 0, type: '#fff #000 0%', first: '#ffffff' },
  { item: 0, type: '#fff #000 100%', first: '#000000' },
  { before: browser, item: 0, type: 'tomato and #fff 50%', first: '#ffb6a5' },
  { item: 0, type: '#fff #000 150%', rows: 0 },
  { item: 0, type: '#fff', rows: 0 },
  { item: 0, type: '#ff7a59 #7c3aed', preview: true, rows: 9, shows: ['#b86ab0', '50% #7c3aed'] },
]
