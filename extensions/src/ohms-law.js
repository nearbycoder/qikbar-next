const PREFIX = { p: 1e-12, n: 1e-9, u: 1e-6, µ: 1e-6, μ: 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 }
const { sqrt } = Math

/** 4700 → "4.7 kΩ" */
function show(v, unit) {
  const [size, prefix] = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ']].find(([s]) => v >= s * 0.99999) ?? [1e-9, 'n']
  return `${+(v / size).toPrecision(4)} ${prefix}${unit}`
}

/** Reads the two known values, such as `12V 20mA`. */
function known(text) {
  const found = {}
  // Commas between thousands go, and one before decimals becomes a point.
  text = text.replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/(\d),(?=\d)/g, '$1.')
  for (const [, number, prefix, name] of text.matchAll(/(\d*\.?\d+(?:e[+-]?\d+)?)\s*([pnuµμmkKMG]?)(v(?:olts?)?|a(?:mps?)?|w(?:atts?)?|ohms?|[ΩΩ]|r\b)/gi)) {
    const unit = /^[vaw]/i.test(name) ? name[0].toUpperCase() : 'Ω'
    if (!(number > 0) || found[unit]) throw new Error('Enter two different values above zero, such as 12V 20mA')
    // "10K" and "10 k" are both kilo, but M and m differ.
    found[unit] = number * (PREFIX[prefix] ?? 1)
  }
  return found
}

function rows(query) {
  let { V, A, Ω: R, W } = known(query)
  if ([V, A, R, W].filter(Boolean).length < 2) return []
  if ([V, A, R, W].filter(Boolean).length > 2) throw new Error('Enter only two values; the other two follow from them')
  const how = V && A ? 'R = V / I, P = V × I' : V && R ? 'I = V / R, P = V² / R' : V ? 'I = P / V, R = V² / P' : A && R ? 'V = I × R, P = I² × R' : A ? 'V = P / I, R = P / I²' : 'V = √(P × R), I = √(P / R)'
  const given = { V, A, Ω: R, W }
  V ??= A ? (R ? A * R : W / A) : sqrt(W * R)
  A ??= R ? V / R : W / V
  const row = (hint, v, unit) => ({ id: hint, title: show(v, unit), subtitle: how, hint, icon: 'bolt', copy: show(v, unit) })
  const all = [row('Voltage', V, 'V'), row('Current', A, 'A'), row('Resistance', V / A, 'Ω'), row('Power', V * A, 'W')]
  // What people don't know yet comes first.
  const typed = (r) => given[r.title.at(-1)] > 0
  return [...all.filter((r) => !typed(r)), ...all.filter(typed)]
}

export default {
  id: 'ohms-law',
  title: "Ohm's Law",
  about: 'Enter two of volts, amps, ohms and watts to get the other two.',
  icon: 'bolt',
  tags: ['Science'],
  items: [
    {
      title: "Ohm's Law",
      keywords: ['voltage', 'current', 'resistance', 'power', 'volt', 'amp', 'watt', 'electronics', 'circuit'],
      run: () => ({ title: "Ohm's Law", placeholder: '12V 20mA', empty: 'Type two values with units, such as 12V 20mA, 5V 220ohm or 60W 230V', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: "Ohm's Law", match: /^(\d*\.)?\d+ ?[mkµu]?(v|a|w|ohms?|Ω)[ ,]+(\d*\.)?\d+ ?[mkµu]?(v|a|w|ohms?|Ω)$/i, top: true, search: rows }],
}

export const demo = '12V 20mA'
export const tests = [
  { query: '12V 20mA', rows: 4, first: '600 Ω', shows: ['12 V', '20 mA', '600 Ω', '240 mW', 'R = V / I'], then: { pick: 0, copies: '600 Ω' } },
  { query: '60w, 230v', shows: ['260.9 mA', '881.7 Ω'] },
  { item: 0, type: '5V 4.7kohm', shows: ['1.064 mA', '5.319 mW'] },
  { item: 0, type: '2A 10Ω', shows: ['20 V', '40 W'] },
  { item: 0, type: '2A 100W', shows: ['50 V', '25 Ω'] },
  { item: 0, type: '100 W 4 ohms', shows: ['20 V', '5 A'] },
  { item: 0, type: '1.5V 1Mohm', shows: ['1.5 µA', '2.25 µW'] },
  { item: 0, type: '1,500V 2A', shows: ['1.5 kV', '750 Ω'] },
  { item: 0, type: '1,5V 2A', shows: ['1.5 V', '750 mΩ'] },
  { item: 0, type: '1e3V 2A', shows: ['1 kV', '500 Ω'] },
  { item: 0, type: '12V', rows: 0, shows: 'Type two values' },
  { item: 0, type: '12V 5V', fails: 'two different values' },
  { item: 0, type: '12V 2A 6ohm', fails: 'only two values' },
  { item: 0, type: '0V 2A', fails: 'above zero' },
  { query: '12 votes 3 abstentions', rows: 0 },
]
