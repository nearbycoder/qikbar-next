/** Ten digits, or more for numbers with a long whole part. */
const short = (n) => String(+n.toPrecision(Math.min(15, Math.max(10, String(Math.trunc(n)).length + 4))))

/** Numbers in pasted text. Commas separate, unless spaces or semicolons do that already: "1,200 950". */
function read(text) {
  if (/\d[,;]?\s+\S|;/.test(text)) text = text.replace(/\b\d{1,3}(,\d{3})+\b/g, (n) => n.replaceAll(',', ''))
  return (text.match(/(?<![\d.])[-−]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/gi) ?? []).map((n) => +n.replace('−', '-'))
}

function rows(query) {
  const all = read(query).sort((a, b) => a - b)
  const n = all.length
  if (!n) return []
  const sum = all.reduce((a, b) => a + b)
  const mean = sum / n
  const squares = all.reduce((s, v) => s + (v - mean) ** 2, 0)
  const at = (p, i = (n - 1) * p, low = Math.floor(i)) => all[low] + (i - low) * ((all[low + 1] ?? 0) - all[low])
  const counts = new Map()
  for (const v of all) counts.set(v, (counts.get(v) ?? 0) + 1)
  const most = Math.max(...counts.values())
  const row = (title, hint) => ({ id: hint, title: typeof title === 'string' ? title : short(title), hint, copy: typeof title === 'string' ? title : short(title) })
  return [
    row(mean, 'Mean'),
    row(at(0.5), 'Median'),
    most > 1 && counts.size > 1 && row([...counts].filter(([, k]) => k === most).map(([v]) => v).join(', '), `Mode, ${most} times`),
    n > 1 && row(Math.sqrt(squares / (n - 1)), 'Standard deviation, sample'),
    row(Math.sqrt(squares / n), 'Standard deviation, population'),
    n > 1 && row(squares / (n - 1), 'Variance, sample'),
    row(sum, 'Sum'),
    row(n, 'Count'),
    row(all[0], 'Smallest'),
    row(all[n - 1], 'Largest'),
    row(all[n - 1] - all[0], 'Range'),
    row(`${short(at(0.25))} to ${short(at(0.75))}`, 'Middle half (quartiles)'),
  ].filter(Boolean)
}

export default {
  id: 'statistics',
  title: 'Statistics',
  about: 'Mean, median, mode, deviation and more of the numbers you type, paste or select.',
  icon: 'chart',
  tags: ['Math'],
  items: [
    {
      title: 'Statistics of Numbers',
      keywords: ['mean', 'average', 'median', 'mode', 'standard deviation', 'variance', 'sum', 'range'],
      run: ({ selection }) => ({ title: 'Statistics', placeholder: 'Type or paste numbers', empty: 'Type or paste numbers with spaces or commas between them', wait: 0, query: selection.slice(0, 1e5), list: rows }),
    },
  ],
  sources: [{ match: /^(stats|statistics|mean|average|avg|median|stdev)( of)?[\s:(]+[-−\d.][-−\d.,;\s)]*$/i, top: true, search: rows }],
}

export const demo = 'average 4 8 15 16 23 42'
export const tests = [
  { query: 'average 4 8 15 16 23 42', rows: 8, first: '18', shows: ['15.5', '13.49073756', '12.31530213', '182', '108'], then: { pick: 0, copies: '18' } },
  { item: 0, rows: 0, shows: 'Type or paste numbers' },
  { item: 0, type: '2, 4, 4, 4, 5, 5, 7, 9', rows: 12, first: '5', shows: ['4.5', 'Mode, 3 times', '2.138089935', '4.571428571', 'population', '4 to 5.5', 'Range'] },
  { selection: '1,200\n950\n1,050', item: 0, first: '1066.666667', shows: '3200' },
  { item: 0, type: '-3 -1 1', first: '-1' },
  { query: 'average 100,200,300', first: '200' },
  { item: 0, type: '1,200, 1,300', first: '1250' },
  { item: 0, type: '12345678901 12345678903', first: '12345678902', shows: '24691357804' },
  { item: 0, type: '7', rows: 9, shows: '7 to 7' },
  { item: 0, type: '1 1 2 2', shows: '1, 2' },
  { item: 0, type: 'none', rows: 0 },
  { query: 'average order value', rows: 0 },
]
