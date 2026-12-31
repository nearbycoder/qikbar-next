const RAD = Math.PI / 180
const short = (n) => String(n < 1 ? +n.toPrecision(4) : +n.toFixed(4))
const field = (name, label, placeholder) => ({ name, label, placeholder, type: 'number', optional: true, check: (v) => (v === undefined || v > 0 ? '' : 'Enter a number above 0') })

/** The angle opposite side a. */
const angle = (a, b, c) => Math.acos(Math.min(1, Math.max(-1, (b * b + c * c - a * a) / (2 * b * c)))) / RAD

/** Every triangle that fits, as three sides. */
function solve(sides, angles) {
  const known = angles.filter(Boolean)
  if (known.some((v) => v >= 180)) return []
  if (known.length > 1) {
    const all = angles.map((v) => v ?? 180 - known[0] - known[1])
    if (all.some((v) => v <= 0)) return []
    const i = sides.findIndex(Boolean)
    const ratio = sides[i] / Math.sin(all[i] * RAD)
    return [all.map((v) => ratio * Math.sin(v * RAD))]
  }
  if (known[0]) {
    const at = angles.findIndex(Boolean)
    const free = sides.findIndex((v) => !v)
    const cos = Math.cos(known[0] * RAD)
    const fill = (v) => sides.map((s) => s ?? v)
    const [p, q] = sides.filter((_, i) => i !== at && i !== free)
    if (at === free) return [fill(Math.sqrt(p * p + q * q - 2 * p * q * cos))]
    // The side opposite the angle is known: the law of cosines gives up to two answers.
    const root = sides[at] ** 2 - (p * Math.sin(known[0] * RAD)) ** 2
    const tiny = 1e-12 * p * p
    if (root < -tiny) return []
    // A right angle: rounding must not make two answers of one.
    const half = root < tiny ? 0 : Math.sqrt(root)
    return [...new Set([p * cos + half, p * cos - half])].filter((v) => v > 1e-9 * p).map(fill)
  }
  const [a, b, c] = sides
  return a < b + c && b < a + c && c < a + b ? [sides] : []
}

function submit(v) {
  const sides = [v.a, v.b, v.c]
  const angles = [v.A, v.B, v.C]
  if ([...sides, ...angles].filter(Boolean).length !== 3 || !sides.some(Boolean)) throw new Error('Fill in exactly three fields, at least one of them a side')
  const found = solve(sides, angles)
  if (!found[0]) throw new Error('No triangle has these sides and angles')
  return {
    title: 'Triangle',
    list: found.flatMap(([a, b, c], i) => {
      const all = [angle(a, b, c), angle(b, a, c), angle(c, a, b)]
      const largest = Math.max(...all)
      const kind = Math.abs(largest - 90) < 1e-6 ? 'right-angled' : largest > 90 ? 'obtuse' : 'acute'
      const section = found[1] ? `Answer ${i + 1} of 2, ${kind}` : `This triangle is ${kind}`
      const row = (hint, value, unit = '') => ({ id: hint + i, title: short(value) + unit, hint, section, copy: short(value) })
      return [
        row('Side a', a), row('Side b', b), row('Side c', c),
        row('Angle A', all[0], '°'), row('Angle B', all[1], '°'), row('Angle C', all[2], '°'),
        row('Area', (a * b * Math.sin(all[2] * RAD)) / 2), row('Perimeter', a + b + c),
      ]
    }),
  }
}

export default {
  id: 'triangle-solver',
  title: 'Triangle Solver',
  about: 'Find every side and angle of a triangle from three of them, at least one a side.',
  icon: '📐',
  tags: ['Math'],
  items: [
    {
      title: 'Solve Triangle',
      keywords: ['hypotenuse', 'pythagoras', 'sides', 'angles', 'geometry', 'law of cosines'],
      run: () => ({
        title: 'Triangle Solver',
        button: 'Solve',
        form: [
          field('a', 'Side a', '3'), field('b', 'Side b', '4'), field('c', 'Side c'),
          field('A', 'Angle A in degrees, opposite a'), field('B', 'Angle B, opposite b'), field('C', 'Angle C, opposite c', '90'),
        ],
        submit,
      }),
    },
  ],
}

export const demo = 'solve triangle'
export const tests = [
  { item: 0, submit: { a: 3, b: 4, C: 90 }, preview: true, rows: 8, first: '3', shows: ['Side c', '5', '36.8699°', '53.1301°', '90°', '6', '12', 'is right-angled'], then: { pick: '36.8699', copies: '36.8699' } },
  { item: 0, submit: { a: 7, b: 8, c: 9 }, shows: ['48.1897°', '58.4119°', '73.3985°', '26.8328', 'acute'] },
  { item: 0, submit: { A: 30, B: 45, c: 10 }, shows: ['105°', '5.1764', '7.3205', 'obtuse'] },
  // Two sides and an angle not between them: two triangles.
  { item: 0, submit: { A: 30, a: 6, b: 10 }, rows: 16, shows: ['11.9769', '5.3436', 'Answer 1 of 2', 'Answer 2 of 2', '56.4427°', '123.5573°'] },
  { item: 0, submit: { A: 30, a: 5, b: 10 }, rows: 8, shows: ['8.6603', '60°'] },
  { item: 0, submit: { A: 120, a: 10, b: 5 }, rows: 8 },
  { item: 0, submit: { A: 30, a: 50000, b: 100000 }, rows: 8, shows: '86602.5404' },
  { item: 0, submit: { A: 30, a: 0.00004, b: 0.0001 }, fails: 'No triangle' },
  { item: 0, submit: { A: 200, b: 3, c: 4 }, fails: 'No triangle' },
  { item: 0, submit: { A: 30, a: 4, b: 10 }, fails: 'No triangle' },
  { item: 0, submit: { a: 1, b: 2, c: 3 }, fails: 'No triangle' },
  { item: 0, submit: { A: 100, B: 90, c: 3 }, fails: 'No triangle' },
  { item: 0, submit: { A: 60, B: 60, C: 60 }, fails: 'at least one of them a side' },
  { item: 0, submit: { a: 3, b: 4 }, fails: 'exactly three' },
  { item: 0, submit: { a: -3, b: 4, c: 5 }, shows: 'above 0' },
]
