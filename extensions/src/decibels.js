const fmt = (v) => (v && (v < 1e-4 || v >= 1e9) ? v.toExponential(3) : v.toLocaleString(undefined, { maximumSignificantDigits: 4 }))
const db = (v) => `${+v.toFixed(2)} dB`
const row = (hint, title) => ({ id: hint, title, hint, icon: 'volume', copy: title })

function rows(query) {
  const text = query.trim().replace('−', '-')
  // Levels of several sources add up as power: 60 + 60 dB is 63 dB.
  if (/^\d[\d.\s+]*(db)?[\d.\s+db]*$/i.test(text) && text.includes('+')) {
    const levels = text.match(/\d+\.?\d*/g).map(Number)
    const total = 10 * Math.log10(levels.reduce((sum, l) => sum + 10 ** (l / 10), 0))
    return levels.length > 1 && total < 3000 ? [row('Together', db(total))] : []
  }
  const [, number, unit = ''] = text.match(/^(-?\d*\.?\d+)\s*(dbm|db|mw|w|x|times)?$/i) ?? []
  const n = +number
  const kind = unit.toLowerCase()
  if (number == null || Math.abs(n) > (kind[0] === 'd' ? 600 : 1e30)) return []
  if (kind === 'db') return [row('Times the power', `${fmt(10 ** (n / 10))}×`), row('Times the voltage or sound pressure', `${fmt(10 ** (n / 20))}×`)]
  if (kind === 'dbm') {
    const mw = 10 ** (n / 10)
    return [row('Power', mw < 1000 ? `${fmt(mw)} mW` : `${fmt(mw / 1000)} W`), row('Voltage across 50 Ω', `${fmt(Math.sqrt(mw / 20))} V`)]
  }
  if (!(n > 0)) throw new Error('A ratio or a power must be above zero')
  if (kind.endsWith('w')) return [row('Level over 1 mW', `${+(10 * Math.log10(n) + (kind === 'w' ? 30 : 0)).toFixed(2)} dBm`)]
  return [row('If this is a power ratio', db(10 * Math.log10(n))), row('If it is voltage or sound pressure', db(20 * Math.log10(n)))]
}

export default {
  id: 'decibels',
  title: 'Decibels',
  about: 'Convert dB to ratios, dBm to watts, and add up sound levels.',
  icon: 'volume',
  tags: ['Science'],
  items: [
    {
      title: 'Convert Decibels',
      keywords: ['db', 'dbm', 'gain', 'loss', 'ratio', 'watts', 'sound level', 'loudness', 'amplitude', 'signal'],
      run: () => ({ title: 'Convert Decibels', placeholder: '20 dB, 30 dBm, 500 mW or 60 + 60 dB', empty: 'Type 20 dB, 30 dBm, 500 mW, a ratio such as 100, or levels to add: 60 + 60 dB', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Decibels', match: /^(-?(\d*\.)?\d+ ?dbm?|\d+( ?(db)? ?\+ ?\d+)+ ?db)$/i, top: true, search: rows }],
}

export const demo = '20 dB'
export const tests = [
  { query: '20 dB', rows: 2, first: '100×', shows: '10×', then: { pick: 0, copies: '100×' } },
  { query: '-3 db', first: '0.5012×', shows: '0.7079×' },
  { query: '30 dBm', first: '1 W', shows: ['7.071 V'] },
  { query: '60 + 60 dB', rows: 1, first: '63.01 dB' },
  { item: 0, type: '80 dB + 70 dB + 70', first: '80.79 dB' },
  { item: 0, type: '500 mW', first: '26.99 dBm' },
  { item: 0, type: '2', first: '3.01 dB', shows: '6.02 dB' },
  { item: 0, type: '0', fails: 'above zero' },
  { item: 0, type: 'loud', rows: 0, shows: 'Type 20 dB' },
  { query: '20 dbs', rows: 0 },
]
