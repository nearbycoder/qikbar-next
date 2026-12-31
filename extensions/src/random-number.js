/** A fair number from 0 to n - 1. Values that would make small numbers more likely are thrown away. */
function below(n) {
  const limit = 2 ** 32 - (2 ** 32 % n)
  let x
  do [x] = crypto.getRandomValues(new Uint32Array(1))
  while (x >= limit)
  return x % n
}

function draw(a, b, count = 1, unique) {
  const from = Math.min(a, b)
  const size = Math.abs(a - b) + 1
  if (!Number.isSafeInteger(from) || !Number.isInteger(size) || size > 2 ** 32) throw new Error('Enter two whole numbers, at most 4 billion apart')
  if (!(count >= 1 && count <= 1000)) throw new Error('Draw from 1 to 1000 numbers')
  if (unique && count > size) throw new Error(`There are only ${size} different numbers in that range`)
  const out = []
  const seen = new Set()
  while (out.length < Math.floor(count)) {
    const x = from + below(size)
    if (!unique || !seen.has(x)) out.push(String(x))
    seen.add(x)
  }
  return out
}

function view(...range) {
  const numbers = draw(...range)
  return {
    title: `${range[0]} to ${range[1]}`,
    list: numbers.map((title, i) => ({ id: `${i}`, title, icon: 'dice', copy: title })),
    actions: [
      { title: 'Draw Again', icon: 'refresh', run: (ctx) => (ctx.render(view(...range)), false) },
      { title: 'Copy All', icon: 'copy', run: () => ({ copy: numbers.join('\n') }) },
    ],
  }
}

export default {
  id: 'random-number',
  title: 'Random Number',
  about: 'Draw fair random numbers from any range, with or without repeats.',
  icon: 'dice',
  tags: ['Math'],
  items: [
    {
      title: 'Random Number',
      keywords: ['generate', 'draw', 'lottery', 'raffle', 'integer', 'rng'],
      args: [
        { name: 'from', placeholder: 'From (1)', type: 'number', optional: true },
        { name: 'to', placeholder: 'To (100)', type: 'number', optional: true },
        { name: 'count', placeholder: 'Count (1)', type: 'number', optional: true },
        { name: 'repeats', options: ['Repeats allowed', 'No repeats'], optional: true },
      ],
      run: ({ args }) => view(+(args.from || 1), +(args.to || 100), +(args.count || 1), args.repeats === 'No repeats'),
    },
  ],
  sources: [
    {
      title: 'Random Number',
      match: /^(random|rand)( number)?( between| from)? -?\d+ ?(-|to|and|\.\.) ?-?\d+$/i,
      top: true,
      search(query) {
        const [, a, b] = query.match(/(-?\d+)\D+?(-?\d+)$/).map(Number)
        const [title] = draw(a, b)
        return [{ id: 'random', title, subtitle: `Random number from ${a} to ${b}`, icon: 'dice', copy: title, actions: [{ title: 'Draw Again', icon: 'refresh', run: () => view(a, b) }] }]
      },
    },
  ],
}

export const demo = 'random 1 to 100'
export const tests = [
  { item: 0, rows: 1, first: /^\d{1,3}$/, shows: '1 to 100', check: ({ rows }) => +rows[0].title >= 1 && +rows[0].title <= 100, then: [{ action: 'Draw Again', rows: 1 }, { pick: 0, copies: /^\d+$/ }] },
  {
    item: 0,
    args: { from: 1, to: 6, count: 6, repeats: 'No repeats' },
    rows: 6,
    then: { action: 'Copy All', copies: (text) => text.split('\n').sort().join('') === '123456' },
  },
  { item: 0, args: { from: 5, to: -5, count: 1000 }, check: ({ rows }) => new Set(rows.map((r) => r.title)).size === 11 && rows.every((r) => Math.abs(r.title) <= 5) },
  { item: 0, args: { from: 1, to: 6, count: 7, repeats: 'No repeats' }, fails: 'only 6 different numbers' },
  { item: 0, args: { from: 0.5 }, fails: 'whole numbers' },
  { item: 0, args: { count: 0 }, fails: 'from 1 to 1000' },
  { query: 'random 7-7', first: '7', shows: 'from 7 to 7' },
  { query: 'random number between -3 and -1', first: /^-[123]$/, then: { action: 'Draw Again', first: /^-[123]$/ } },
  { query: 'random 1 to 99999999999', fails: 'at most 4 billion apart' },
  { query: 'random ideas', rows: 0 },
  { item: 0, args: { from: 1, to: 49, count: 6, repeats: 'No repeats' }, rows: 6, check: ({ rows }) => new Set(rows.map((r) => r.title)).size === 6, preview: true },
]
