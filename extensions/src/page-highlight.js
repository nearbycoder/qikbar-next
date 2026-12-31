let sheet

function clear() {
  CSS.highlights?.delete('qik-highlight')
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet)
}

/** All visible text of the page as one string, and where each text node starts in it. */
function read() {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const parts = []
  let text = ''
  let last
  for (let node; (node = walk.nextNode()); ) {
    const el = node.parentElement
    if (el.closest('script, style, noscript, textarea') || el.checkVisibility?.() === false) continue
    const block = el.closest(':not(a, b, i, em, strong, span, code, mark, small, sub, sup, u, s, q, cite, abbr)')
    // Words of two blocks are never one match, so something that is not a space goes between them.
    if (block !== last) text += '\0'
    last = block
    parts.push([text.length, node])
    text += node.data
  }
  return { text, parts }
}

function highlight(text) {
  if (!text) throw new Error('Type the text to highlight')
  if (!CSS.highlights) throw new Error('This browser can’t highlight text')
  const pattern = new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), 'gi')
  const { text: all, parts } = read()
  const ranges = [...all.matchAll(pattern)].map((m) => {
    const range = new Range()
    for (const [name, index] of [['setStart', m.index], ['setEnd', m.index + m[0].length]]) {
      // The end belongs to the text before it, so that a match never reaches into the next element.
      const [start, node] = parts.findLast(([at]) => (name === 'setEnd' ? at < index : at <= index))
      range[name](node, index - start)
    }
    return range
  })
  if (!ranges[0]) throw new Error(`“${text}” is not on this page`)
  clear()
  // The page itself is not changed: the browser paints over it.
  CSS.highlights.set('qik-highlight', new Highlight(...ranges))
  // Pages with a strict policy block <style> elements, but not this.
  sheet = new CSSStyleSheet()
  sheet.replaceSync('::highlight(qik-highlight){background:#ffe14d;color:#000}')
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  ranges[0].startContainer.parentElement.scrollIntoView({ block: 'center' })
  return ranges.length
}

export default {
  id: 'page-highlight',
  title: 'Highlight Text on Page',
  about: 'Mark a word or phrase everywhere on the page.',
  icon: '🖍️',
  tags: ['Page'],
  items: [
    {
      title: 'Highlight on Page',
      keywords: ['mark', 'word', 'phrase', 'find'],
      args: [{ name: 'text', placeholder: 'Text (selection)', optional: true }],
      run({ args, selection, toast, close }) {
        const n = highlight((args.text || selection).trim())
        close()
        toast({ title: `Matches highlighted: ${n}`, undo: clear })
      },
    },
    {
      title: 'Clear Highlights',
      keywords: ['remove'],
      quiet: true,
      run() {
        clear()
        return { toast: 'Highlights removed' }
      },
    },
  ],
}

export const demo = 'highlight on page'

const html = '<h1>Bee facts</h1><p>A bee and a <i>BEE</i>.</p><script>bee</script>'
const before = ({ window }) => {
  Object.defineProperty(window, 'CSS', { value: { highlights: new Map() }, configurable: true })
  Object.assign(window, { Highlight: class { constructor(...all) { this.all = all } } })
}
const marks = ({ window }) => window.CSS.highlights.get('qik-highlight')?.all.map(String)
export const tests = [
  { html, before, item: 0, args: { text: 'bee' }, shows: 'highlighted: 3', check: (page) => marks(page).join() === 'Bee,bee,BEE', then: { undo: true, check: (page) => !marks(page) && !page.document.adoptedStyleSheets.length } },
  { html: '<p>A <b>be</b>e <u hidden>x</u>rests</p><p>Now</p>', before, item: 0, args: { text: 'a bee' }, shows: 'highlighted: 1', check: (page) => marks(page).join() === 'A bee' && page.document.adoptedStyleSheets.length === 1 },
  { html: '<p>rests</p><p>Now</p>', before, item: 0, args: { text: 'restsnow' }, fails: 'is not on this page' },
  { html, before, selection: 'a  bee', item: 0, shows: 'highlighted: 2', check: (page) => marks(page).join() === 'A bee,a BEE', then: { item: 1, shows: 'Highlights removed', check: (page) => !marks(page) } },
  { html, before, item: 0, args: { text: 'wasp' }, fails: '“wasp” is not on this page' },
  { html, before, item: 0, fails: 'Type the text' },
  { html, before: ({ window }) => void Object.defineProperty(window, 'CSS', { value: {} }), item: 0, args: { text: 'bee' }, fails: 'can’t highlight' },
  // The same word as in the picture for the website.
  { html: '<h1>Morning at the harbor</h1><p>The first boats leave the harbor at five.</p><p>Walk to the end of the harbor wall.</p>', before, item: 0, args: { text: 'harbor' }, preview: true, shows: 'highlighted: 3' },
]
