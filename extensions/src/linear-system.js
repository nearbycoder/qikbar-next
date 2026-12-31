const short = (n) => String(+n.toPrecision(10) || 0)
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))

/** The determinant, by the first row. */
const det = (m) => (m[1] ? m[0].reduce((sum, v, i) => sum + (i % 2 ? -v : v) * det(m.slice(1).map((r) => r.filter((_, j) => j !== i))), 0) : m[0][0])

/** "2x + y = 5" as { x: 2, y: 1, '': 5 }, or nothing. */
function read(equation) {
  const sides = equation.toLowerCase().replaceAll('−', '-').replace(/[\s*·]/g, '').split('=')
  const out = { '': 0 }
  if (sides.length !== 2) return
  for (const [i, side] of sides.entries())
    for (const term of side.split(/(?=[-+])/)) {
      const [, sign, number, name] = term.match(/^([-+]?)(\d+\.?\d*|\.\d+|)([a-z]?)$/) ?? []
      if (!number && !name) return
      out[name] = (out[name] ?? 0) + (sign === '-' ? -1 : 1) * (number || 1) * (!i === !name ? -1 : 1)
    }
  return out
}

function rows(query) {
  const all = query.split(/[;,\n]|\band\b/).filter((e) => e.trim()).map(read)
  if (!all[1] || !all.every(Boolean)) return []
  const names = [...new Set(all.flatMap(Object.keys))].filter(Boolean).sort()
  if (names.length !== all.length || all.length > 4) throw new Error(`Type as many equations as unknowns, up to 4. Now there are ${all.length} with ${names.length} unknown${names[1] ? 's' : ''}.`)
  const matrix = all.map((e) => names.map((n) => e[n] ?? 0))
  const base = det(matrix)
  // Rounding errors of zero are small next to the numbers typed.
  const size = matrix.reduce((all, r) => all * Math.max(...r.map(Math.abs)), 1)
  if (Math.abs(base) <= 1e-12 * size) throw new Error('There is no single solution: the equations repeat or contradict each other')
  // Cramer’s rule keeps whole numbers whole, so the fractions are exact.
  const values = names.map((_, i) => det(matrix.map((r, k) => r.map((v, j) => (j === i ? all[k][''] : v)))))
  const text = names.map((n, i) => `${n} = ${short(values[i] / base)}`)
  return text.map((title, i) => {
    const by = gcd(values[i], base) * Math.sign(base)
    return {
      id: names[i],
      title,
      subtitle: Number.isInteger(base) && Number.isInteger(values[i]) && values[i] % base ? `= ${values[i] / by}/${base / by}` : undefined,
      copy: title.slice(4),
      actions: [{ title: 'Copy All', icon: 'copy', run: () => ({ copy: text.join(', ') }) }],
    }
  })
}

export default {
  id: 'linear-system',
  title: 'Linear Equation Solver',
  about: 'Solve two, three or four linear equations with as many unknowns.',
  icon: 'calculator',
  tags: ['Math'],
  items: [
    {
      title: 'Solve Linear Equations',
      keywords: ['system', 'simultaneous', 'unknowns', 'x y z', 'algebra'],
      run: () => ({ title: 'Linear Equations', placeholder: '2x + y = 5; x - y = 1', empty: 'Type the equations with a semicolon between them, such as 2x + y = 5; x - y = 1', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^[-+−*·\d.\sxyz]+=[-+−*·\d.\sxyz]+([;,]|and)[-+−*·\d.\sxyz=;,and]+$/i, top: true, search: rows }],
}

export const demo = '2x + y = 5; x - y = 1'
export const tests = [
  { query: '2x + y = 5; x - y = 1', rows: 2, first: 'x = 2', shows: 'y = 1', then: { pick: 0, copies: '2' } },
  { query: '3x + 2y = 1 and x = y', shows: ['x = 0.2', '= 1/5'] },
  { item: 0, rows: 0, shows: 'Type the equations' },
  { item: 0, type: 'x + y + z = 6; 2y + 5z = -4; 2x + 5y - z = 27', first: 'x = 5', shows: ['y = 3', 'z = -2'], then: { action: 'Copy All', copies: 'x = 5, y = 3, z = -2' } },
  { item: 0, type: '7a = 1 - b; b - 2a = 0.5 + 2', shows: ['a = -0.1666666667', 'b = 2.166666667'] },
  { item: 0, type: '7p - 3q = 1, p + q = 1', shows: ['p = 0.4', '= 2/5', 'q = 0.6', '= 3/5'] },
  { item: 0, type: 'x + y = 1; 2x + 2y = 2', fails: 'no single solution' },
  { item: 0, type: '1000.1x + 3000.3y = 1; 7000.7x + 21002.1y = 3', fails: 'no single solution' },
  { item: 0, type: '0.0000001x + 0.0000001y = 2; x - y = 0', first: 'x = 10000000' },
  { item: 0, type: '0.0000001x + 0.0000001y = 2; 0.0000001x - 0.0000001y = 0', first: 'x = 10000000' },
  { item: 0, type: 'x + y = 1; x = z', fails: 'Now there are 2 with 3 unknowns' },
  { item: 0, type: 'x + = 1; y = 2', rows: 0 },
  { query: '1, 2', rows: 0 },
  { query: 'x = 1', rows: 0 },
]
