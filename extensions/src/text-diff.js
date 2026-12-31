const MAX = 4000

/** Lines as [mark, text], from the longest common subsequence. */
function compare(a, b) {
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let end = 0
  while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end)) end++
  const x = a.slice(start, a.length - end)
  const y = b.slice(start, b.length - end)
  if (x.length > MAX || y.length > MAX) throw new Error(`These texts differ too much. Compare up to ${MAX} changed lines.`)

  // size[i][j]: how many lines x from i and y from j have in common, in order.
  const size = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1))
  for (let i = x.length; i--; ) for (let j = y.length; j--; ) size[i][j] = x[i] === y[j] ? size[i + 1][j + 1] + 1 : Math.max(size[i + 1][j], size[i][j + 1])

  const out = a.slice(0, start).map((l) => [' ', l])
  let j = 0
  for (let i = 0; i < x.length || j < y.length; ) {
    if (i < x.length && x[i] === y[j]) out.push([' ', x[i++]]), j++
    else if (i < x.length && (j >= y.length || size[i + 1][j] >= size[i][j + 1])) out.push(['-', x[i++]])
    else out.push(['+', y[j++]])
  }
  return [...out, ...a.slice(a.length - end).map((l) => [' ', l])]
}

function show({ before, after }) {
  const lines = compare(before.split(/\r?\n/), after.split(/\r?\n/))
  const count = (mark) => lines.filter((l) => l[0] === mark).length
  if (!count('+') && !count('-')) return { toast: 'The texts are the same' }
  let hidden = 0
  const out = []
  lines.forEach(([mark, text], i) => {
    // Three unchanged lines around each change are enough.
    if (lines.slice(Math.max(0, i - 3), i + 4).some((l) => l[0] !== ' ')) {
      if (hidden) out.push(`… ${hidden} unchanged`)
      hidden = 0
      out.push(`${mark} ${text}`)
    } else hidden++
  })
  if (hidden) out.push(`… ${hidden} unchanged`)
  const copy = out.join('\n')
  return {
    title: 'Differences',
    detail: '``````diff\n' + copy + '\n``````',
    meta: Object.entries({ 'Lines added': '+', 'Lines removed': '-', 'Lines unchanged': ' ' }).map(([label, mark]) => ({ label, value: String(count(mark)) })),
    copy,
  }
}

export default {
  id: 'text-diff',
  title: 'Compare Texts',
  about: 'Find the lines that differ between two texts.',
  icon: 'layers',
  tags: ['Text'],
  items: [
    {
      title: 'Compare Two Texts',
      keywords: ['diff', 'difference', 'changes', 'lines', 'versions'],
      run: ({ selection }) => ({
        title: 'Compare Texts',
        button: 'Compare',
        form: [
          { name: 'before', label: 'Before', type: 'textarea', value: selection },
          { name: 'after', label: 'After', type: 'textarea' },
        ],
        submit: show,
      }),
    },
  ],
}

export const demo = 'compare texts'
const many = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => `line ${from + i}`).join('\n')
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { before: 'a\nb\nc\nd', after: 'a\nc\nx\nd' }, shows: ['  a\n- b\n  c\n+ x\n  d', 'Lines added\n1', 'Lines unchanged\n3'], then: { enter: true, copies: '  a\n- b\n  c\n+ x\n  d' } },
  { item: 0, submit: { before: 'same\r\ntext', after: 'same\ntext' }, shows: 'The texts are the same', closed: true },
  { name: 'long unchanged parts', item: 0, submit: { before: many(1, 20), after: many(1, 9) + '\nnew\n' + many(11, 20) }, shows: ['… 6 unchanged\n  line 7\n  line 8\n  line 9\n- line 10\n+ new\n  line 11', 'line 13\n… 7 unchanged'], hides: 'line 14' },
  { name: 'nothing in common', item: 0, submit: { before: 'a', after: 'b\nc' }, shows: '- a\n+ b\n+ c' },
  { name: 'added at the end', item: 0, submit: { before: 'a\na', after: 'a\na\na' }, shows: ['Lines added\n1', 'Lines removed\n0'] },
  { name: 'too long', item: 0, submit: { before: many(1, 4001), after: many(5000, 5001) }, fails: 'up to 4000 changed lines' },
  { selection: 'old text', item: 0, shows: 'old text', then: { submit: {}, shows: 'After: Required' } },
  {
    item: 0,
    submit: { before: 'Lunch menu\nTomato soup, 6.50\nCaesar salad, 9.00\nApple pie, 5.00', after: 'Lunch menu\nTomato soup, 6.90\nCaesar salad, 9.00\nMushroom risotto, 12.50\nApple pie, 5.00' },
    shows: ['- Tomato soup, 6.50\n+ Tomato soup, 6.90', '+ Mushroom risotto, 12.50'],
    then: { enter: true, copies: /^  Lunch menu\n- Tomato/, preview: true },
  },
])()
