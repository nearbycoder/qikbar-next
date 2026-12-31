const PART = String.raw`[v=\s]*(\d+|[xX*])?(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:-([\w.-]+))?(?:\+[\w.-]+)?`
const FULL = /^v?(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?(?:\+[\w.-]+)?$/

const order = (a, b) => {
  for (let i = 0; i < 3; i++) if (a.n[i] !== b.n[i]) return a.n[i] - b.n[i]
  if (!a.pre || !b.pre) return !a.pre - !b.pre
  const [x, y] = [a.pre.split('.'), b.pre.split('.')]
  for (let i = 0; x[i] !== undefined || y[i] !== undefined; i++) {
    if (x[i] === y[i]) continue
    if (x[i] === undefined || y[i] === undefined) return x[i] === undefined ? -1 : 1
    const [p, q] = [x[i], y[i]].map((t) => /^\d+$/.test(t))
    return p && q ? x[i] - y[i] : p !== q ? (p ? -1 : 1) : x[i] < y[i] ? -1 : 1
  }
  return 0
}

/** Below everything with the same three numbers, pre-releases too. */
const CUT = { pre: '0', cut: true }

/** One "^1.2" or ">=1" as comparators: [">=", version], ["<", version]. */
function bounds(op, parts, pre) {
  const given = parts.findIndex((p) => !/^\d+$/.test(p ?? ''))
  const size = given < 0 ? 3 : given
  const n = parts.map((p, i) => (i < size ? Number(p) : 0))
  const low = { n, pre: size === 3 ? pre : undefined }
  // The first version after all that start with these numbers. Its pre-releases are out too.
  const after = (at) => ({ n: n.map((v, i) => (i < at ? v : i === at ? v + 1 : 0)), ...CUT })
  const release = (v) => ({ n: v.n })
  if (!size) return /^[<>]$/.test(op) ? [['<', { n: [0, 0, 0], ...CUT }]] : [['>=', { n: [0, 0, 0] }]]
  if (op === '^') {
    const first = n.findIndex((v, i) => v || i === size - 1)
    return [['>=', low], ['<', after(first)]]
  }
  if (op === '~' || op === '~>') return [['>=', low], ['<', after(Math.min(size - 1, 1))]]
  if (size === 3) return [[op || '=', low]]
  if (op === '>') return [['>=', release(after(size - 1))]]
  if (op === '>=') return [['>=', low]]
  if (op === '<') return [['<', { n, ...CUT }]]
  return [...(op === '<=' ? [] : [['>=', low]]), ['<', after(size - 1)]]
}

function parse(range) {
  return range.split('||').map((text) => {
    const hyphen = text.match(new RegExp(`^\\s*${PART}\\s+-\\s+${PART}\\s*$`))
    if (hyphen) return [...bounds('>=', hyphen.slice(1, 4), hyphen[4]), ...bounds('<=', hyphen.slice(5, 8), hyphen[8])]
    const all = text.trim().replace(/([<>=~^])\s+/g, '$1').split(/\s+/)
    return all.flatMap((one) => {
      const m = one.match(new RegExp(`^(\\^|~>?|[<>]=?|=)?${PART}$`))
      if (!m) throw new Error(`“${one}” is not a range. Try ^1.2.0, ~1.2, >=1 <3 or 1.x.`)
      return bounds(m[1] === '=' ? '' : m[1], m.slice(2, 5), m[5])
    })
  })
}

const fits = (v, sets) =>
  sets.some(
    (set) =>
      set.every(([op, w]) => {
        const d = order(v, w)
        return { '>=': d >= 0, '<=': d <= 0, '>': d > 0, '<': d < 0, '=': !d }[op]
      }) &&
      // npm offers a pre-release only when the range names one of the same version.
      (!v.pre || set.some(([, w]) => w.pre && !w.cut && `${w.n}` === `${v.n}`)),
  )

export default {
  id: 'semver-range',
  title: 'Semver Range',
  about: 'See what a range such as ^1.2.0 allows and which versions fit, by npm’s rules.',
  icon: 'package',
  tags: ['Developer'],
  items: [
    {
      title: 'Check Version Range',
      keywords: ['semver', 'npm', 'caret', 'tilde', 'satisfies', 'package.json', 'dependency'],
      args: [{ name: 'range', placeholder: '^1.2.0 or >=1 <3' }],
      run({ args: { range } }) {
        const sets = parse(range)
        const meaning = sets.map((set) => set.map(([op, v]) => (op === '=' ? '' : op) + v.n.join('.') + (v.pre && !v.cut ? '-' + v.pre : '')).join(' ')).join(' || ')
        return {
          title: range,
          placeholder: 'Versions to check, such as 1.9.0 2.0.0',
          empty: 'Type a full version, such as 1.9.0',
          wait: 0,
          list(query) {
            const versions = query.split(/[\s,]+/).filter((t) => FULL.test(t))
            if (!query.trim()) return [{ title: meaning, subtitle: 'What the range means', icon: 'info', copy: meaning }]
            return [...new Set(versions)].map((text) => {
              const m = text.match(FULL)
              const ok = fits({ n: m.slice(1, 4).map(Number), pre: m[4] }, sets)
              return { title: text, hint: ok ? 'fits' : 'does not fit', icon: ok ? 'check' : 'x', copy: text }
            })
          },
        }
      },
    },
  ],
}

export const demo = 'version range'
const means = (range, first) => ({ item: 0, args: { range }, first })
const check = (range, type, ...hints) => ({ item: 0, args: { range }, type, check: ({ rows }) => `${rows.map((r) => r.hint === 'fits')}` === `${hints}` })
// Expected values are from npm's documentation of node-semver.
export const tests = [
  { ...check('^1.4.0', '1.4.0 1.4.9 1.12.1 2.0.0', true, true, true, false), preview: true },
  { ...means('^1.2.3', '>=1.2.3 <2.0.0'), then: { pick: 0, copies: '>=1.2.3 <2.0.0' } },
  means('^0.2.3', '>=0.2.3 <0.3.0'),
  means('^0.0.3', '>=0.0.3 <0.0.4'),
  means('^0.0', '>=0.0.0 <0.1.0'),
  means('^0.x', '>=0.0.0 <1.0.0'),
  means('~1.2', '>=1.2.0 <1.3.0'),
  means('~1', '>=1.0.0 <2.0.0'),
  means('1.2.3 - 2.3', '>=1.2.3 <2.4.0'),
  means('1.x || >= 2.5.0', '>=1.0.0 <2.0.0 || >=2.5.0'),
  check('>1.2 <=2', '1.2.9 1.3.0 2.9.9 3.0.0', false, true, true, false),
  check('^1.2.3-beta.2', '1.2.3-beta.4 1.2.4-beta.2 1.2.3 1.2.3-beta.1', true, false, true, false),
  check('^1.0.0', '2.0.0-rc.1 1.5.0', false, true),
  { item: 0, args: { range: '^1' }, type: 'abc', rows: 0, shows: 'Type a full version' },
  { item: 0, args: { range: 'latest' }, fails: '“latest” is not a range' },
]
