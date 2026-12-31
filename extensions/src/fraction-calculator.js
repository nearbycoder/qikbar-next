// An operator, a sign, then a mixed number, a fraction or a decimal.
const PART = /\s*([-+−–*×·÷:/x]?)\s*([-−]?)(?:(?:(\d+) +)?(\d+)\/(\d+)(?![\d.])|(\d*)\.?(\d*))/y

const gcd = (a, b) => (b ? gcd(b, a % b) : a < 0n ? -a : a)
const times = ([a, b], [c, d]) => [a * c, b * d]
const plus = ([a, b], [c, d]) => [a * d + c * b, b * d]

/** The value as [numerator, denominator], or nothing when the text is not a calculation. */
function solve(text) {
  let sum = [0n, 1n]
  let term
  PART.lastIndex = 0
  while (PART.lastIndex < text.length) {
    const [all, op, minus, whole = 0, top, bottom, int, rest] = PART.exec(text)
    if (!/\d/.test(all) || !op !== !term) {
      // A first operator can only be a sign.
      if (term || !/^\s*[-−–]\s*\d/.test(all)) return
    }
    let value = top ? [BigInt(whole) * BigInt(bottom) + BigInt(top), BigInt(bottom)] : [BigInt(int + rest), 10n ** BigInt(rest.length)]
    if (minus) value[0] = -value[0]
    if (term && /[*×·x]/.test(op)) term = times(term, value)
    else if (term && /[÷:/]/.test(op)) term = times(term, value.reverse())
    else {
      if (term) sum = plus(sum, term)
      term = /[-−–]/.test(op) ? [-value[0], value[1]] : value
    }
    if (!term[1]) throw new Error('A fraction can’t be divided by zero')
  }
  if (!term) return
  const [a, b] = plus(sum, term)
  const by = gcd(a, b) * (b < 0n ? -1n : 1n)
  return [a / by, b / by]
}

function rows(query) {
  const value = solve(query.replace(/^\s*(fractions?|simplify)|[=?\s]+$/gi, ''))
  if (!value) return []
  const [a, b] = value
  const size = a < 0n ? -a : a
  const row = (title, hint) => ({ id: hint, title, hint, copy: title })
  return [
    row(b > 1n ? `${a}/${b}` : `${a}`, 'Fraction'),
    b > 1n && size > b && row(`${a < 0n ? '-' : ''}${size / b} ${size % b}/${b}`, 'Mixed number'),
    b > 1n && row(String(+(Number(a) / Number(b)).toPrecision(12)), 'Decimal'),
  ].filter(Boolean)
}

export default {
  id: 'fraction-calculator',
  title: 'Fraction Calculator',
  about: 'Add, subtract, multiply, divide and simplify fractions exactly.',
  icon: 'calculator',
  tags: ['Math'],
  items: [
    {
      title: 'Fraction Calculator',
      keywords: ['simplify', 'reduce', 'mixed number', 'decimal to fraction'],
      run: () => ({ title: 'Fractions', placeholder: '1/2 + 3/4', empty: 'Type fractions with + − × ÷ between them, such as 1 1/2 + 3/4, or a decimal', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^(?:fractions?|simplify) [-\d.][-+−–*×·÷:/x\d. ]*[=?]?$/i, top: true, search: rows }],
}

export const demo = 'fraction 1/2 + 3/4'
export const tests = [
  { query: 'fraction 1/2 + 3/4', rows: 3, first: '5/4', shows: ['1 1/4', '1.25'], then: { pick: 0, copies: '5/4' } },
  { query: 'simplify 18/24', first: '3/4', rows: 2 },
  { item: 0, rows: 0, shows: 'Type fractions' },
  { item: 0, type: '0.375', first: '3/8' },
  { item: 0, type: '1 1/2 × 2/3', first: '1', rows: 1 },
  { item: 0, type: '1/2 / 3/4', first: '2/3' },
  { item: 0, type: '1/2 - 3/4 * 2 =', first: '-1' },
  { item: 0, type: '-1 1/2 - 1/4', first: '-7/4', shows: '-1 3/4' },
  { item: 0, type: '1/3 - -1/6', first: '1/2' },
  { item: 0, type: '5/2.5', first: '2' },
  { item: 0, type: '1/2 − −3', first: '7/2' },
  { item: 0, type: '1/2 ÷ 0', fails: 'divided by zero' },
  { item: 0, type: '3/0', fails: 'divided by zero' },
  { item: 0, type: '1/2 +', rows: 0 },
  { item: 0, type: 'half', rows: 0 },
  { query: '1/2 + 3/4', rows: 0 },
  { query: 'simplify this text', rows: 0 },
]
