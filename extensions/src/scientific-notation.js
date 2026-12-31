const NUMBER = /^\s*([-−+]?)(\d[\d,]*|)(?:\.(\d*))?(?:\s*(?:e|[x×*·]\s*10(?:\s*\^|(?=\s*[^\d\s])))\s*([-−+]?\d{1,4}|[⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]{1,4}))?\s*$/i
const SMALL = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const raise = (n) => String(n).replace('-', '⁻').replace(/\d/g, (d) => SMALL[d])
const lower = (text) => +text.replace(/[⁻−]/, '-').replace('⁺', '').replace(/[⁰-⁹¹²³]/g, (d) => SMALL.indexOf(d))
/** Steps of a thousand, from 10^-30 to 10^30. */
const PREFIXES = ['q', 'r', 'y', 'z', 'a', 'f', 'p', 'n', 'µ', 'm', '', 'k', 'M', 'G', 'T', 'P', 'E', 'Z', 'Y', 'R', 'Q']

// The digits stay text, so no digit is lost, however long the number is.
function rows(query) {
  const [, sign, int, rest = '', power = '0'] = query.match(NUMBER) ?? []
  const digits = (int + rest).replaceAll(',', '')
  if (int === undefined || !/[1-9]/.test(digits)) return []
  const zeros = digits.search(/[1-9]/)
  const exponent = int.replaceAll(',', '').length - 1 - zeros + lower(power)
  // Zeros after a decimal point were measured; those of a whole number may just fill it up.
  const all = rest ? digits.slice(zeros) : digits.slice(zeros).replace(/0+$/, '')
  const minus = /[-−]/.test(sign) ? '-' : ''
  /** The number with its point after `n` digits. */
  const point = (n) => minus + (n < 1 ? '0.' + '0'.repeat(-n) + all : all.slice(0, n).padEnd(n, '0') + (all.length > n ? '.' + all.slice(n) : ''))
  const step = Math.floor(exponent / 3)
  const row = (title, hint, copy = title) => ({ id: hint, title: title.length > 200 ? title.slice(0, 200) + '…' : title, hint, copy })
  return [
    row(`${point(1)} × 10${raise(exponent)}`, 'Scientific'),
    row(`${point(1)}e${exponent}`, 'E notation, for code'),
    row(`${point(exponent - step * 3 + 1)} × 10${raise(step * 3)}`, 'Engineering'),
    PREFIXES[step + 10] && row(`${point(exponent - step * 3 + 1)} ${PREFIXES[step + 10]}`, 'With SI prefix'),
    Math.abs(exponent) < 400 && row(point(exponent + 1), 'Decimal'),
  ].filter(Boolean)
}

export default {
  id: 'scientific-notation',
  title: 'Scientific Notation',
  about: 'Turn numbers into scientific, engineering and E notation, and back.',
  icon: '🔬',
  tags: ['Math'],
  items: [
    {
      title: 'Scientific Notation',
      keywords: ['exponent', 'standard form', 'engineering', 'power of ten', 'e notation', 'si prefix'],
      run: () => ({ title: 'Scientific Notation', placeholder: '0.00042 or 4.2 × 10^-4', empty: 'Type a number such as 0.00042, 4.2e-4 or 4.2 x 10^-4', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^(sci|scientific|standard form) [-−\d.].*$/i, top: true, search: (query) => rows(query.replace(/^(standard form|\w+) /i, '')) }],
}

export const demo = 'scientific 0.00042'
export const tests = [
  { query: 'scientific 0.00042', rows: 5, first: '4.2 × 10⁻⁴', shows: ['4.2e-4', '420 × 10⁻⁶', '420 µ', '0.00042'], then: { pick: 1, copies: '4.2e-4' } },
  { item: 0, rows: 0, shows: 'Type a number' },
  { item: 0, type: '149,600,000', first: '1.496 × 10⁸', shows: ['149.6 × 10⁶', '149.6 M', '149600000'] },
  { item: 0, type: '6.02214076 x 10^23', rows: 5, shows: ['6.02214076e23', '602.214076 Z', '602214076000000000000000'] },
  { item: 0, type: '1.60 × 10⁻¹⁹', first: '1.60 × 10⁻¹⁹', shows: ['160 × 10⁻²¹', '160 z', '0.000000000000000000160'] },
  { item: 0, type: '4.2 x 10-4', first: '4.2 × 10⁻⁴' },
  { item: 0, type: '5 x 1000', rows: 0 },
  { item: 0, type: '-12', first: '-1.2 × 10¹', shows: '-12' },
  { item: 0, type: '1e40', rows: 4, hides: 'SI prefix' },
  { item: 0, type: '0', rows: 0 },
  { item: 0, type: 'many', rows: 0 },
  { query: 'scientific paper', rows: 0 },
]
