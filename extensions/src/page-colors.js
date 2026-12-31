/** Red, green and blue from 0 to 255, and opacity from 0 to 1, of a computed color. */
function rgba(color) {
  if (/^rgb/.test(color)) return color.match(/[\d.]+/g).map(Number)
  // The browser translates oklch(), color() and others.
  const el = document.body.appendChild(document.createElement('i'))
  el.style.color = `color-mix(in srgb, ${color}, ${color})`
  const found = getComputedStyle(el).color.match(/-?[\d.]+(e-\d+)?/g)?.map((v, i) => (i < 3 ? 255 * Math.min(1, Math.max(0, v)) : +v))
  el.remove()
  return found
}

function count() {
  const found = new Map()
  const known = {}
  for (const el of document.querySelectorAll('html, body, body *')) {
    const css = getComputedStyle(el)
    const uses = {
      background: css.backgroundColor,
      text: !/^(script|style|noscript|template)$/.test(el.localName) && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && css.color,
      border: ['Top', 'Right', 'Bottom', 'Left'].map((side) => parseFloat(css[`border${side}Width`]) > 0 && css[`border${side}Color`]).find(Boolean),
    }
    for (const use in uses) {
      if (!uses[use]) continue
      const [r, g, b, a = 1] = (known[uses[use]] ??= rgba(uses[use]) ?? [0, 0, 0, 0])
      if (!a) continue
      const hex = '#' + [r, g, b, ...(a < 1 ? [a * 255] : [])].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
      const n = found.get(hex) ?? {}
      found.set(hex, n)
      n[use] = (n[use] ?? 0) + 1
    }
  }
  return [...found].map(([hex, n]) => [hex, n, Object.values(n).reduce((a, b) => a + b)]).sort((a, b) => b[2] - a[2])
}

export default {
  id: 'page-colors',
  title: 'Page Colors',
  about: 'List the colors this page uses for text, backgrounds and borders.',
  icon: 'palette',
  tags: ['Page'],
  items: [
    {
      title: 'Colors on This Page',
      keywords: ['palette', 'extract', 'hex', 'colour', 'css', 'used'],
      run() {
        const all = count()
        return {
          title: 'Page Colors',
          placeholder: 'text, background, border or hex',
          empty: 'No color found',
          list: all.map(([hex, n, total]) => ({
            title: hex,
            subtitle: Object.entries(n).map(([use, times]) => `${use} ${times}`).join(', '),
            hint: `${total}×`,
            icon: `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="${hex}" stroke="#8888"/></svg>`,
            copy: hex,
          })),
          actions: [{ title: 'Copy All Colors', icon: 'palette', run: () => ({ copy: all.map(([hex]) => hex).join('\n') }) }],
        }
      },
    },
  ],
}

export const demo = 'colors on this page'

const html = `<main style="background-color: rgb(255, 255, 255)">
  <p style="color: rgb(17, 24, 39)">a</p><p style="color: rgb(17, 24, 39); background-color: rgba(0, 0, 0, 0)">b</p>
  <p style="color: rgb(255, 0, 0)"> </p>
  <hr style="border: 1px solid rgb(17, 24, 39)"><i style="background-color: rgba(34, 211, 238, 0.5)"></i></main>`
export const tests = [
  { html, item: 0, rows: 3, first: '#111827', shows: ['text 2, border 1', '3×', '#ffffff\nbackground 1', '#22d3ee80'], then: { pick: 0, copies: '#111827' } },
  { html, item: 0, type: 'border', rows: 1 },
  { html, item: 0, action: 'All Colors', copies: '#111827\n#ffffff\n#22d3ee80' },
  {
    html: '<script style="color: rgb(1, 2, 3)">1</script><p style="border-bottom: 1px solid rgb(4, 5, 6)"></p>',
    item: 0,
    rows: 1,
    first: '#040506',
  },
  {
    html: '<p>x</p>',
    // A site that writes its colors in oklch().
    before: ({ window }) => void Object.assign(window, { getComputedStyle: (el) => ({ color: el.localName === 'p' ? 'oklch(0.7 0.1 200)' : 'color(srgb 0.2 1.2 -0.1)' }) }),
    item: 0,
    rows: 1,
    first: '#33ff00',
  },
  { html: '<p></p>', item: 0, rows: 0, shows: 'No color found' },
  {
    before: ({ document }) => {
      const use = { color: { 'rgb(31, 41, 55)': 24, 'rgb(107, 114, 128)': 11, 'rgb(37, 99, 235)': 7, 'rgb(255, 255, 255)': 3 }, 'background-color': { 'rgb(255, 255, 255)': 4, 'rgb(243, 244, 246)': 6, 'rgb(37, 99, 235)': 3 }, 'border-top': { '1px solid rgb(229, 231, 235)': 9 } }
      for (const [name, all] of Object.entries(use)) for (const [value, n] of Object.entries(all)) for (let i = 0; i < n; i++) {
        const p = document.createElement('p')
        p.setAttribute('style', `${name}: ${value}`)
        if (name === 'color') p.textContent = 'Text'
        document.body.append(p)
      }
    },
    item: 0, rows: 6, first: '#1f2937', shows: '#2563eb\ntext 7, background 3', preview: true,
  },
]
