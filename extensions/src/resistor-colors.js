const COLORS = 'black brown red orange yellow green blue violet gray white gold silver'.split(' ')
const PAINT = '#111 #7b4a21 #d22 #f80 #fd0 #2a4 #25d #93d #888 #fff #c9a227 #bbb'.split(' ')
// IEC 60062 values, in the order of the colors.
const TOLERANCE = [, 1, 2, 0.05, 0.02, 0.5, 0.25, 0.1, 0.01, , 5, 10]
const TEMPERATURE = [250, 100, 50, 15, 25, 20, 10, 5, 1]

const index = (name) => COLORS.indexOf({ grey: 'gray', purple: 'violet' }[name] ?? name)
const power = (i) => (i > 9 ? 9 - i : i)

const icon = (bands) =>
  `<svg viewBox="0 0 24 24"><path d="M0 12h24" stroke="#999" stroke-width="2"/><rect x="2" y="6" width="20" height="12" rx="3" fill="#e4cfa4"/>${bands
    .map((b, i) => `<path d="M${4.5 + (i * 15) / (bands.length - 1)} 6v12" stroke="${PAINT[b]}" stroke-width="2"/>`)
    .join('')}</svg>`

function show(ohms) {
  const [size, unit] = ohms >= 1e9 ? [1e9, 'GΩ'] : ohms >= 1e6 ? [1e6, 'MΩ'] : ohms >= 1e3 ? [1e3, 'kΩ'] : [1, 'Ω']
  return `${+(ohms / size).toPrecision(4)} ${unit}`
}

function decode(names) {
  const b = names.map(index)
  const digits = b.length > 4 ? 3 : 2
  if (b.length < 3 || b.length > 6) throw new Error('Enter 3 to 6 bands')
  if (b.slice(0, digits).some((i) => i > 9)) throw new Error(`Gold and silver are not digits. Read the bands from the other end.`)
  const ohms = +(b.slice(0, digits).join('') * 10 ** power(b[digits])).toPrecision(3)
  const tolerance = b.length > 3 ? TOLERANCE[b[digits + 1]] : 20
  if (!tolerance) throw new Error(`A ${COLORS[b[digits + 1]]} band can’t be the tolerance. Read the bands from the other end.`)
  const drift = b.length > 5 ? TEMPERATURE[b[5]] : 0
  if (drift === undefined) throw new Error(`A ${COLORS[b[5]]} band can’t come last here. Read the bands from the other end.`)
  return [
    {
      title: `${show(ohms)} ±${tolerance}%`,
      subtitle: `${show(ohms * (1 - tolerance / 100))} to ${show(ohms * (1 + tolerance / 100))}${drift ? `, ${drift} ppm/K` : ''}`,
      icon: icon(b),
      copy: show(ohms),
    },
  ]
}

function encode(text) {
  const [, number, prefix, rest] = text.match(/^(\d*\.?\d*)\s*([kmgr]?)(\d*)\s*(?:ohms?|[ΩΩ])?$/i) ?? []
  // "4k7" is 4.7 k.
  const ohms = (rest && prefix ? `${number}.${rest}` : number) * ({ k: 1e3, m: 1e6, g: 1e9 }[prefix?.toLowerCase()] ?? 1)
  if (!(ohms >= 0.1 && ohms < 1e11)) return []
  return [2, 3].flatMap((digits) => {
    const [n, e] = ohms.toExponential(digits - 1).split('e')
    const shift = e - digits + 1
    if (shift < -2 || shift > 9) return []
    const bands = [...n.replace('.', '')].map(Number)
    bands.push(shift < 0 ? 9 - shift : shift, digits > 2 ? 1 : 10)
    const title = bands.map((b) => COLORS[b]).join(', ')
    const value = n * 10 ** e
    return [{ title, subtitle: `${show(value)} ±${digits > 2 ? 1 : 5}%${Math.abs(value / ohms - 1) > 1e-9 ? ', the nearest with these bands' : ''}`, hint: `${digits + 2} bands`, icon: icon(bands), copy: title }]
  })
}

const NAME = 'black|brown|red|orange|yellow|green|blue|violet|purple|gr[ae]y|white|gold|silver'

const rows = (query) => {
  const text = query.trim().toLowerCase()
  const words = text.split(/[\s,-]+/).filter(Boolean)
  return words.length > 1 && words.every((w) => index(w) >= 0) ? (words.length > 2 ? decode(words) : []) : encode(text)
}

export default {
  id: 'resistor-colors',
  title: 'Resistor Colors',
  about: 'Read resistor color bands, or get the bands for a value.',
  icon: 'bolt',
  tags: ['Science'],
  items: [
    {
      title: 'Resistor Color Code',
      keywords: ['bands', 'ohm', 'electronics', 'resistance', 'tolerance', 'colour'],
      run: () => ({ title: 'Resistor Color Code', placeholder: 'yellow violet red gold, or 4.7k', empty: 'Type 3 to 6 colors in order, or a value from 0.1 ohm to 99 G such as 4.7k', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Resistor', match: new RegExp(`^(${NAME})([ ,-]+(${NAME})){2,5}$`, 'i'), top: true, search: rows }],
}

export const demo = 'yellow violet red gold'
export const tests = [
  { query: 'yellow violet red gold', first: '4.7 kΩ ±5%', shows: '4.465 kΩ to 4.935 kΩ', then: { pick: 0, copies: '4.7 kΩ' } },
  { query: 'brown black black red brown', first: '10 kΩ ±1%', shows: '9.9 kΩ to 10.1 kΩ' },
  { query: 'Red, Red, Orange', first: '22 kΩ ±20%' },
  { query: 'green blue gold silver', first: '5.6 Ω ±10%' },
  { query: 'orange orange white black brown red', first: '339 Ω ±1%', shows: '50 ppm/K' },
  { item: 0, type: '4.7k', rows: 2, first: 'yellow, violet, red, gold', shows: ['yellow, violet, black, brown, brown', '4 bands', '5 bands'], then: { pick: 0, copies: 'yellow, violet, red, gold' } },
  { item: 0, type: '4k7', first: 'yellow, violet, red, gold' },
  { item: 0, type: '0.47 ohm', first: 'yellow, violet, silver, gold', rows: 1 },
  { item: 0, type: '1M', first: 'brown, black, green, gold' },
  { item: 0, type: '1234', shows: ['1.2 kΩ ±5%, the nearest', '1.23 kΩ ±1%, the nearest'] },
  { item: 0, type: 'gold red red', fails: 'from the other end' },
  { item: 0, type: 'red red red white', fails: 'A white band can’t be the tolerance' },
  { item: 0, type: 'red red red gold gold white', fails: 'A white band can’t come last' },
  { item: 0, type: 'pink', rows: 0, shows: 'Type 3 to 6 colors' },
  { query: 'red team', rows: 0 },
]
