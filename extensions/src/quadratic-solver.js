const short = (n) => String(+n.toPrecision(10) || 0)

/** [a, b, c] of an equation, or of three plain numbers. */
function read(query) {
  const plain = query.trim().split(/[\s,;]+/)
  if (plain.length === 3 && plain.every((n) => n && !isNaN(n))) return plain.map(Number)
  const sum = [0, 0, 0]
  const sides = query.toLowerCase().replace(/\^2|\*\*2/g, '²').replace(/[\s*]/g, '').replaceAll('−', '-').split('=')
  if (sides.length > 2) return
  for (const [i, side] of sides.entries())
    for (const term of side.split(/(?=[-+])/)) {
      const [, sign, number, x] = term.match(/^([-+]?)(\d*\.?\d*)(x²?)?$/) ?? []
      if (!number && !x) return
      sum[x ? 2 - x.length : 2] += (sign === '-' ? -1 : 1) * (number || 1) * (i ? -1 : 1)
    }
  return sum
}

function rows(query) {
  const [a, b, c] = read(query) ?? []
  if (!a) return []
  const exact = b * b - 4 * a * c
  // Rounding errors would make two roots out of a double one.
  const d = Math.abs(exact) <= 1e-15 * (b * b + Math.abs(4 * a * c)) ? 0 : exact
  const middle = -b / (2 * a)
  const row = (title, hint) => ({ id: hint, title, hint, copy: title.replace('x = ', '') })
  let roots
  if (d > 0) {
    // This way no two nearly equal numbers are subtracted.
    const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(d)) / 2
    roots = [q / a, c / q].sort((x, y) => x - y).map(short)
  } else if (d) roots = ['-', '+'].map((sign) => (middle ? `${short(middle)} ${sign} ` : sign.replace('+', '')) + short(Math.sqrt(-d) / Math.abs(2 * a)) + 'i')
  else roots = [short(middle)]
  return [
    ...roots.map((r, i) => row('x = ' + r, roots[1] ? `Root ${i + 1}` : 'Double root')),
    row(short(d), `Discriminant: ${d > 0 ? 'two real roots' : d ? 'no real roots' : 'one real root'}`),
    row(`(${short(middle)}, ${short(-d / (4 * a))})`, a > 0 ? 'Lowest point' : 'Highest point'),
  ]
}

export default {
  id: 'quadratic-solver',
  title: 'Quadratic Equation Solver',
  about: 'Solve ax² + bx + c = 0, with complex roots, discriminant and vertex.',
  icon: 'calculator',
  tags: ['Math'],
  items: [
    {
      title: 'Solve Quadratic Equation',
      keywords: ['roots', 'parabola', 'discriminant', 'vertex', 'polynomial'],
      run: () => ({ title: 'Quadratic Equation', placeholder: 'x^2 - 5x + 6 = 0', empty: 'Type an equation with x^2, or the numbers a b c', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^[-+−\d.x²^*\s]*x(²|\^2|\*\*2)[-+−\d.x²^*\s]*=[-+−\d.x²^*\s]+$/i, top: true, search: rows }],
}

export const demo = 'x^2 - 5x + 6 = 0'
export const tests = [
  { query: 'x^2 - 5x + 6 = 0', rows: 4, first: 'x = 2', shows: ['x = 3', 'two real roots', '(2.5, -0.25)', 'Lowest point'], preview: true, then: { pick: 1, copies: '3' } },
  { query: '2x² = 8', shows: ['x = -2', 'x = 2', '64'] },
  { item: 0, rows: 0, shows: 'Type an equation' },
  { item: 0, type: '1 2 5', first: 'x = -1 - 2i', shows: ['x = -1 + 2i', '-16', 'no real roots'] },
  { item: 0, type: '-x^2 + 4x - 4 = 0', rows: 3, first: 'x = 2', shows: ['Double root', 'Highest point', '(2, 0)'] },
  { item: 0, type: '3x + 2*x**2 = 5 - x^2 + 3x', shows: ['x = -1.290994449', 'x = 1.290994449'] },
  { item: 0, type: '1 -100000000 1', shows: 'x = 100000000', first: 'x = 1e-8' },
  { item: 0, type: 'x^2 - 0.2x + 0.01 = 0', first: 'x = 0.1', shows: ['Double root', '(0.1, 0)'] },
  { item: 0, type: 'x^2 + 4 = 0', first: 'x = -2i', shows: 'x = 2i' },
  { item: 0, type: '1 0 0', first: 'x = 0', rows: 3 },
  { item: 0, type: '0 2 3', rows: 0 },
  { item: 0, type: 'x^2 + y = 3', rows: 0 },
  { item: 0, type: 'x^3 = 8', rows: 0 },
  { item: 0, type: 'x^2 = ', rows: 0 },
  { query: 'x^2', rows: 0 },
]
