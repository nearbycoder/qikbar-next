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

const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

const between = (min, max) => min + Math.random() * (max - min)
const SCHEMES = { Monochrome: 0, Analogous: 25, Complementary: 180, Triadic: 120, Spread: 72 }

/** Five colors from dark to light, with hues a fixed step apart. */
function palette(turn) {
  const hue = between(0, 360)
  const chroma = between(0.06, 0.2)
  return [0.35, 0.5, 0.65, 0.79, 0.93].map((L, i) => hex(fit(L + between(-0.04, 0.04), i > 3 ? chroma / 3 : chroma, ((hue + turn * (i - 2)) * Math.PI) / 180)))
}

function view() {
  const again = { title: 'New Palettes', icon: 'refresh', shortcut: 'mod+r', run: (ctx) => (ctx.render(view()), false) }
  return {
    title: 'Random Palettes',
    placeholder: 'Filter: analogous, triadic',
    empty: 'No palette of that kind',
    columns: 3,
    grid: Array.from({ length: 15 }, (_, i) => {
      const title = Object.keys(SCHEMES)[i % 5]
      const colors = palette(SCHEMES[title])
      return {
        id: String(i),
        title,
        image: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="110">${colors.map((c, k) => `<path fill="${c}" d="M${k * 40} 0h41v110h-41z"/>`).join('')}</svg>`)}`,
        copy: colors.join(' '),
        actions: [{ title: 'Copy as CSS Variables', icon: 'code', run: () => ({ copy: colors.map((c, k) => `--color-${k + 1}: ${c};`).join('\n') }) }, again],
      }
    }),
  }
}

export default {
  id: 'random-palette',
  title: 'Random Palettes',
  about: 'Generate matching sets of five colors, and copy the one you like.',
  icon: 'dice',
  tags: ['Design'],
  items: [{ title: 'Generate Color Palettes', keywords: ['random', 'scheme', 'colour', 'inspiration', 'analogous', 'triadic', 'coolors'], run: view }],
}

export const demo = 'generate color palettes'

const five = /^#[\da-f]{6}( #[\da-f]{6}){4}$/
export const tests = [
  { item: 0, rows: 15, then: { pick: 0, copies: five } },
  { item: 0, check: ({ rows }) => new Set(rows.map((r) => r.copy)).size === 15 && rows.every((r) => five.test(r.copy) && r.image.includes(encodeURIComponent(r.copy.slice(0, 7)))) },
  { item: 0, type: 'triadic', action: 'CSS Variables', copies: /^--color-1: #[\da-f]{6};\n(.+\n){3}--color-5: #[\da-f]{6};$/ },
  {
    item: 0,
    check({ rows, window }) {
      window.name = rows[0].copy
    },
    then: { action: 'New Palettes', rows: 15, check: ({ rows, window }) => rows[0].copy !== window.name },
  },
  { item: 0, type: 'triadic', rows: 3 },
  { item: 0, type: 'brown', rows: 0, shows: 'No palette of that kind' },
]
