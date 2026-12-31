const EDITORS = /^(xmlns:)?(inkscape|sodipodi|sketch|serif|rdf|cc|dc)(:|$)/

function tidy(node, decimals) {
  for (const el of [...node.childNodes]) {
    const text = el.nodeType === 3
    // Spaces matter inside text and styles, and nowhere else.
    if (el.nodeType === 8 || el.nodeName === 'metadata' || EDITORS.test(el.nodeName) || (text && !el.data.trim() && !node.closest('text, style, foreignObject'))) el.remove()
    else if (!text) {
      tidy(el, decimals)
      if (/^(g|defs)$/.test(el.nodeName) && !el.childNodes.length && !el.attributes.length) el.remove()
    }
  }
  for (const { name, value } of [...(node.attributes ?? [])]) {
    if (EDITORS.test(name)) node.removeAttribute(name)
    else if (/^(d|points|[cfr]?[xyr][12]?|width|height)$/.test(name)) {
      // Digits are cut off, not rounded: an arc may be written as “01.5”, where 0 and 1 are flags.
      const short = decimals ? value.replace(RegExp(`(\\.\\d{${decimals}})\\d+`, 'g'), '$1') : value
      node.setAttribute(name, short.trim().replace(/\s+/g, ' '))
    }
  }
}

export default {
  id: 'svg-optimize',
  title: 'SVG Cleaner',
  about: 'Remove comments, editor data and extra digits from SVG code. Nothing is uploaded.',
  icon: 'sparkles',
  tags: ['Design'],
  items: [
    {
      title: 'Optimize SVG',
      keywords: ['svgo', 'minify', 'clean', 'compress', 'smaller', 'inkscape', 'illustrator', 'figma'],
      run: () => ({
        title: 'Optimize SVG',
        button: 'Copy Clean SVG',
        form: [
          { name: 'svg', label: 'SVG code', type: 'textarea', placeholder: '<svg …>' },
          { name: 'decimals', label: 'Digits after the decimal point', type: 'select', value: '3', options: ['3', '2', '1', { title: 'Keep all', value: '0' }] },
        ],
        submit({ svg, decimals }) {
          const doc = new DOMParser().parseFromString(svg.trim(), 'image/svg+xml')
          const root = doc.documentElement
          if (root?.nodeName !== 'svg' || doc.querySelector('parsererror')) throw new Error('This is not complete SVG code. Paste everything from <svg to </svg>.')
          tidy(root, +decimals)
          const copy = new XMLSerializer().serializeToString(root)
          const saved = Math.round(100 - (100 * copy.length) / svg.length)
          return { copy, toast: saved > 0 ? `Copied, ${saved}% smaller` : 'Copied. It was already small.' }
        },
      }),
    },
  ],
}

export const demo = 'optimize svg'

const messy = `<?xml version="1.0"?>
<!-- Created with Inkscape -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="urn:inkscape" viewBox="0 0 24 24" inkscape:version="1.3">
  <metadata>old</metadata>
  <title>Star</title>
  <g></g>
  <g class="keep"></g>
  <path d="M1.123456 2
    a1 1 0 01.567891.5" transform="scale(0.0123456)"/>
  <text x="1.99999">1.99999 <tspan>a</tspan> <tspan>b</tspan></text>
</svg>`
export const tests = [
  {
    item: 0,
    submit: { svg: messy },
    copies:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><title>Star</title><g class="keep"/><path d="M1.123 2 a1 1 0 01.567.5" transform="scale(0.0123456)"/><text x="1.999">1.99999 <tspan>a</tspan> <tspan>b</tspan></text></svg>',
    shows: /\d\d% smaller/,
  },
  { item: 0, submit: { svg: '<svg xmlns="http://www.w3.org/2000/svg"><path d="M.12345 0"/></svg>', decimals: '0' }, copies: '<svg xmlns="http://www.w3.org/2000/svg"><path d="M.12345 0"/></svg>', shows: 'already small' },
  { item: 0, submit: { svg: 'a picture' }, fails: 'not complete SVG' },
]
