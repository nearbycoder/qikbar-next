const PREFIXES = 'quetta Q,ronna R,yotta Y,zetta Z,exa E,peta P,tera T,giga G,mega M,kilo k,hecto h,deca da,deci d,centi c,milli m,micro µ,nano n,pico p,femto f,atto a,zepto z,yocto y,ronto r,quecto q'
const WORDS = 'nonillion,octillion,septillion,sextillion,quintillion,quadrillion,trillion,billion,million,thousand,hundred,ten'.split(',')
const HIGH = '⁰¹²³⁴⁵⁶⁷⁸⁹'

function row(text, i) {
  const [title, symbol] = text.split(' ')
  // Steps of three outside, steps of one between a thousand and a thousandth.
  const n = i < 10 ? 30 - 3 * i : i < 12 ? 12 - i : i < 14 ? 11 - i : 39 - 3 * i
  const size = Math.abs(n)
  const word = n > 0 ? WORDS[i] : WORDS[23 - i] + 'th'
  return {
    title,
    subtitle: `${word}, ${n > 0 ? (10n ** BigInt(n)).toLocaleString() : (10 ** n).toFixed(size)}`,
    hint: `${symbol}  10${n < 0 ? '⁻' : ''}${String(size).replace(/\d/g, (d) => HIGH[d])}`,
    icon: 'ruler',
    keywords: [symbol, `1e${n}`, `10^${n}`],
    copy: symbol,
    actions: [{ title: 'Copy Factor', icon: 'copy', run: () => ({ copy: `1e${n}` }) }],
  }
}

export default {
  id: 'si-prefixes',
  title: 'SI Prefixes',
  about: 'Metric prefixes from quetta to quecto, with symbol, power and name.',
  icon: 'ruler',
  tags: ['Science'],
  items: [
    {
      title: 'SI Prefixes',
      keywords: ['metric', 'kilo', 'mega', 'giga', 'tera', 'milli', 'micro', 'nano', 'pico', 'units', 'powers of ten'],
      run: () => ({ title: 'SI Prefixes', placeholder: 'giga, billion, µ or 1e-9', empty: 'No such prefix', list: PREFIXES.split(',').map(row) }),
    },
  ],
}

export const demo = 'si prefixes'
export const tests = [
  { item: 0, rows: 24, first: 'quetta', then: [{ type: 'giga', rows: 1, shows: ['G  10⁹', 'billion, 1,000,000,000'] }, { pick: 0, copies: 'G' }] },
  { item: 0, type: 'micro', rows: 1, shows: ['millionth, 0.000001', 'µ  10⁻⁶'], then: { action: 'Copy Factor', copies: '1e-6' } },
  { item: 0, type: 'deca', shows: ['ten, 10', 'da  10¹'] },
  { item: 0, type: 'hecto', shows: ['hundred, 100', '10²'] },
  { item: 0, type: 'deci', shows: ['tenth, 0.1', '10⁻¹'] },
  { item: 0, type: 'centi', shows: ['hundredth, 0.01', '10⁻²'] },
  { item: 0, type: 'milli', shows: ['thousandth, 0.001', '10⁻³'] },
  { item: 0, type: 'quecto', rows: 1, shows: ['nonillionth, 0.000000000000000000000000000001', '10⁻³⁰'] },
  { item: 0, type: 'yotta', shows: 'septillion, 1,000,000,000,000,000,000,000,000' },
  { item: 0, type: 'jumbo', rows: 0, shows: 'No such prefix' },
  { item: 0, select: 'giga', shows: 'billion, 1,000,000,000', preview: true },
]
