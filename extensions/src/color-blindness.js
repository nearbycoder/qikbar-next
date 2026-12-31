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
/** The palette above, and what they see below. */
const picture = (...rows) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="130">${rows.map((row, y) => row.map((c, i) => `<path fill="${c}" d="M${(300 * i) / row.length} ${y * 65}h${300 / row.length + 1}v65h-${300 / row.length + 1}z"/>`).join('')).join('')}</svg>`)}`

/** sRGB from 0 to 255 to OKLab and back (Björn Ottosson). */
function toLab(rgb) {
  const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

/** Full strength matrices for linear RGB (Machado, Oliveira and Fernandes, 2009). */
const TYPES = {
  Protanopia: ['no red cones, 1% of men', 0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  Deuteranopia: ['no green cones, 1% of men', 0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  Tritanopia: ['no blue cones, very rare', 1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  Achromatopsia: ['no color at all, very rare', 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
}

const see = (rgb, m) => {
  const v = rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return [0, 3, 6]
    .map((i) => Math.min(1, Math.max(0, m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2])))
    .map((v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))
}

function rows(query) {
  const colors = split(query).map(parse)
  if (!colors[0] || colors.includes(undefined)) return []
  return Object.entries(TYPES).map(([name, [about, ...m]]) => {
    const seen = colors.map((c) => see(c, m))
    const labs = seen.map(toLab)
    const alike = colors.flatMap((a, i) =>
      colors.slice(i + 1).flatMap((b, k) => (Math.hypot(...labs[i].map((v, n) => v - labs[i + k + 1][n])) < 0.08 ? `${hex(a)} and ${hex(b)}` : [])),
    )
    const copy = seen.map(hex).join(' ')
    return { id: name, title: `${name}: ${alike[0] ? alike.join(', ') + ' look alike' : about}`, image: picture(colors.map(hex), copy.split(' ')), copy }
  })
}

export default {
  id: 'color-blindness',
  title: 'Color Blindness',
  about: 'See a palette as color blind people do, and which colors look alike to them.',
  icon: 'eye-off',
  tags: ['Design'],
  items: [
    {
      title: 'Simulate Color Blindness',
      keywords: ['protanopia', 'deuteranopia', 'tritanopia', 'daltonism', 'accessibility', 'a11y', 'palette', 'colour', 'chart'],
      run: () => ({
        title: 'Color Blindness',
        placeholder: 'Your palette: #e11d48 #16a34a #2563eb',
        empty: 'Type or paste one or more colors, such as #e11d48 #16a34a',
        columns: 2,
        wait: 0,
        grid: rows,
      }),
    },
  ],
}

export const demo = 'simulate color blindness'

/** happy-dom does not know color-mix(), so this answers for the browser. */
const browser = ({ window }) => {
  let asked
  Object.defineProperty(window.CSSStyleDeclaration.prototype, 'color', { configurable: true, set: (v) => void (asked = v) })
  Object.assign(window, { getComputedStyle: () => ({ color: /tomato/.test(asked) ? 'color(srgb 1 0.388235 0.278431)' : 'rgb(0, 0, 0)' }) })
}
const shown = (...colors) => ({ rows }) => rows.map((r) => r.copy).join() === colors.join() || rows.map((r) => r.copy).join()
export const tests = [
  { item: 0, rows: 0, shows: 'one or more colors' },
  { item: 0, type: '#f00', rows: 4, shows: 'Protanopia: no red cones', check: /* @__PURE__ */ shown('#6d5f00', '#a39000', '#ff000f', '#7f7f7f'), then: { pick: 0, copies: '#6d5f00' } },
  { item: 0, type: '#a08000, #5a9500 #00f', shows: 'Protanopia: #a08000 and #5a9500 look alike', then: { pick: 0, copies: '#907e00 #9c8800 #0059ff' } },
  { item: 0, type: '#fff #000', hides: 'look alike' },
  { before: browser, item: 0, type: 'tomato', rows: 4 },
  { item: 0, type: '#fff nonsense', rows: 0 },
]
