const QUERY = /^(\d{1,4})(?: ?(choose|pick|n?cr?|n?pr?|,) ?| )(\d{1,4})$/i
const product = (from, to) => {
  let out = 1n
  for (let i = BigInt(from); i <= to; i++) out *= i
  return out
}
const choose = (n, r) => product(n - r + 1, n) / product(1, r)
const cut = (text) => (text.length > 60 ? `${text.slice(0, 40)}… (${text.length} digits)` : text)

function rows(query) {
  const [, a, word = '', b] = query.match(QUERY) ?? []
  const n = +a
  const r = +b
  if (!(n >= 1 && n <= 1000 && r <= 1000)) return []
  const row = (value, title, order) => ({ id: title, title: cut(`${value}`), subtitle: title, hint: order, copy: `${value}` })
  const out = [
    row(r > n ? 0n : choose(n, r), 'Combinations: order doesn’t matter', `${n}C${r}`),
    row(r > n ? 0n : product(n - r + 1, n), 'Permutations: order matters', `${n}P${r}`),
    row(choose(n + r - 1, r), 'Combinations with repeats', `${n + r - 1}C${r}`),
    row(BigInt(n) ** BigInt(r), 'Permutations with repeats', `${n}^${r}`),
  ]
  return /^n?pr?$/i.test(word) ? [out[1], out[0], ...out.slice(2)] : out
}

export default {
  id: 'combinations',
  title: 'Combinations',
  about: 'Count the ways to pick some things out of many, with nCr and nPr.',
  icon: 'calculator',
  tags: ['Math'],
  items: [
    {
      title: 'Combinations and Permutations',
      keywords: ['ncr', 'npr', 'choose', 'binomial', 'lottery', 'arrangements'],
      run: () => ({ title: 'Combinations', placeholder: '52 choose 5', empty: 'Type how many there are and how many to pick, such as 52 5. Up to 1000.', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^\d{1,4} ?(choose|[cp]|n[cp]r) ?\d{1,4}$/i, top: true, search: rows }],
}

export const demo = '52 choose 5'
export const tests = [
  { query: '52 choose 5', rows: 4, first: '2598960', shows: ['311875200', '3819816', '380204032'], then: { pick: 0, copies: '2598960' } },
  { query: '10P3', first: '720', shows: '120' },
  { query: '49 nCr 6', first: '13983816' },
  { item: 0, rows: 0, shows: 'how many to pick' },
  { item: 0, type: '5 0', first: '1' },
  { item: 0, type: '3, 5', first: '0', shows: ['21', '243'] },
  { item: 0, type: '1000 500', first: /^2702882409\d+… \(300 digits\)$/, then: { pick: 0, copies: /^2702882409\d{290}$/ } },
  { item: 0, type: '525', rows: 0 },
  { item: 0, type: '2000 5', rows: 0 },
  { item: 0, type: 'cards', rows: 0 },
  { query: '10 20', rows: 0 },
]
