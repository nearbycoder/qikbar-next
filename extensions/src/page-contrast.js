/** Red, green and blue from 0 to 255, and opacity from 0 to 1, of a computed color. */
function rgba(color) {
  if (/^rgb/.test(color)) return color.match(/[\d.]+/g).map(Number)
  // The browser translates oklch(), color() and others.
  const el = document.body.appendChild(document.createElement('i'))
  el.style.color = `color-mix(in srgb, ${color}, ${color})`
  const found = getComputedStyle(el).color?.match(/-?[\d.]+(e-\d+)?/g)?.map((v, i) => (i < 3 ? 255 * Math.min(1, Math.max(0, v)) : +v))
  el.remove()
  return found
}

/** Scroll to an element and outline it for a moment. */
const show = (el) => {
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el.animate?.([{ outline: '4px solid #f43f5e', outlineOffset: '4px' }, { outline: '4px solid #f43f5e00', outlineOffset: '4px' }], 3000)
}

const text = (el) => el.textContent.replace(/\s+/g, ' ').trim()

const over = ([r, g, b, a = 1], back) => [r, g, b].map((v, i) => v * a + back[i] * (1 - a))
const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
const shine = (rgb) => rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0.05)

/** What is behind an element, or undefined when that is a picture. */
function behind(el, canvas) {
  if (!el) return canvas
  const { backgroundImage, backgroundColor } = getComputedStyle(el)
  if (backgroundImage && backgroundImage !== 'none') return
  const own = (backgroundColor && rgba(backgroundColor)) || [0, 0, 0, 0]
  if ((own[3] ?? 1) === 1) return own
  const back = behind(el.parentElement, canvas)
  return back && over(own, back)
}

/** One row for each pair of colors that is too close, with the first text that uses it. */
function problems() {
  const found = new Map()
  // White, or dark on pages with a dark color scheme.
  const canvas = rgba('Canvas') ?? [255, 255, 255]
  for (const el of document.body.querySelectorAll('*')) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || /^(script|style|noscript|option)$/.test(el.localName)) continue
    // Disabled controls and hidden text need no contrast.
    if (el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) === false || el.closest('[disabled], [aria-disabled=true], [aria-hidden=true]')) continue
    // Text for screen readers only is often one pixel in size.
    const { width, height } = el.getBoundingClientRect()
    if (width === 1 && height === 1) continue
    const css = getComputedStyle(el)
    const back = behind(el, canvas)
    if (!back || !css.color) continue
    const color = over(rgba(css.color), back)
    const [dark, light] = [color, back].map(shine).sort((a, b) => a - b)
    const size = parseFloat(css.fontSize)
    const need = size >= 24 || (size >= 18.66 && css.fontWeight >= 700) ? 3 : 4.5
    if (light / dark >= need) continue
    const id = `${hex(color)} on ${hex(back)}, needs ${need}:1`
    const row = found.get(id) ?? { id, title: text(el).slice(0, 120), subtitle: id, ratio: light / dark, n: 0, run: () => show(el) }
    row.n++
    found.set(id, row)
  }
  return [...found.values()].sort((a, b) => a.ratio - b.ratio)
}

export default {
  id: 'page-contrast',
  title: 'Page Contrast Check',
  about: 'Find text that is hard to read on its background (WCAG AA).',
  icon: 'eye',
  tags: ['Page'],
  items: [
    {
      title: 'Find Low Contrast Text',
      keywords: ['wcag', 'accessibility', 'a11y', 'colors', 'readable', 'ratio', 'aa', 'audit'],
      run() {
        const all = problems()
        if (!all.length) return { toast: 'All text passes WCAG AA. Text on pictures was not checked.' }
        return {
          title: 'Low Contrast Text',
          placeholder: 'Text or color',
          empty: 'No text matches',
          list: all.map(({ ratio, n, ...row }) => ({ ...row, hint: `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1${n > 1 ? `, ${n}×` : ''}`, icon: 'alert' })),
        }
      },
    },
  ],
}

export const demo = 'low contrast text'

const p = (css, text = 'Text', more = '') => `<p style="font-size: 16px; font-weight: 400; ${css}" ${more}>${text}</p>`
const html = /* @__PURE__ */ (() => [
  p('color: rgb(136, 136, 136)', 'Pale'),
  p('color: rgb(136, 136, 136)', 'Pale too'),
  p('color: rgb(118, 118, 118)', 'Just enough'),
  p('color: rgb(136, 136, 136); font-size: 24px', 'Large'),
  p('color: rgba(0, 0, 0, 0.3)', 'See-through'),
  p('color: rgb(200, 0, 0)', 'Disabled', 'aria-disabled="true"'),
  `<div style="background-color: rgb(0, 0, 0)"><div style="background-color: rgba(255, 255, 255, 0.5)">${p('color: rgb(255, 255, 255); font-size: 30px', 'On grey')}${p('color: rgb(0, 0, 0)', 'Fine')}</div></div>`,
  `<div style="background-image: url(/a.png)">${p('color: rgb(255, 255, 255)', 'On a picture')}</div>`,
].join(''))()
export const tests = /* @__PURE__ */ (() => [
  {
    html,
    before: ({ window }) => void (window.Element.prototype.scrollIntoView = function () { this.seen = true }),
    item: 0,
    rows: 2,
    // 30% black on white is #b3b3b3.
    shows: ['See-through\n#b3b3b3 on #ffffff, needs 4.5:1\n2.10:1', 'Pale\n#888888 on #ffffff, needs 4.5:1\n3.54:1, 2×'],
    then: { pick: 'Pale', closed: true, check: ({ document }) => document.querySelector('p').seen },
  },
  { html: `<div style="background-color: rgb(0, 0, 0)">${p('color: rgb(68, 68, 68); font-size: 24px')}</div>`, item: 0, rows: 1, shows: '#444444 on #000000, needs 3:1' },
  { html: p('color: rgb(136, 136, 136)'), before: ({ document }) => void (document.querySelector('p').getBoundingClientRect = () => ({ width: 1, height: 1 })), item: 0, shows: 'All text passes' },
  { html: p('color: rgb(0, 0, 0)'), item: 0, shows: 'All text passes' },
  {
    html: p('color: rgb(156, 163, 175)', 'Free returns within 30 days') + p('color: rgb(156, 163, 175)', 'Sold out') + p('color: rgb(249, 115, 22)', 'Only 3 left') + `<div style="background-color: rgb(34, 197, 94)">${p('color: rgb(255, 255, 255)', 'Add to cart')}</div>` + p('color: rgb(17, 24, 39)', 'Desk lamp'),
    item: 0, preview: true, rows: 3, first: 'Add to cart', shows: ['#ffffff on #22c55e, needs 4.5:1', 'Only 3 left', 'Free returns within 30 days\n#9ca3af on #ffffff'],
  },
])()
