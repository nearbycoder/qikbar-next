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

/** Turn the hue around the HSL wheel. Saturation and lightness stay the same. */
function turn(rgb, degrees) {
  const max = Math.max(...rgb)
  const min = Math.min(...rgb)
  const d = max - min || 1
  const [r, g, b] = rgb
  const hue = 60 * (max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4) + degrees
  // How far each channel is from its own hue: full within 60°, none beyond 120°.
  return [0, 120, 240].map((at) => {
    const away = Math.abs(((((hue - at) % 360) + 540) % 360) - 180)
    return min + (max - min) * Math.min(1, Math.max(0, 2 - away / 60))
  })
}

const SCHEMES = { Complementary: [180], 'Split complementary': [150, 210], Analogous: [-30, 30], Triadic: [120, 240], Square: [90, 180, 270] }

export default {
  id: 'color-harmony',
  title: 'Color Harmony',
  about: 'Find complementary, analogous, triadic and other colors that go with yours.',
  icon: 'palette',
  tags: ['Design'],
  items: [
    {
      title: 'Find Matching Colors',
      keywords: ['harmony', 'complementary', 'analogous', 'triadic', 'split', 'square', 'scheme', 'palette', 'colour', 'wheel', 'opposite'],
      run: () => ({
        title: 'Color Harmony',
        placeholder: '#22d3ee, teal, rgb(…) or oklch(…)',
        empty: 'Type a CSS color, such as #22d3ee or teal',
        wait: 0,
        list(query) {
          const rgb = query.trim() && parse(query.trim())
          if (!rgb) return []
          return Object.entries(SCHEMES).flatMap(([section, turns]) =>
            turns.map((degrees) => {
              const color = hex(turn(rgb, degrees))
              const copy = [rgb, ...turns.map((d) => turn(rgb, d))].map(hex).join(' ')
              return { id: section + degrees, title: color, section, hint: degrees + '°', icon: swatch(color), copy: color, actions: [{ title: 'Copy Whole Scheme', icon: 'palette', run: () => ({ copy }) }] }
            }),
          )
        },
      }),
    },
  ],
}

export const demo = 'find matching colors'

/** happy-dom does not know color-mix(), so this answers for the browser. */
const browser = ({ window }) => {
  let asked
  Object.defineProperty(window.CSSStyleDeclaration.prototype, 'color', { configurable: true, set: (v) => void (asked = v) })
  Object.assign(window, { getComputedStyle: () => ({ color: /tomato/.test(asked) ? 'color(srgb 1 0.388235 0.278431)' : 'rgb(0, 0, 0)' }) })
}
export const tests = [
  { item: 0, rows: 0, shows: 'Type a CSS color' },
  { item: 0, type: '#f00', rows: 10, first: '#00ffff', shows: ['#00ff80', '#0080ff', '#ff0080', '#ff8000', '#00ff00', '#0000ff', '#80ff00', '#8000ff'], then: { pick: 0, copies: '#00ffff' } },
  { item: 0, type: '#3b82f6', shows: ['#f6af3b', '#f6523b', '#dff63b', '#3bdff6', '#523bf6', '#f63b82', '#82f63b'], preview: true },
  { item: 0, type: '#22d3ee', select: '#ee22d3', action: 'Whole Scheme', copies: '#22d3ee #ee22d3 #d3ee22' },
  { item: 0, type: '#808080', first: '#808080' },
  { before: browser, item: 0, type: 'tomato', first: '#47e3ff' },
  { before: browser, item: 0, type: 'reddish', rows: 0 },
]
