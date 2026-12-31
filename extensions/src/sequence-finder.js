const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
/** Binary fractions leave dust in the last digits. */
const tidy = (v) => +v.toPrecision(12)
const show = (v) => String(tidy(v)).replace('-', '−')
const plus = (v) => (v < 0 ? `− ${show(-v)}` : `+ ${show(v)}`)
const times = (v, x) => (near(v, 1) ? x : near(v, -1) ? '−' + x : show(v) + x)
const steps = (a) => a.slice(1).map((v, i) => v - a[i])
const same = (a) => a.length > 1 && a.every((v) => near(v, a[0]))

/** The simplest rule that fits every number: `[in words, formula, next number]`. */
function rule(a) {
  const n = a.length
  const d = steps(a)
  if (same(d)) return [d[0] ? `Add ${show(d[0])} each time` : 'Always the same', d[0] && times(d[0], 'n') + (near(a[0], d[0]) ? '' : ' ' + plus(a[0] - d[0])), (l) => l.at(-1) + d[0]]
  const r = a[1] / a[0]
  if (n > 2 && a.every((v, i) => !i || (v && near(v, a[i - 1] * r)))) return [`Multiply by ${show(r)} each time`, `${show(a[0])} · ${r < 0 ? `(${show(r)})` : show(r)}^(n − 1)`, (l) => l.at(-1) * r]
  const second = steps(d)
  if (same(second)) {
    const q = second[0] / 2
    const b = d[0] - 3 * q
    const c = a[0] - q - b
    return [`The steps grow by ${show(second[0])}`, `${times(q, 'n²')}${near(b, 0) ? '' : b < 0 ? ` − ${times(-b, 'n')}` : ` + ${times(b, 'n')}`}${near(c, 0) ? '' : ' ' + plus(c)}`, (l) => l.at(-1) + steps(l).at(-1) + second[0]]
  }
  if (n < 4) return
  if (a.every((v, i) => i < 2 || near(v, a[i - 1] + a[i - 2]))) return ['Add the two numbers before', '', (l) => l.at(-1) + l.at(-2)]
  const m = d[1] / d[0]
  const k = a[1] - m * a[0]
  if (Number.isFinite(m) && a.every((v, i) => !i || near(v, a[i - 1] * m + k))) return [`Multiply by ${show(m)}, then ${k < 0 ? 'subtract' : 'add'} ${show(Math.abs(k))}`, '', (l) => l.at(-1) * m + k]
  const third = steps(second)
  if (same(third)) return ['A cubic: the third differences are all ' + show(third[0]), '', (l) => l.at(-1) + steps(l).at(-1) + steps(steps(l)).at(-1) + third[0]]
  const ratios = a.slice(1).map((v, i) => v / a[i])
  const grow = steps(ratios)
  if (ratios.every(Number.isFinite) && same(grow)) return [`Multiply by ${ratios.slice(0, 3).map(show).join(', ')} and so on`, '', (l) => l.at(-1) * (l.at(-1) / l.at(-2) + grow[0])]
  const prime = (v) => {
    for (let i = 2; i * i <= v; i++) if (v % i === 0) return
    return v > 1
  }
  const next = (v) => {
    do v++
    while (!prime(v))
    return v
  }
  if (a[0] < 1e6 && a.every((v, i) => (i ? v === next(a[i - 1]) : v % 1 === 0 && prime(v)))) return ['Prime numbers', '', (l) => next(l.at(-1))]
}

function rows(query) {
  const a = (query.replaceAll('−', '-').match(/-?\d*\.?\d+/g) ?? []).map(Number)
  if (a.length < 3) return []
  const found = rule(a)
  if (!found) return []
  const all = [...a]
  while (all.length < a.length + 5) all.push(tidy(found[2](all)))
  const next = all.slice(a.length)
  const row = (hint, title, copy = title) => ({ id: hint, title, hint, icon: 'chart', copy })
  return [row('Next', String(next[0])), row('Next five', next.join(', ')), row('Rule', found[0]), ...(found[1] ? [row('nth term', found[1])] : [])]
}

export default {
  id: 'sequence-finder',
  title: 'Sequence Finder',
  about: 'Find the rule behind a number sequence and the terms that come next.',
  icon: 'chart',
  tags: ['Math'],
  items: [
    {
      title: 'Find the Next Number',
      keywords: ['sequence', 'series', 'pattern', 'arithmetic', 'geometric', 'quadratic', 'nth term', 'fibonacci'],
      run: () => ({ title: 'Find the Next Number', placeholder: '2, 4, 8, 16', empty: 'Type at least three numbers. If nothing appears, no simple rule fits them.', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Sequence', match: /^-?(\d*\.)?\d+(, ?-?(\d*\.)?\d+){2,}, ?(\?|…|\.\.\.)$/, top: true, search: rows }],
}

export const demo = '2, 5, 10, 17, ?'
const next = (type, first, shows) => ({ item: 0, type, first, shows })
export const tests = [
  { query: '2, 5, 10, 17, ?', first: '26', shows: ['26, 37, 50, 65, 82', 'n² + 1', 'The steps grow by 2'], then: { pick: 1, copies: '26, 37, 50, 65, 82' } },
  next('3 7 11', '15', ['4n − 1', 'Add 4 each time']),
  next('3.5, 6.5, 9.5', '12.5', '3n + 0.5'),
  next('−3, −1, 1', '3', '2n − 5'),
  next('10, 5, 0', '-5', '−5n + 15'),
  next('2, 4, 8, 16', '32', ['2 · 2^(n − 1)', 'Multiply by 2 each time']),
  next('1, -3, 9', '-27', '1 · (−3)^(n − 1)'),
  next('0.1, 0.2, 0.3', '0.4', '0.1n'),
  next('1 1 2 3 5 8', '13', 'Add the two numbers before'),
  next('1, 3, 7, 15', '31', 'Multiply by 2, then add 1'),
  next('1, 8, 27, 64, 125', '216', '216, 343, 512, 729, 1000'),
  next('1, 2, 6, 24, 120', '720', 'Multiply by 2, 3, 4'),
  next('2, 3, 5, 7, 11, 13', '17', ['17, 19, 23, 29, 31', 'Prime numbers']),
  next('5, 5, 5', '5', 'Always the same'),
  next('1, 3, 6, 10', '15', '0.5n² + 0.5n'),
  { item: 0, type: '3, 1, 4, 1, 5, 9', rows: 0, shows: 'no simple rule' },
  { query: '1, 2, 3', rows: 0 },
]
