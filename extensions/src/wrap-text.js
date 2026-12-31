// The start of a line: spaces, then a comment or quote mark, or a bullet or number.
const START = /^(\s*)(?:(\/\/|#+|>|--)\s+|(?:[-*+•]|\d+[.)])\s+)?/

function wrap(text, width, join) {
  const blocks = []
  let last
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) {
      blocks.push((last = undefined))
      continue
    }
    const [lead, space, mark] = line.match(START)
    const bullet = !mark && lead !== space
    const words = line.slice(lead.length).trim()
    if (join && last && !bullet && last.mark === mark) last.text += ' ' + words
    else blocks.push((last = { mark, lead, text: words }))
  }
  return blocks.map((b) => {
    if (!b) return ''
    // Comments and quotes repeat their mark; text after a bullet lines up with its first word.
    const rest = b.mark ? b.lead : b.lead.replace(/\S/g, ' ')
    const lines = []
    let line = ''
    for (const word of b.text.split(/\s+/)) {
      if (line && b.lead.length + line.length + word.length >= width) {
        lines.push(line)
        line = ''
      }
      line += (line && ' ') + word
    }
    return b.lead + [...lines, line].join('\n' + rest)
  }).join('\n')
}

export default {
  id: 'wrap-text',
  title: 'Wrap Text',
  about: 'Break long lines at a width. Bullets, comments and quotes stay in shape.',
  icon: 'text',
  tags: ['Text'],
  items: [
    {
      title: 'Wrap Text',
      keywords: ['hard wrap', 'columns', 'line length', 'fold', 'reflow', '80', '72', 'commit', 'comment'],
      run: ({ selection }) => ({
        title: 'Wrap Text',
        button: 'Wrap',
        form: [
          { name: 'text', label: 'Text', type: 'textarea', value: selection },
          { name: 'width', label: 'Longest line', type: 'number', value: 80, check: (n) => (n >= 10 && n <= 1000 ? '' : 'Choose a width from 10 to 1000') },
          { name: 'join', label: 'Join short lines first', type: 'checkbox', value: true },
        ],
        submit({ text, width, join }) {
          const copy = wrap(text, width, join)
          return { title: `Wrapped at ${width}`, detail: '``````\n' + copy + '\n``````', copy }
        },
      }),
    },
  ],
}

export const demo = 'wrap text'
const wraps = (name, text, width, copies, join = true, preview) => ({ name, item: 0, submit: { text, width, join }, then: { enter: true, copies, preview } })
export const tests = /* @__PURE__ */ (() => [
  wraps('fills lines', 'one two\nthree four five\n\nsix', 13, 'one two three\nfour five\n\nsix'),
  wraps('exact width', 'aaaa bbbbb cc', 10, 'aaaa bbbbb\ncc'),
  wraps('only breaks', 'one\ntwo three four', 10, 'one\ntwo three\nfour', false),
  wraps('bullets', '- one two three\n  four\n- five', 10, '- one two\n  three\n  four\n- five'),
  wraps('comments', '  // one two\n  // three four\n  code', 14, '  // one two\n  // three\n  // four\n  code'),
  wraps('long word', 'a https://site.example/long b', 10, 'a\nhttps://site.example/long\nb'),
  { item: 0, submit: { text: 'a', width: 5 }, shows: 'from 10 to 1000' },
  { selection: 'picked text', item: 0, submit: {}, shows: ['Wrapped at 80', 'picked text'] },
  wraps(
    'a commit message', 'Load the images of a page only when they come near the screen. The first page is ready twice as fast on a slow phone.\n\n- Pictures at the top still load at once, so nothing jumps\n- Printing loads all of them first', 50,
    'Load the images of a page only when they come near\nthe screen. The first page is ready twice as fast\non a slow phone.\n\n- Pictures at the top still load at once, so\n  nothing jumps\n- Printing loads all of them first', true, true,
  ),
])()
