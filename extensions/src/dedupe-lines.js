const loose = (line) => line.trim().replace(/\s+/g, ' ').toLowerCase()

/** Each different line once, with how often it occurs. */
function tally(lines, key = (l) => l) {
  const found = new Map()
  for (const line of lines) {
    const k = key(line)
    const seen = found.get(k)
    seen ? seen.count++ : found.set(k, { line, count: 1 })
  }
  return [...found.values()]
}

function results({ text }) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  const exact = tally(lines)
  const all = {
    'Each line once': exact,
    'Each line once, ignoring case and spaces': tally(lines, loose),
    'Only lines that repeat': exact.filter((x) => x.count > 1),
    'Only lines that occur once': exact.filter((x) => x.count === 1),
    'Each line with its count': exact.map((x) => ({ ...x, line: `${x.count}\t${x.line}` })),
  }
  return {
    title: `${lines.length} line${lines.length > 1 ? 's' : ''}`,
    placeholder: 'Choose what to keep',
    split: true,
    list: Object.entries(all).filter((x) => x[1].length).map(([title, rows]) => {
      const copy = rows.map((r) => r.line).join('\n')
      return { title, icon: 'filter', hint: String(rows.length), detail: '``````\n' + copy + '\n``````', copy }
    }),
  }
}

export default {
  id: 'dedupe-lines',
  title: 'Remove Duplicate Lines',
  about: 'Keep each line once, or find the ones that repeat.',
  icon: 'filter',
  tags: ['Text'],
  items: [
    {
      title: 'Remove Duplicate Lines',
      keywords: ['dedupe', 'unique', 'distinct', 'repeated', 'list', 'count'],
      run: ({ selection }) => ({
        title: 'Remove Duplicates',
        button: 'Find Duplicates',
        form: [{ name: 'text', label: 'Lines', type: 'textarea', value: selection, help: 'The order stays. Empty lines are dropped.' }],
        submit: results,
      }),
    },
  ],
}

export const demo = 'duplicate lines'
const text = 'b@x.com\na\n\nB@x.com \nb@x.com\r\nc'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { text: 'Milk\nEggs\nBread\nEggs\nCoffee\nMilk\nApples' }, preview: true, rows: 5, shows: ['7 lines', 'Milk\nEggs\nBread\nCoffee\nApples'] },
  { item: 0, submit: { text }, rows: 5, shows: ['5 lines', 'b@x.com\na\nB@x.com \nc'], then: { pick: 'Each line once', copies: 'b@x.com\na\nB@x.com \nc' } },
  { item: 0, submit: { text }, then: { pick: 'ignoring case', copies: 'b@x.com\na\nc' } },
  { item: 0, submit: { text }, then: { pick: 'that repeat', copies: 'b@x.com' } },
  { item: 0, submit: { text }, then: { pick: 'occur once', copies: 'a\nB@x.com \nc' } },
  { item: 0, submit: { text }, then: { pick: 'with its count', copies: '2\tb@x.com\n1\ta\n1\tB@x.com \n1\tc' } },
  { name: 'no duplicates', selection: 'a\nb', item: 0, submit: {}, rows: 4, hides: 'that repeat' },
  { item: 0, submit: {}, shows: 'Required' },
])()
