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

const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const shine = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b) + 0.05
const ratio = (a, b, x = shine(a), y = shine(b)) => (x > y ? x / y : y / x)

/** APCA 0.1.9, W3 constants: the lightness contrast of text on a background. */
function apca(text, back) {
  const [t, b] = [text, back]
    .map(([r, g, b]) => 0.2126729 * (r / 255) ** 2.4 + 0.7151522 * (g / 255) ** 2.4 + 0.072175 * (b / 255) ** 2.4)
    .map((y) => (y < 0.022 ? y + (0.022 - y) ** 1.414 : y))
  if (Math.abs(b - t) < 0.0005) return 0
  const c = 1.14 * (b > t ? b ** 0.56 - t ** 0.57 : b ** 0.65 - t ** 0.62)
  return Math.abs(c) < 0.1 ? 0 : 100 * (c - Math.sign(c) * 0.027)
}

/** The text color closest to this one, mixed with black or white, that reaches the ratio. */
function fix(text, back, target) {
  for (let i = 0; i <= 200; i++)
    for (const end of [0, 255]) {
      const c = text.map((v) => Math.round(v + ((end - v) * i) / 200))
      if (ratio(c, back) >= target) return c
    }
}

function rows(query) {
  const [text, back = [255, 255, 255], more] = split(query).filter((w) => !/^(on|and|with|vs)$/i.test(w)).map(parse)
  if (!text || !back || more) return []
  const icon = (c) => `<svg viewBox="0 0 24 24"><path fill="${hex(back)}" stroke="#8888" d="M1 1h22v22H1z"/><path stroke="${hex(c)}" stroke-width="3" d="M6 19 12 5l6 14M8 14h8"/></svg>`
  // Rounded down, because 4.499 does not pass 4.5.
  const r = ratio(text, back)
  const wcag = (Math.floor(r * 100) / 100).toFixed(2)
  const lc = apca(text, back)
  const size = Math.abs(lc)
  return [
    { id: 'wcag', title: wcag + ':1', hint: 'WCAG 2', copy: wcag + ':1', subtitle: r >= 7 ? 'Passes AAA' : r >= 4.5 ? 'Passes AA, and AAA for large text' : r >= 3 ? 'Passes AA for large text and icons only' : 'Fails for all text' },
    { id: 'apca', title: `Lc ${lc.toFixed(1)}`, hint: 'APCA', copy: lc.toFixed(1), subtitle: size >= 75 ? 'Good for body text' : size >= 60 ? 'For text of 24px, or 16px bold' : size >= 45 ? 'For headlines only' : 'Too low for text' },
  ]
    .map((row) => ({ ...row, icon: icon(text) }))
    .concat(
      [[4.5, 'AA'], [7, 'AAA']].flatMap(([target, hint]) => {
        const c = r < target && fix(text, back, target)
        return c ? { id: hint, title: hex(c), hint, icon: icon(c), copy: hex(c), subtitle: `Closest text color that passes ${hint}` } : []
      }),
    )
}

export default {
  id: 'color-contrast',
  title: 'Color Contrast',
  about: 'Check text and background with WCAG and APCA, and get the closest color that passes.',
  icon: 'eye',
  tags: ['Design'],
  items: [
    {
      title: 'Check Color Contrast',
      keywords: ['wcag', 'apca', 'aa', 'aaa', 'accessibility', 'a11y', 'ratio', 'colour', 'readable'],
      run: () => ({
        title: 'Color Contrast',
        placeholder: 'Text color, then background: #888 #fff',
        empty: 'Type a text color and a background, such as #888 #fff',
        wait: 0,
        list: rows,
      }),
    },
  ],
}

export const demo = 'color contrast'

/** happy-dom does not know color-mix(), so this answers for the browser. */
const browser = ({ window }) => {
  let asked
  Object.defineProperty(window.CSSStyleDeclaration.prototype, 'color', { configurable: true, set: (v) => void (asked = v) })
  Object.assign(window, { getComputedStyle: () => ({ color: /tomato/.test(asked) ? 'color(srgb 1 0.388235 0.278431)' : 'rgb(0, 0, 0)' }) })
}
export const tests = [
  { item: 0, rows: 0, shows: 'Type a text color' },
  // #888 on white: APCA's own test values.
  { item: 0, type: '#888 #fff', rows: 4, shows: ['3.54:1', 'large text and icons only', 'Lc 63.1', '#767676', '#595959'], then: { pick: '#767676', copies: '#767676' } },
  { item: 0, type: '#fff on #888', shows: ['3.54:1', 'Lc -68.5'] },
  { item: 0, type: '#000, #aaa', shows: ['Lc 58.1', 'Passes AAA'], rows: 2 },
  { item: 0, type: '#123 #def', shows: 'Lc 91.7' },
  { item: 0, type: '#123 #444', shows: ['Lc 8.3', 'Too low for text', 'Fails for all text'] },
  { item: 0, type: '000', first: '21.00:1', shows: 'Lc 106.0' },
  { item: 0, type: '#fff #fff', first: '1.00:1', shows: 'Lc 0.0' },
  { before: browser, item: 0, type: 'tomato #000', first: '7.12:1' },
  { item: 0, type: '#888 #fff #000', rows: 0 },
  { item: 0, type: 'nonsense', rows: 0 },
]
