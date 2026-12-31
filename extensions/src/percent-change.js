const NUMBER = /(?:(?<!\d)[-−])?(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?(?!\d)|\d*\.?\d+)/g
const plain = (n) => String(+n.toPrecision(10))
const signed = (n) => (n > 0 ? '+' : '') + +(Math.abs(n) < 0.1 ? n.toPrecision(2) : n.toFixed(2)) + '%'

function rows(query) {
  const [from, to, more] = (query.match(NUMBER) ?? []).map((n) => +n.replaceAll(',', '').replace('−', '-'))
  if (to === undefined || more !== undefined) return []
  const row = (title, hint) => ({ id: hint, title, hint, copy: title.replace('× ', '') })
  return [
    // A change is measured against the size of the start, so −50 to −25 is a rise.
    from && row(signed(((to - from) / Math.abs(from)) * 100), `Change from ${from} to ${to}`),
    row((to > from ? '+' : '') + plain(to - from), 'Difference'),
    from && row('× ' + plain(to / from), 'Multiplied by'),
    from && row(+((to / from) * 100).toFixed(2) + '%', `${to} as a share of ${from}`),
    to && row(signed(((from - to) / Math.abs(to)) * 100), `Back from ${to} to ${from}`),
  ].filter(Boolean)
}

export default {
  id: 'percent-change',
  title: 'Percent Change',
  about: 'See by how many percent a number went up or down.',
  icon: 'percent',
  tags: ['Math'],
  items: [
    {
      title: 'Percent Change',
      keywords: ['percentage', 'increase', 'decrease', 'difference', 'growth'],
      run: () => ({ title: 'Percent Change', placeholder: 'Old and new number', empty: 'Type two numbers, such as 80 100', wait: 0, list: rows }),
    },
  ],
  sources: [
    {
      match: /^(?:%|percent(?:age)?) (?:change|increase|decrease|difference) .*\d/i,
      top: true,
      search: rows,
    },
  ],
}

export const demo = 'percent change 80 to 100'
export const tests = [
  { query: 'percent change 80 to 100', rows: 5, first: '+25%', shows: ['+20', '× 1.25', '125%', '-20%'], then: { pick: 0, copies: '+25%' } },
  { item: 0, rows: 0, shows: 'Type two numbers', then: { type: '1,200 → 900', first: '-25%', shows: ['-300', '× 0.75', '+33.33%'] } },
  { item: 0, type: '80 100', pick: '×', copies: '1.25' },
  { item: 0, type: '-50 to -25', first: '+50%' },
  { item: 0, type: '−50 −25', first: '+50%' },
  { item: 0, type: '9,5 10', rows: 0 },
  { item: 0, type: '100,000 100,001', first: '+0.001%' },
  { item: 0, type: '80-100', first: '+25%' },
  { item: 0, type: '0 5', rows: 2, first: '+5', shows: '-100%' },
  { item: 0, type: '3 3', first: '0%' },
  { item: 0, type: '0.1 0.3', shows: ['+200%', '+0.2'] },
  { item: 0, type: '1 2 3', rows: 0 },
  { query: 'percent change', rows: 0 },
  { query: '15% of 80', rows: 0 },
]
