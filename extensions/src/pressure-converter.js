// Symbol, name, size in pascals, other spellings. Water and mercury columns are the conventional ones.
const UNITS = `bar|Bar|1e5
psi|Pounds per square inch|6894.757293168|lbf/in²
kPa|Kilopascals|1e3
atm|Standard atmospheres|101325
mmHg|Millimeters of mercury|133.322387415
hPa|Hectopascals or millibars|100|mbar mb
inHg|Inches of mercury|3386.388640341|"hg
Torr|Torr|133.32236842105
kgf/cm²|Kilograms per square centimeter|98066.5|kg/cm² kg/cm2 kgf/cm2 at
MPa|Megapascals|1e6
cmH₂O|Centimeters of water|98.0665|cmh2o
inH₂O|Inches of water|249.08891|inh2o
Pa|Pascals|1`
  .split('\n')
  .map((line) => line.split('|'))

const fmt = (v) => (v && (v < 1e-4 || v >= 1e12) ? v.toExponential(4) : v.toLocaleString(undefined, { maximumSignificantDigits: 6 }))

function rows(query) {
  const [, number, name = ''] = query.replace(/,(?=\d{3})/g, '').replace(',', '.').match(/^\s*(\d*\.?\d+(?:e[+-]?\d+)?)\s*(\S*)\s*$/i) ?? []
  const key = name.toLowerCase()
  const unit = key ? UNITS.find(([symbol, , , more = '']) => [symbol.toLowerCase(), ...more.split(' ')].includes(key)) : UNITS[0]
  // "mPa" is not "MPa". All in small letters, the large one is meant.
  if (!number || !unit || /^m[A-Z]/.test(name)) return []
  return UNITS.filter((u) => u !== unit).map(([symbol, hint, size]) => {
    const title = `${fmt((number * unit[2]) / size)} ${symbol}`
    return { id: symbol, title, subtitle: `${number} ${unit[0]}`, hint, icon: 'convert', copy: title }
  })
}

export default {
  id: 'pressure-converter',
  title: 'Pressure Converter',
  about: 'Convert psi, bar, kPa, atm, mmHg and more, all at once.',
  icon: 'convert',
  tags: ['Science'],
  items: [
    {
      title: 'Convert Pressure',
      keywords: ['psi', 'bar', 'pascal', 'atm', 'mmhg', 'torr', 'inhg', 'millibar', 'tire', 'barometer', 'vacuum'],
      run: () => ({ title: 'Convert Pressure', placeholder: '32 psi', empty: 'Type a number and a unit: psi, bar, kPa, atm, mmHg, hPa, inHg, Torr or inH2O', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Pressure', match: /^\d[\d.,]* ?(psi|m?bar|[hkm]?pa|atm|mmhg|inhg|torr|cmh2o|inh2o)$/i, top: true, limit: 6, search: rows }],
}
export const demo = '32 psi'
export const tests = [
  { query: '32 psi', preview: true, first: '2.20632 bar', rows: 6, shows: ['220.632 kPa', '2.17747 atm', '1,654.88 mmHg', '2,206.32 hPa'], then: { pick: 1, copies: '220.632 kPa' } },
  { query: '1013.25 mbar', shows: ['1 atm', '760 mmHg', '14.6959 psi', '29.9213 inHg'] },
  { item: 0, type: '2.5', rows: 12, first: '36.2594 psi', shows: '2.5 bar' },
  { item: 0, type: '120 mmHg', shows: '15.9987 kPa' },
  { item: 0, type: '10 inH2O', shows: ['25.4 cmH₂O', '2,490.89 Pa'] },
  { item: 0, type: '1 kg/cm2', shows: ['14.2233 psi', '0.980665 bar'] },
  { query: '1,5 bar', shows: '150 kPa' },
  { query: '5 mPa', rows: 0 },
  { item: 0, type: '5 miles', rows: 0, shows: 'Type a number and a unit' },
  { query: '32 psi in bar', rows: 0 },
  { query: '3 bars', rows: 0 },
]
