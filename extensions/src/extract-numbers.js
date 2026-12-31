// A minus counts only at the start of a word, so 2024-05-01 has no negative numbers.
const NUMBER = /(?:(?<![\w)])[-−])?(?:(?:\d{1,3}(?:,\d{3})+(?!\d)|\d+)(?:\.\d+)?|(?<!\d)\.\d+)(?:e[+-]?\d+)?/gi

/** Hides rounding noise such as 0.30000000000000004. */
const clean = (n) => (Number.isInteger(n) ? n : Number(n.toPrecision(14)))

function rows(text) {
  const all = (text.match(NUMBER) ?? []).map((n) => Number(n.replaceAll(',', '').replace('−', '-'))).filter(Number.isFinite)
  if (!all.length) return []
  const sorted = all.toSorted((a, b) => a - b)
  const sum = all.reduce((a, b) => a + b)
  const mid = all.length / 2
  const facts = {
    Sum: sum,
    Average: sum / all.length,
    Median: (sorted[Math.ceil(mid) - 1] + sorted[Math.floor(mid)]) / 2,
    Lowest: sorted[0],
    Highest: sorted.at(-1),
    Count: all.length,
  }
  return [
    ...Object.entries(facts).map(([hint, n]) => ({ id: hint, title: clean(n).toLocaleString('en', { maximumSignificantDigits: 17 }), hint, icon: 'calculator', copy: String(clean(n)) })),
    { id: 'all', title: all.join(', ').slice(0, 200), hint: 'One per line', icon: 'list', copy: all.join('\n') },
  ]
}

export default {
  id: 'extract-numbers',
  title: 'Extract Numbers',
  about: 'Pull the numbers out of a text and see their sum, average and range.',
  icon: 'calculator',
  tags: ['Text'],
  items: [
    {
      title: 'Extract Numbers',
      keywords: ['sum', 'add up', 'total', 'average', 'mean', 'median', 'column'],
      run: ({ selection }) => ({
        title: 'Extract Numbers',
        placeholder: 'Paste text with numbers',
        empty: 'Paste text that has numbers in it, such as a table column',
        query: selection.replace(/\s+/g, ' ').trim(),
        wait: 0,
        list: rows,
      }),
    },
  ],
}

export const demo = 'extract numbers'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, rows: 0, shows: 'Paste text' },
  { item: 0, type: 'Rent $1,200.50, food -300 and 2x 0.1', rows: 7, first: '902.6', shows: ['225.65', '1.05', '-300', '1,200.5', '1200.5, -300, 2, 0.1'], then: { pick: -1, copies: '1200.5\n-300\n2\n0.1' } },
  { name: 'no rounding noise', item: 0, type: '0.1 .2', first: '0.3', then: { pick: 0, copies: '0.3' } },
  { name: 'dates and powers', item: 0, type: '2024-05-01 and 1.5e3', first: '3,530' },
  { selection: '10\n20\n60', item: 0, first: '90', shows: ['30', '20', '3'] },
  { name: 'long whole numbers', item: 0, type: '123456789012345', first: '123,456,789,012,345', then: { pick: 0, copies: '123456789012345' } },
  { name: 'tiny numbers', item: 0, type: '1e-12', first: '0.000000000001' },
  { item: 0, type: 'no numbers', rows: 0 },
  { item: 0, type: 'Rent 1,250, power 84.50, internet 39.99, food 410', first: '1,784.49', shows: ['446.12', '1,250'], preview: true },
])()
