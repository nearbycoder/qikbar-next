const read = (text) =>
  text.trim().split(/\s*[\n;]\s*/).filter(Boolean).map((line) => line.split(/[\s,]+/).filter(Boolean).map(Number))
const good = (m) => m.length && m[0].length && m.every((r) => r.length === m[0].length && r.every(Number.isFinite))
const check = (text) => (!text || good(read(text)) ? '' : 'Type one row per line, with the same count of numbers in each')

const flip = (m) => m[0].map((_, i) => m.map((r) => r[i]))
const multiply = (a, b) => a.map((r) => flip(b).map((c) => r.reduce((sum, v, i) => sum + v * c[i], 0)))
const each = (a, b, f) => a.map((r, i) => r.map((v, j) => f(v, b[i][j])))

/** Determinant and inverse by Gauss–Jordan elimination. */
function solve(m) {
  const n = m.length
  const w = m.map((r, i) => [...r, ...r.map((_, j) => +(i === j))])
  // Smaller pivots are rounding errors of zero.
  const tiny = Math.max(...m.flat().map(Math.abs)) * 1e-13
  let det = 1
  for (let c = 0; c < n; c++) {
    let p = c
    for (let i = c; i < n; i++) if (Math.abs(w[i][c]) > Math.abs(w[p][c])) p = i
    if (Math.abs(w[p][c]) <= tiny) return { det: 0 }
    if (p !== c) {
      ;[w[p], w[c]] = [w[c], w[p]]
      det = -det
    }
    const top = w[c][c]
    det *= top
    w[c] = w[c].map((v) => v / top)
    for (let i = 0; i < n; i++) if (i !== c) w[i] = each([w[i]], [w[c]], (x, y) => x - w[i][c] * y)[0]
  }
  return { det, inverse: w.map((r) => r.slice(n)) }
}

/** Numbers that are tiny next to the largest one are rounding errors of zero. */
const text = (m) => {
  const tiny = Math.max(...m.flat().map(Math.abs)) * 1e-14
  return m.map((r) => r.map((v) => (Math.abs(v) <= tiny ? '0' : String(+v.toPrecision(10)))).join(' ')).join('\n')
}
const row = (title, m, hint) => ({ title, subtitle: text(m).replaceAll('\n', ' ; ').slice(0, 80), hint: hint ?? `${m.length} × ${m[0].length}`, copy: text(m), detail: '```\n' + text(m) + '\n```' })

export default {
  id: 'matrix-calculator',
  title: 'Matrix Calculator',
  about: 'Add and multiply matrices, or get the determinant, inverse and transpose.',
  icon: 'grid',
  tags: ['Math'],
  items: [
    {
      title: 'Matrix Calculator',
      keywords: ['determinant', 'inverse', 'transpose', 'multiply', 'linear algebra'],
      run: () => ({
        title: 'Matrix Calculator',
        button: 'Calculate',
        form: [
          { name: 'a', label: 'A', type: 'textarea', placeholder: '1 2\n3 4', help: 'One row per line, with spaces between the numbers.', check },
          { name: 'b', label: 'B', type: 'textarea', help: 'Leave it empty for the determinant and inverse of A.', optional: true, check },
        ],
        submit(values) {
          const a = read(values.a)
          const b = read(values.b)
          const list = []
          if (b[0]) {
            const same = a.length === b.length && a[0].length === b[0].length
            if (a[0].length === b.length) list.push(row('A × B', multiply(a, b)))
            if (b[0].length === a.length) list.push(row('B × A', multiply(b, a)))
            if (same) list.push(row('A + B', each(a, b, (x, y) => x + y)), row('A − B', each(a, b, (x, y) => x - y)))
            if (!list[0]) throw new Error(`A is ${a.length} × ${a[0].length} and B is ${b.length} × ${b[0].length}, so they can’t be added or multiplied`)
          } else {
            if (a.length === a[0].length) {
              const { det, inverse } = solve(a)
              list.push(row('Determinant', [[det]], ''), inverse ? row('Inverse', inverse) : { ...row('Determinant', [[0]]), title: 'No inverse', subtitle: 'The determinant is 0', hint: '' }, row('Square', multiply(a, a)))
            }
            list.push(row('Transpose', flip(a)))
          }
          return { title: 'Result', split: true, list }
        },
      }),
    },
  ],
}

export const demo = 'matrix calculator'
export const tests = [
  { item: 0, submit: { a: '1 2\n3 4' }, rows: 4, shows: ['-2', '-2 1 ; 1.5 -0.5', '7 10 ; 15 22', '1 3 ; 2 4'], then: { pick: 'Inverse', copies: '-2 1\n1.5 -0.5' } },
  { item: 0, submit: { a: '1 2 3\n4 5 6\n7 8 9' }, shows: ['No inverse', 'The determinant is 0'] },
  { item: 0, submit: { a: '2 -1 0; -1 2 -1; 0 -1 2' }, then: [{ select: 'Determinant', shows: '4' }, { pick: 'Inverse', copies: '0.75 0.5 0.25\n0.5 1 0.5\n0.25 0.5 0.75' }] },
  { item: 0, submit: { a: '0.0000001 0\n0 0.0000001' }, then: { pick: 'Determinant', copies: '1e-14' } },
  { item: 0, submit: { a: '0 1\n1 0' }, then: { pick: 'Determinant', copies: '-1' } },
  { item: 0, submit: { a: '1 2\n3 4', b: '5 6\n7 8' }, rows: 4, shows: ['19 22 ; 43 50', '23 34 ; 31 46', '6 8 ; 10 12', '-4 -4 ; -4 -4'] },
  { item: 0, submit: { a: '1 2 3', b: '4\n5\n6' }, rows: 2, first: 'A × B', shows: ['32', '4 8 12 ; 5 10 15 ; 6 12 18'] },
  { item: 0, submit: { a: '1 2 3' }, rows: 1, first: 'Transpose' },
  { item: 0, submit: { a: '1 2 3', b: '1 2' }, fails: 'A is 1 × 3 and B is 1 × 2' },
  { item: 0, submit: { a: '1 2\n3' }, shows: 'Type one row per line' },
  { item: 0, submit: { a: '1 b' }, shows: 'Type one row per line' },
]
