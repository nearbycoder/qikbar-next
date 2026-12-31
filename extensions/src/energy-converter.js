// Symbol, name, size in joules, other spellings. The Btu is the international one.
const UNITS = `kWh|Kilowatt hours|3.6e6
Wh|Watt hours|3600
kcal|Kilocalories, or food Calories|4184
kJ|Kilojoules|1e3
MJ|Megajoules|1e6
J|Joules|1|joule joules
cal|Calories|4.184
Btu|British thermal units|1055.05585262
therm|Therms, in the US|1.054804e8|therms
ft·lbf|Foot-pounds|1.3558179483314|ft-lb ftlb ft-lbf
MWh|Megawatt hours|3.6e9
eV|Electronvolts|1.602176634e-19
t TNT|Tons of TNT|4.184e9|tnt`
  .split('\n')
  .map((line) => line.split('|'))

const fmt = (v) => (v && (v < 1e-4 || v >= 1e12) ? v.toExponential(4) : v.toLocaleString(undefined, { maximumSignificantDigits: 6 }))

function rows(query) {
  const [, number, name = ''] = query.replace(/,(?=\d{3})/g, '').match(/^\s*(\d*\.?\d+(?:e[+-]?\d+)?)\s*(\S*)\s*$/i) ?? []
  const key = name.toLowerCase()
  const unit = key ? UNITS.find(([symbol, , , more = '']) => [symbol.toLowerCase(), ...more.split(' ')].includes(key)) : UNITS[0]
  // "mJ" is not "MJ". All in small letters, the large one is meant.
  if (!number || !unit || /^m[A-Z]/.test(name)) return []
  const joules = number * unit[2]
  const row = (title, hint) => ({ id: hint, title, hint, icon: 'bolt', copy: title })
  const hours = joules / 3.6e6
  return [
    ...UNITS.filter((u) => u !== unit).map(([symbol, hint, size]) => row(`${fmt(joules / size)} ${symbol}`, hint)),
    ...(hours > 1e-3 && hours < 1e6 ? [row(hours < 1 ? `${fmt(hours * 60)} min` : `${fmt(hours)} h`, 'A 1000 W heater runs for')] : []),
  ]
}

export default {
  id: 'energy-converter',
  title: 'Energy Converter',
  about: 'Convert kWh, joules, calories, Btu, eV and more, all at once.',
  icon: 'bolt',
  tags: ['Science'],
  items: [
    {
      title: 'Convert Energy',
      keywords: ['joule', 'kwh', 'calories', 'kcal', 'kj', 'btu', 'therm', 'electronvolt', 'foot-pound', 'watt hour', 'food'],
      run: () => ({ title: 'Convert Energy', placeholder: '250 kcal', empty: 'Type a number and a unit: kWh, kcal, kJ, J, cal, Btu, therm, eV or ft-lb', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Energy', match: /^\d[\d.,]* ?([km]?wh|k?cal|[km]j|joules?|btu|therms?|ft-lbf?)$/i, top: true, limit: 6, search: rows }],
}

export const demo = '250 kcal'
export const tests = [
  { query: '250 kcal', preview: true, first: '0.290556 kWh', rows: 6, shows: ['1,046 kJ', '290.556 Wh'], then: { pick: '1,046 kJ', copies: '1,046 kJ' } },
  { item: 0, type: '1 kWh', rows: 13, shows: ['3.6 MJ', '860.421 kcal', '3,412.14 Btu', '2.2469e+25 eV', '1 h'], hides: '1 kWh' },
  { item: 0, type: '1 therm', shows: ['29.3001 kWh', '105.48 MJ'] },
  { item: 0, type: '13.6 eV', shows: '2.1790e-18 J' },
  { item: 0, type: '10 ft-lb', shows: '13.5582 J' },
  { item: 0, type: '5 mWh', rows: 0 },
  { item: 0, type: '5 mwh', first: '5,000 kWh' },
  { item: 0, type: '15 kilotons', rows: 0, shows: 'Type a number and a unit' },
  { query: '250 kcal to kJ', rows: 0 },
  { query: '5 joule thieves', rows: 0 },
]
