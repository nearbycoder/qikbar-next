const pair = (n) => n.toString(16).padStart(2, '0')

/** OKLCH to sRGB (Björn Ottosson). Colors that sRGB can't show are cut to its limits. */
function fromOklch(L, c, h) {
  const [a, b] = [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) =>
    Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))),
  )
}

/** Read a hex, rgb(), hsl() or oklch() color as three numbers from 0 to 255. */
function parse(text) {
  const hex = text.match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1]
  if (hex) return (hex[3] ? hex.match(/../g) : [...hex].map((c) => c + c)).map((c) => parseInt(c, 16))
  const [, light, percent, chroma, share, hue] = text.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)(%?)\s+(-?[\d.]+)(?:deg)?\s*(?:\/.*)?\)$/i) ?? []
  if (hue) return fromOklch(percent ? light / 100 : +light, share ? chroma / 250 : +chroma, +hue)
  const [, kind, ...n] = text.match(/^(rgb|hsl)a?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?\s*(?:[,/].*)?\)$/i) ?? []
  if (!kind) return
  let [a, b, c] = n.map(Number)
  if (kind.toLowerCase() === 'hsl') {
    b /= 100
    c /= 100
    const at = (i, k = (i + a / 30) % 12) => 255 * (c - b * Math.min(c, 1 - c) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
    ;[a, b, c] = [at(0), at(8), at(4)]
  }
  const rgb = [a, b, c].map(Math.round)
  if (rgb.every((v) => v <= 255)) return rgb
}

function hsl(rgb) {
  const [r, g, b] = rgb.map((v) => v / 255)
  const max = Math.max(r, g, b)
  const d = max - Math.min(r, g, b)
  const l = max - d / 2
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return `hsl(${Math.round(h * 60) % 360} ${Math.round(d ? (100 * d) / (1 - Math.abs(2 * l - 1)) : 0)}% ${Math.round(l * 100)}%)`
}

function oklch(rgb) {
  const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const c = Math.hypot(x, y)
  return `oklch(${(21.04542553 * l + 79.3617785 * m - 0.40720468 * s).toFixed(1)}% ${c.toFixed(3)} ${c < 0.0005 ? 0 : ((Math.atan2(y, x) * 180) / Math.PI + 360).toFixed(1) % 360})`
}

function rows(rgb) {
  const hex = '#' + rgb.map(pair).join('')
  const icon = `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="${hex}" stroke="#8888"/></svg>`
  return Object.entries({ Hex: hex, RGB: `rgb(${rgb.join(' ')})`, HSL: hsl(rgb), OKLCH: oklch(rgb) }).map(([hint, title]) => ({
    id: hint,
    title,
    icon,
    hint,
    copy: title,
  }))
}

export default {
  id: 'colors',
  title: 'Color Converter',
  about: 'Convert colors between hex, RGB, HSL and OKLCH.',
  icon: 'palette',
  tags: ['Design'],
  items: [
    {
      title: 'Convert Color',
      keywords: ['colour', 'hex', 'rgb', 'hsl', 'oklch', 'css'],
      args: [{ name: 'color', placeholder: '#22d3ee, rgb(…), hsl(…) or oklch(…)' }],
      run({ args }) {
        const text = args.color.trim()
        const rgb = parse(text) ?? parse('#' + text)
        if (!rgb) throw new Error('Enter a color such as #22d3ee, rgb(34 211 238), hsl(188 86% 53%) or oklch(80% 0.13 212)')
        return { title: text, list: rows(rgb) }
      },
    },
    { title: 'Random Color', icon: 'dice', keywords: ['colour', 'generate'], quiet: true, run: () => ({ title: 'Random Color', list: rows([...crypto.getRandomValues(new Uint8Array(3))]) }) },
  ],
  sources: [{ title: 'Color', match: /^(#[\da-f]{3}([\da-f]{3})?$|(rgb|hsl)a?\(|oklch\()/i, top: true, search: (query) => (parse(query) ? rows(parse(query)) : []) }],
}

export const demo = '#22d3ee'
export const tests = [
  { query: '#22d3ee', preview: true, rows: 4, shows: ['rgb(34 211 238)', 'hsl(188 86% 53%)', 'oklch(79.7% 0.134 211.5)'], then: { pick: 'hsl', copies: 'hsl(188 86% 53%)' } },
  { query: '#FFF', shows: ['#ffffff', 'hsl(0 0% 100%)', 'oklch(100.0% 0.000 0)'] },
  { query: 'hsl(188deg, 86%, 53%)', first: /^#2\dd\d/ },
  { query: 'rgb(34 211 238 / 50%)', first: '#22d3ee' },
  { query: 'oklch(79.7% 0.134 211.5)', rows: 4, first: '#21d3ee' },
  { query: 'oklch(0.628 64.4% 29.2deg / 50%)', first: /^#f[ef]0[0-2]0[0-2]$/ },
  { query: 'rgb(239 91 92)', shows: 'hsl(0 82% 65%)' },
  { query: 'rgb(300 0 0)', rows: 0 },
  { query: '#1234', rows: 0 },
  { item: 'Convert Color', args: { color: 'f00' }, first: '#ff0000' },
  { item: 'Convert Color', args: { color: 'reddish' }, fails: 'Enter a color such as' },
  { item: 'Random Color', first: /^#[\da-f]{6}$/, rows: 4 },
]
