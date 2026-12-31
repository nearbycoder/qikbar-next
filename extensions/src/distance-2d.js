const short = (n) => String(+n.toPrecision(10) || 0)

function rows(query) {
  const n = (query.match(/(?<![\d.])[-−]?(\d+\.?\d*|\.\d+)/g) ?? []).map((v) => +v.replace('−', '-'))
  if (n.length !== 4 && n.length !== 6) return []
  const half = n.length / 2
  const from = n.slice(0, half)
  const to = n.slice(half)
  const by = to.map((v, i) => v - from[i])
  const square = by.reduce((sum, v) => sum + v * v, 0)
  const row = (title, hint, subtitle) => ({ id: hint, title, hint, subtitle, copy: title })
  const out = [
    row(short(Math.sqrt(square)), 'Distance', `= √${short(square)}`),
    row(`(${from.map((v, i) => short((v + to[i]) / 2)).join(', ')})`, 'Midpoint'),
    row(short(by.reduce((sum, v) => sum + Math.abs(v), 0)), 'Manhattan'),
  ]
  if (half < 3 && square) {
    const [x, y] = by
    let start = from[1] - (y / x) * from[0]
    // Binary fractions leave dust where the line meets zero.
    if (Math.abs(start) < 1e-12 * Math.abs(from[1])) start = 0
    out.push(
      row(x ? `y = ${short(y / x)}x ${start < 0 ? '-' : '+'} ${short(Math.abs(start))}` : `x = ${from[0]}`, 'Line', x ? `Slope ${short(y / x)}` : 'No slope'),
      row(short((Math.atan2(y, x) * 180) / Math.PI) + '°', 'Angle'),
    )
  }
  return out
}

export default {
  id: 'distance-2d',
  title: 'Distance Between Points',
  about: 'Distance, midpoint and line of two points in 2D or 3D.',
  icon: 'ruler',
  tags: ['Math'],
  items: [
    {
      title: 'Distance Between Points',
      keywords: ['midpoint', 'slope', '3d'],
      run: () => ({ title: 'Two Points', placeholder: '(1, 2) (4, 6)', empty: 'Type two points, each with two or three numbers', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^(distance|midpoint|slope)( of| from)? \(?[-−\d.][-−\d.,\s()]*(to[-−\d.,\s()]+)?$/i, top: true, search: rows }],
}

export const demo = 'distance (1,2) (4,6)'
export const tests = [
  { query: 'distance (1,2) (4,6)', rows: 5, first: '5', shows: ['= √25', '(2.5, 4)', '7', 'y = 1.333333333x + 0.6666666667', '53.13010235°'], then: { pick: 0, copies: '5' } },
  { query: 'distance from 0,0 to 1,1', first: '1.414213562', shows: ['y = 1x + 0', '45°'] },
  { item: 0, rows: 0, shows: 'Type two points' },
  { item: 0, type: '1 2 3  3 4 4', rows: 3, first: '3', shows: '(2, 3, 3.5)' },
  { item: 0, type: '2,-1 2,5', shows: ['x = 2', 'No slope', '90°'] },
  { item: 0, type: '0.7 2.1 0.9 2.7', shows: 'y = 3x + 0' },
  { item: 0, type: '1 1 1 1', rows: 3, first: '0' },
  { item: 0, type: '-3,-2 -1,-6', shows: ['y = -2x - 8', '(-2, -4)', '-63.43494882°'] },
  { item: 0, type: '1 2 3', rows: 0 },
  { query: 'distance 5 km', rows: 0 },
]
