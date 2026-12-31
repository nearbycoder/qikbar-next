const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const BIG = 'thousand million billion trillion quadrillion quintillion sextillion septillion octillion nonillion decillion'.split(' ')
const SIZES = [['hundred', 100n], ...BIG.map((name, i) => [name, 1000n ** BigInt(i + 1)])].reverse()

/** A whole number in words, with `and` where British English puts it: before a rest below 100. */
function words(n, and) {
  const [name, size] = SIZES.find((s) => n >= s[1]) ?? []
  if (name) return `${words(n / size, and)} ${name}${n % size ? (n % size < 100n ? and : ' ') + words(n % size, and) : ''}`
  return n < 20n ? ONES[n] : TENS[n / 10n] + (n % 10n ? '-' + ONES[n % 10n] : '')
}

function rows(query) {
  const [, minus, left, right] = query.trim().replace(/[$€£\s]/g, '').match(/^([-−]?)((?:\d{1,3}(?:,\d{3})+|\d+))(?:\.(\d{1,30}))?$/) ?? []
  const digits = left?.replaceAll(',', '')
  if (!digits || digits.length > 36) return []
  const int = BigInt(digits)
  const sign = minus && 'minus '
  const tail = right ? ' point ' + [...right].map((d) => ONES[d]).join(' ') : ''
  const us = sign + words(int, ' ') + tail
  const uk = sign + words(int, ' and ') + tail
  const check = words(int, ' ') + ` and ${(right ?? '').padEnd(2, '0')}/100`
  const row = (text, hint) => ({ id: hint, title: text.length > 200 ? text.slice(0, 200) + '…' : text, hint, copy: text })
  return [
    row(us, 'Words'),
    uk !== us && row(uk, 'British, with “and”'),
    !minus && !(right?.length > 2) && row(check[0].toUpperCase() + check.slice(1), 'On a check'),
  ].filter(Boolean)
}

export default {
  id: 'number-to-words',
  title: 'Number to Words',
  about: 'Write a number out in English words, also the way a check needs it.',
  icon: 'text',
  tags: ['Math'],
  items: [
    {
      title: 'Number to Words',
      keywords: ['spell', 'write out', 'cheque', 'check amount', 'cardinal'],
      run: () => ({ title: 'Number to Words', placeholder: '1234.56', empty: 'Type a number of up to 36 digits', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^[-−$€£\d][\d,. ]* (in|to|as) words$|^(spell|words for) [-−$€£\d][\d,.]*$/i, top: true, search: (query) => rows(query.replace(/[a-z]+/gi, '')) }],
}

export const demo = '1234 in words'
export const tests = [
  { query: '1234 in words', rows: 3, first: 'one thousand two hundred thirty-four', shows: ['one thousand two hundred and thirty-four', 'One thousand two hundred thirty-four and 00/100'], then: { pick: 0, copies: 'one thousand two hundred thirty-four' } },
  { query: 'spell $19.5', first: 'nineteen point five', shows: 'Nineteen and 50/100' },
  { item: 0, rows: 0, shows: 'Type a number' },
  { item: 0, type: '0', first: 'zero', rows: 2 },
  { item: 0, type: '1005', shows: 'one thousand and five' },
  { item: 0, type: '2,000,000', first: 'two million', rows: 2 },
  { item: 0, type: '1,000,100', first: 'one million one hundred', rows: 2 },
  { item: 0, type: '-7.05', first: 'minus seven point zero five', rows: 1 },
  { item: 0, type: '90017000340', first: 'ninety billion seventeen million three hundred forty', shows: 'three hundred and forty' },
  { item: 0, type: '999999999999999999999999999999999999', first: /…$/, then: { pick: 0, copies: /^nine hundred ninety-nine decillion .* nonillion .* octillion .* thousand nine hundred ninety-nine$/ } },
  { item: 0, type: '1111111111111111111111111111111111111', rows: 0 },
  { item: 0, type: '1,23', rows: 0 },
  { item: 0, type: 'five', rows: 0 },
  { query: 'in words', rows: 0 },
]
