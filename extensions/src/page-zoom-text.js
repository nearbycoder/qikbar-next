const PROPS = ['font-size', 'line-height']
/** Elements that were changed, with their own style and size from before. */
const changed = new Map()

function resize(factor) {
  // One by one, because strict pages refuse a whole style attribute.
  for (const [el, { style }] of changed) {
    for (const [i, [value, priority]] of style.entries()) el.style.setProperty(PROPS[i], value, priority)
    if (!el.getAttribute('style')) el.removeAttribute('style')
  }
  if (factor === 1) return changed.clear()
  // All sizes are read before one is changed, because children inherit from parents.
  for (const el of document.body.querySelectorAll('*'))
    if (!changed.has(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !el.closest('script, style, svg')) {
      const { fontSize, lineHeight } = getComputedStyle(el)
      changed.set(el, { style: PROPS.map((p) => [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]), size: parseFloat(fontSize), line: parseFloat(lineHeight) })
    }
  for (const [el, { size, line }] of changed) {
    if (!size) continue
    el.style.setProperty('font-size', size * factor + 'px', 'important')
    if (line) el.style.setProperty('line-height', String(line / size), 'important')
  }
}

export default {
  id: 'page-zoom-text',
  title: 'Text Size',
  about: 'Make only the text of the page larger or smaller, not its layout.',
  icon: 'text',
  tags: ['Page'],
  items: [
    {
      title: 'Text Size',
      keywords: ['larger', 'bigger', 'smaller', 'zoom', 'font size', 'increase', 'read'],
      run: () => ({
        title: 'Text Size',
        placeholder: 'Pick a size',
        list: [125, 150, 175, 200, 90, 80, 100].map((n) => ({
          title: n === 100 ? 'Normal' : `${n}%`,
          subtitle: n === 100 ? undefined : n > 100 ? 'Larger' : 'Smaller',
          icon: n === 100 ? 'undo' : n > 100 ? 'plus' : 'minus',
          run() {
            resize(n / 100)
            return { toast: n === 100 ? 'Text is back to normal' : `Text at ${n}%` }
          },
        })),
      }),
    },
  ],
}

export const demo = 'text size'

const html = '<style>p{font-size:20px;line-height:30px}</style><div style="color:red;font-size:18px">Hi <p>There <b>you</b></p></div>'
const size = ({ document }) => document.querySelector('p').style.fontSize
export const tests = [
  {
    html,
    item: 0,
    rows: 7,
    then: [
      { pick: '150%', shows: 'Text at 150%', check: (page) => size(page) === '30px' },
      // From the size of the page, not from the last choice.
      { item: 0, pick: '200%', check: (page) => size(page) === '40px' },
      { item: 0, pick: 'Normal', shows: 'back to normal', check: ({ document }) => !document.querySelector('p').hasAttribute('style') && document.querySelector('div').style.cssText.replaceAll(' ', '') === 'color:red;font-size:18px;' },
    ],
  },
  { html, item: 0, pick: '80%', check: ({ document }) => document.querySelector('p').style.lineHeight === '1.5' },
]
