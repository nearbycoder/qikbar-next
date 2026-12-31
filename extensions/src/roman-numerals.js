const VALUES = { M: 1000, CM: 900, D: 500, CD: 400, C: 100, XC: 90, L: 50, XL: 40, X: 10, IX: 9, V: 5, IV: 4, I: 1 }

const toRoman = (n) => Object.entries(VALUES).reduce((out, [letters, value]) => ((out += letters.repeat(n / value)), (n %= value), out), '')
const toNumber = (text) => text.match(/CM|CD|XC|XL|IX|IV|./g).reduce((sum, t) => sum + VALUES[t], 0)

/** One row for a number or a numeral. Throws for anything else. */
function convert(text) {
  text = text.trim().toUpperCase()
  if (/^\d+$/.test(text)) {
    if (!(text >= 1 && text <= 3999)) throw new Error('Roman numerals go from 1 to 3999')
    return row(toRoman(+text), text)
  }
  if (!/^[MDCLXVI]+$/.test(text)) throw new Error('Type a number from 1 to 3999, or a Roman numeral')
  const n = toNumber(text)
  const right = n < 4000 && toRoman(n)
  if (right !== text) throw new Error(right ? `${text} is not written correctly. ${n} is ${right}.` : 'Roman numerals go from 1 to 3999')
  return row(`${n}`, text)
}
const row = (title, from) => ({ title, subtitle: from, icon: 'convert', copy: title })

export default {
  id: 'roman-numerals',
  title: 'Roman Numerals',
  about: 'Turn numbers into Roman numerals and back, and catch wrong ones.',
  icon: 'convert',
  tags: ['Math'],
  items: [
    {
      title: 'Convert Roman Numerals',
      keywords: ['latin', 'year', 'xiv'],
      run: () => ({
        title: 'Roman Numerals',
        placeholder: '2026 or MMXXVI',
        empty: 'Type a number or a Roman numeral.',
        wait: 0,
        list: (query) => (query.trim() ? [convert(query)] : []),
      }),
    },
  ],
  sources: [
    {
      title: 'Roman Numerals',
      match: /^(\d{1,4} (in|to|as) roman( numerals?)?|[mdclxvi]+ (in|to|as) (a )?(number|decimal|arabic)|roman (numerals? )?(\d{1,4}|[mdclxvi]+))$/i,
      top: true,
      search: (query) => [convert(query.match(/\d+|\b[mdclxvi]+\b/i)[0])],
    },
  ],
}

export const demo = '2026 in roman'
export const tests = [
  { item: 0, rows: 0, shows: 'Type a number' },
  { item: 0, type: '1994', first: 'MCMXCIV', then: { pick: 0, copies: 'MCMXCIV' } },
  { item: 0, type: 'mmmcmxcix', first: '3999' },
  { item: 0, type: '4', first: 'IV' },
  { item: 0, type: 'IIII', fails: 'IIII is not written correctly. 4 is IV.' },
  { item: 0, type: '4000', fails: 'from 1 to 3999' },
  { item: 0, type: 'abc', fails: 'Type a number from 1 to 3999' },
  { query: '2026 in roman', first: 'MMXXVI' },
  { query: 'roman numeral xlii', first: '42' },
  { query: 'XIV', rows: 0 },
  { query: 'roman empire', rows: 0 },
]
