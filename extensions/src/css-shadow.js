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

const SHADOWS = {
  Subtle: ['0 1px 2px', 0.1],
  Small: ['0 1px 3px', 0.12, '0 1px 2px -1px', 0.12],
  Medium: ['0 4px 12px', 0.12],
  Large: ['0 12px 32px -4px', 0.2],
  Floating: ['0 24px 48px -12px', 0.35],
  Smooth: ['0 1px 1px', 0.07, '0 2px 2px', 0.07, '0 4px 4px', 0.07, '0 8px 8px', 0.07, '0 16px 16px', 0.07],
  'With border': ['0 0 0 1px', 0.1, '0 2px 6px', 0.08],
  'Bottom only': ['0 8px 8px -8px', 0.4],
  Glow: ['0 0 24px', 0.6],
  Ring: ['0 0 0 3px', 0.4],
  'Hard edge': ['6px 6px 0', 1],
  Inset: ['inset 0 2px 5px', 0.2],
}

function grid(query) {
  const rgb = query.trim() ? parse(query.trim()) : [0, 0, 0]
  if (!rgb) return []
  return Object.entries(SHADOWS).map(([title, parts]) => {
    const css = parts.map((v, i) => (i % 2 ? `rgb(${rgb.join(' ')} / ${v})` : v)).join(' ').replace(/\) /g, '), ')
    return {
      title,
      image:
        'data:image/svg+xml,' +
        encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="130"><path fill="#f4f4f5" d="M0 0h200v130H0z"/><foreignObject width="200" height="130"><div xmlns="http://www.w3.org/1999/xhtml" style="margin:30px 45px;height:70px;border-radius:8px;background:#fff;box-shadow:${css}"></div></foreignObject></svg>`,
        ),
      copy: `box-shadow: ${css};`,
      actions: [{ title: 'Copy Value Only', icon: 'copy', run: () => ({ copy: css }) }],
    }
  })
}

export default {
  id: 'css-shadow',
  title: 'CSS Box Shadow',
  about: 'Copy a box shadow from a dozen styles, in black or in your color.',
  icon: 'layers',
  tags: ['Design'],
  items: [
    {
      title: 'Find CSS Box Shadow',
      keywords: ['box-shadow', 'drop shadow', 'elevation', 'glow', 'inset', 'depth'],
      run: () => ({
        title: 'CSS Box Shadow',
        placeholder: 'Shadow color, black if empty',
        empty: 'Type a CSS color, such as #1e3a8a or navy',
        columns: 4,
        wait: 0,
        grid,
      }),
    },
  ],
}

export const demo = 'css box shadow'

/** happy-dom does not know color-mix(), so this answers for the browser. */
const browser = ({ window }) => {
  let asked
  Object.defineProperty(window.CSSStyleDeclaration.prototype, 'color', { configurable: true, set: (v) => void (asked = v) })
  Object.assign(window, { getComputedStyle: () => ({ color: /tomato/.test(asked) ? 'color(srgb 1 0.388235 0.278431)' : 'rgb(0, 0, 0)' }) })
}
export const tests = [
  { item: 0, rows: 12, first: 'Subtle', then: { pick: 'Small', copies: 'box-shadow: 0 1px 3px rgb(0 0 0 / 0.12), 0 1px 2px -1px rgb(0 0 0 / 0.12);' } },
  { item: 0, type: '#1e3a8a', select: 'Inset', action: 'Value Only', copies: 'inset 0 2px 5px rgb(30 58 138 / 0.2)' },
  { before: browser, item: 0, type: 'tomato', pick: 'Glow', copies: 'box-shadow: 0 0 24px rgb(255 99 71 / 0.6);' },
  { before: browser, item: 0, type: 'shiny', rows: 0, shows: 'Type a CSS color' },
  { item: 0, type: '#7c3aed', pick: 'Glow', copies: 'box-shadow: 0 0 24px rgb(124 58 237 / 0.6);', preview: true },
]
