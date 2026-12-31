/** All visible text of the page as one string, and where each text node starts in it. */
function read() {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const parts = []
  let text = ''
  let last
  for (let node; (node = walk.nextNode()); ) {
    const el = node.parentElement
    if (el.closest('script, style, noscript, textarea') || el.checkVisibility?.({ visibilityProperty: true }) === false) continue
    const block = el.closest(':not(a, b, i, em, strong, span, code, mark, small, sub, sup)')
    // Words of two blocks are never one match, so something that is not a space goes between them.
    if (block !== last) text += '\0'
    last = block
    parts.push([text.length, node])
    text += node.data
  }
  return { text, parts }
}

function rows(query) {
  if (!query.trim()) return []
  const { text, parts } = read()
  const place = (index) => {
    const [start, node] = parts.findLast(([at]) => at <= index)
    return [node, index - start]
  }
  const pattern = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
  return [...text.matchAll(new RegExp(pattern, 'gi'))].slice(0, 500).map((m, i, all) => {
    const end = m.index + m[0].length
    return {
      id: String(i),
      title: (text.slice(Math.max(0, m.index - 40), m.index).split('\0').at(-1) + text.slice(m.index, end + 80).split('\0')[0]).replace(/\s+/g, ' ').trim(),
      hint: `${i + 1} of ${all.length}`,
      run() {
        const range = document.createRange()
        range.setStart(...place(m.index))
        // From the last character, so that a match never ends in the next block.
        const [node, at] = place(end - 1)
        range.setEnd(node, at + 1)
        getSelection().removeAllRanges()
        getSelection().addRange(range)
        range.startContainer.parentElement.scrollIntoView({ block: 'center' })
      },
    }
  })
}

export default {
  id: 'page-find',
  title: 'Find in Page',
  about: 'Search the page, see each match in its sentence and jump there.',
  icon: 'search',
  tags: ['Page'],
  items: [
    {
      title: 'Find in Page',
      keywords: ['ctrl f', 'jump'],
      run: () => ({ title: 'Find in Page', empty: 'Type text that is on this page', list: rows }),
    },
  ],
}

export const demo = 'find in page'

const html = '<h1>Bee facts</h1><p>A <b>be</b>e sleeps at\n  night.</p><p>Night falls.</p><script>bee()</script>'
export const tests = [
  { html, item: 0, rows: 0, shows: 'Type text' },
  { html, item: 0, type: 'bee', rows: 2, first: 'Bee facts', shows: ['A bee sleeps at night.', '1 of 2'] },
  {
    html,
    item: 0,
    type: 'bee sleeps at night',
    then: { pick: 0, check: ({ window }) => window.getSelection().toString().replace(/\s+/g, ' ') === 'bee sleeps at night' },
  },
  { html, item: 0, type: 'night', rows: 2 },
  { html, item: 0, type: 'facts A', rows: 0 },
  { html, item: 0, type: 'b.e', rows: 0, shows: 'Type text that is on this page' },
  {
    html: '<h1>Morning at the harbor</h1><p>The first boats leave the harbor at five.</p><p>By seven the market begins to fill.</p><p>Walk to the end of the harbor wall before breakfast.</p><p>In winter the harbor is quiet.</p>',
    item: 0, type: 'harbor', preview: true, rows: 4, first: 'Morning at the harbor', shows: '1 of 4',
  },
]
