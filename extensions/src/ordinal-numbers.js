const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const SUFFIX = { one: 'st', two: 'nd', few: 'rd', other: 'th' }
/** Words that don’t just add “th”. */
const ODD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' }

const words = (n) => {
  for (const [size, name] of [[1e9, 'billion'], [1e6, 'million'], [1000, 'thousand'], [100, 'hundred']])
    if (n >= size) return `${words(Math.floor(n / size))} ${name}${n % size ? ' ' + words(n % size) : ''}`
  return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '')
}
const ordinal = (n) => words(n).replace(/[a-z]+$/, (w) => ODD[w] ?? w.replace(/y$/, 'ie') + 'th')

function rows(query) {
  const text = query.replace(/[,\s]|(st|nd|rd|th)$/gi, '')
  if (!/^\d{1,12}$/.test(text)) return []
  const n = +text
  const suffix = SUFFIX[new Intl.PluralRules('en', { type: 'ordinal' }).select(n)]
  const row = (title, hint) => ({ id: hint, title, hint, copy: title })
  return [
    row(n + suffix, 'Short'),
    row(ordinal(n), 'In words'),
    row(n.toLocaleString('en') + suffix, 'With commas'),
    row(`${n}.`, 'German'),
    row(n === 1 ? '1er, 1re' : `${n}e`, 'French'),
    row(`${n}.º, ${n}.ª`, 'Spanish'),
    row(`${n}º, ${n}ª`, 'Italian'),
  ].filter((r) => r.hint !== 'With commas' || n > 999)
}

export default {
  id: 'ordinal-numbers',
  title: 'Ordinal Numbers',
  about: 'Turn 21 into 21st and “twenty-first”, and see how other languages write it.',
  icon: 'list',
  tags: ['Math'],
  items: [
    {
      title: 'Ordinal Numbers',
      keywords: ['st nd rd th', 'first', 'second', 'third', 'suffix', 'rank'],
      run: () => ({ title: 'Ordinal Numbers', placeholder: '21', empty: 'Type a whole number of up to 12 digits', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^ordinal( of)? [\d,]+$|^[\d,]+ (as )?ordinal$/i, top: true, search: (query) => rows(query.replace(/[a-z]+/gi, '')) }],
}

export const demo = 'ordinal 21'
export const tests = [
  { query: 'ordinal 21', rows: 6, first: '21st', shows: ['twenty-first', '21.', '21e', '21.º, 21.ª'], then: { pick: 0, copies: '21st' } },
  { item: 0, rows: 0, shows: 'Type a whole number' },
  { item: 0, type: '1', first: '1st', shows: '1er, 1re' },
  { item: 0, type: '12', first: '12th', shows: 'twelfth' },
  { item: 0, type: '113', first: '113th', shows: 'one hundred thirteenth' },
  { item: 0, type: '102', first: '102nd', shows: 'one hundred second' },
  { item: 0, type: '40', shows: 'fortieth' },
  { item: 0, type: '1,000,000', rows: 7, first: '1000000th', shows: ['one millionth', '1,000,000th'] },
  { item: 0, type: '3rd', first: '3rd', shows: 'third' },
  { item: 0, type: '2458019', shows: 'two million four hundred fifty-eight thousand nineteenth' },
  { item: 0, type: '0', first: '0th', shows: 'zeroth' },
  { item: 0, type: 'last', rows: 0 },
  { query: '21st', rows: 0 },
]
