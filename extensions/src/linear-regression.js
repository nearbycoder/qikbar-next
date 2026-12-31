const short = (n) => String(+n.toPrecision(6))
const line = (a, b) => `y = ${short(b)}x ${a < 0 ? '-' : '+'} ${short(Math.abs(a))}`

function rows(query) {
  // In columns of a table, a comma can only sit between thousands.
  if (/\t/.test(query)) query = query.replace(/(\d),(?=\d{3})/g, '$1')
  const all = (query.match(/(?<![\d.])[-−]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/gi) ?? []).map((n) => +n.replace('−', '-'))
  if (all.length < 4) return []
  if (all.length % 2) throw new Error('Every x needs a y: the count of numbers is odd')
  const x = all.filter((_, i) => i % 2 === 0)
  const y = all.filter((_, i) => i % 2)
  const n = x.length
  const mean = (v) => v.reduce((a, b) => a + b) / n
  // The mean of equal numbers can be off in the last digit.
  const [mx, my] = [x, y].map((v) => (v.every((a) => a === v[0]) ? v[0] : mean(v)))
  const cross = (u, mu, v, mv) => u.reduce((s, _, i) => s + (u[i] - mu) * (v[i] - mv), 0)
  const [xx, xy, yy] = [cross(x, mx, x, mx), cross(x, mx, y, my), cross(y, my, y, my)]
  if (!xx) throw new Error('All x values are the same, so no line fits')
  const b = xy / xx
  const cut = my - b * mx
  const a = Math.abs(cut) < 1e-12 * Math.abs(my) ? 0 : cut
  const r = yy ? xy / Math.sqrt(xx * yy) : 0
  const row = (title, hint) => ({ id: hint, title, hint, copy: title })
  return [
    row(line(a, b), `${n} points`),
    {
      title: 'Predict y for an x',
      icon: 'sparkles',
      args: [{ name: 'x', placeholder: 'x', type: 'number' }],
      run: ({ args }) => ({ copy: short(a + b * args.x), toast: `y = ${short(a + b * args.x)} at x = ${+args.x}. Copied.` }),
    },
    row(short(b), 'Slope'),
    row(short(a), 'Intercept'),
    yy && row(short(r * r), 'R², share of the variation explained'),
    yy && row(short(r), 'Correlation r'),
  ].filter(Boolean)
}

export default {
  id: 'linear-regression',
  title: 'Linear Regression',
  about: 'Fit a straight line to pairs of numbers, with R² and predictions.',
  icon: 'chart',
  tags: ['Math'],
  items: [
    {
      title: 'Linear Regression',
      keywords: ['trend line', 'correlation', 'least squares', 'fit', 'slope', 'r squared'],
      run: ({ selection }) => ({ title: 'Linear Regression', placeholder: 'x y pairs: 1 2, 2 3.9, 3 6.1', empty: 'Type or paste two or more pairs of x and y, such as two columns of a table', wait: 0, query: selection.slice(0, 1e5), list: rows }),
    },
  ],
}

export const demo = 'linear regression'
export const tests = [
  { item: 0, type: '1 2, 2 3, 3 5, 4 4, 5 6', rows: 6, first: 'y = 0.9x + 1.3', shows: ['0.81', '0.9', '5 points'], preview: true, then: { pick: 'Predict', args: { x: 10 }, copies: '10.3', shows: 'y = 10.3 at x = 10' } },
  { selection: '0\t5\n1\t3\n2\t1', item: 0, first: 'y = -2x + 5', shows: 'Slope' },
  { item: 0, type: '1 -1 2 -2', first: 'y = -1x + 0' },
  { item: 0, type: '1 4 2 4', first: 'y = 0x + 4', rows: 4 },
  { item: 0, type: '0.1 1 0.1 2 0.1 3', fails: 'All x values are the same' },
  { item: 0, type: '0.1 0.3 0.2 0.6 0.3 0.9', first: 'y = 3x + 0' },
  { selection: '1\t1,200\n2\t1,400', item: 0, first: 'y = 200x + 1000' },
  { item: 0, rows: 0, shows: 'two or more pairs' },
  { item: 0, type: '1 2 3 4 5', fails: 'the count of numbers is odd' },
  { item: 0, type: '2 1 2 5', fails: 'All x values are the same' },
  { item: 0, type: 'sales', rows: 0 },
]
