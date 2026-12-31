const QUERY = /^([-−]?)(\d+\.?\d*|\.\d+)?\s*\*?\s*(pi|π)?(?:\s*\/\s*(\d+\.?\d*))?\s*(°|deg|degrees?|rad|radians?)?$/i
/** Squares of the well-known values. */
const EXACT = [[1 / 4, '1/2'], [1 / 2, '√2/2'], [3 / 4, '√3/2'], [1 / 3, '√3/3'], [3, '√3'], [2, '√2'], [4 / 3, '2√3/3']]
const near = (a, b) => Math.abs(a - b) < 1e-9
const short = (n) => String(+n.toPrecision(10))

function rows(query) {
  const [all, minus, number, pi, by = 1, unit] = query.trim().match(QUERY) ?? []
  if (!all || (!number && !pi) || !+by) return []
  const value = (((minus ? -1 : 1) * (number ?? 1)) / by) * (pi ? Math.PI : 1)
  const radians = pi || /^r/i.test(unit) ? value : (value * Math.PI) / 180
  const degrees = (radians * 180) / Math.PI
  const [sin, cos] = [Math.sin(radians), Math.cos(radians)].map((v) => (Math.abs(v) < 1e-15 * (1 + Math.abs(radians)) ? 0 : v))
  const row = (name, v) => {
    const exact = EXACT.find(([square]) => near(square, v * v))?.[1]
    const title = Number.isFinite(v) ? short(v) : 'No value'
    return { id: name, title, subtitle: exact && `= ${v < 0 ? '−' : ''}${exact}`, hint: name, copy: title }
  }
  return [
    row('sin', sin),
    row('cos', cos),
    row('tan', sin / cos),
    row('cot = 1/tan', cos / sin),
    row('sec = 1/cos', 1 / cos),
    row('csc = 1/sin', 1 / sin),
    { id: 'degrees', title: short(degrees) + '°', hint: 'Degrees', copy: short(degrees) },
    { id: 'radians', title: short(radians), subtitle: `= ${short(degrees / 180)}π`, hint: 'Radians', copy: short(radians) },
  ]
}

export default {
  id: 'trigonometry',
  title: 'Trigonometry',
  about: 'See sine, cosine, tangent and the rest for an angle, with exact values.',
  icon: '📐',
  tags: ['Math'],
  items: [
    {
      title: 'Trigonometry',
      keywords: ['sine', 'cosine', 'tangent', 'sin', 'cos', 'tan', 'angle', 'radians', 'degrees'],
      run: () => ({ title: 'Trigonometry', placeholder: '30, pi/6 or 0.5 rad', empty: 'Type an angle in degrees, or in radians such as pi/6 or 0.5 rad', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^(trig|angle) [-−\d.pi].*$/i, top: true, search: (query) => rows(query.replace(/^\w+ /, '')) }],
}

export const demo = 'trig 30°'
export const tests = [
  { query: 'trig 30°', rows: 8, first: '0.5', shows: ['= 1/2', '0.8660254038', '= √3/2', '0.5773502692', '= √3/3', '0.5235987756', '1.154700538'], then: { pick: 0, copies: '0.5' } },
  { item: 0, rows: 0, shows: 'Type an angle' },
  { item: 0, type: '90', first: '1', shows: ['No value', 'tan'] },
  { item: 0, type: '-pi/4', first: '-0.7071067812', shows: ['= −√2/2', '-45°', '= -0.25π'] },
  { item: 0, type: '1 rad', first: '0.8414709848', shows: '57.29577951°' },
  { item: 0, type: '2π/3', shows: ['120°', '-1.732050808', '= −√3'] },
  { item: 0, type: '180', first: '0', shows: ['-1', '3.141592654'] },
  { item: 0, type: '0.00000001', first: '1.745329252e-10' },
  { item: 0, type: '36000', first: '0' },
  { item: 0, type: 'steep', rows: 0 },
  { item: 0, type: '1/0', rows: 0 },
  { query: 'angle iron', rows: 0 },
]
