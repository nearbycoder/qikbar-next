// Name, symbol, value, unit. CODATA 2022; `=` marks values that are exact by definition; those with endless digits stop after ten.
const DATA = `Speed of light|c|=299792458|m/s
Planck constant|h|=6.62607015e-34|J·s
Reduced Planck constant|ħ|=1.054571817e-34|J·s
Gravitational constant|G|6.67430e-11|m³/(kg·s²)
Standard gravity|g|=9.80665|m/s²
Elementary charge|e|=1.602176634e-19|C
Electronvolt|eV|=1.602176634e-19|J
Boltzmann constant|k|=1.380649e-23|J/K
Avogadro constant|Nₐ|=6.02214076e23|1/mol
Gas constant|R|=8.314462618|J/(mol·K)
Faraday constant|F|=96485.33212|C/mol
Stefan–Boltzmann constant|σ|=5.670374419e-8|W/(m²·K⁴)
Wien displacement constant|b|=2.897771955e-3|m·K
Standard atmosphere|atm|=101325|Pa
Electron mass|mₑ|9.1093837139e-31|kg
Proton mass|mₚ|1.67262192595e-27|kg
Neutron mass|mₙ|1.67492750056e-27|kg
Atomic mass constant|u|1.66053906892e-27|kg
Electron rest energy|mₑc²|0.51099895069|MeV
Proton rest energy|mₚc²|938.27208943|MeV
Proton to electron mass ratio|mₚ/mₑ|1836.152673426|
Fine-structure constant|α|7.2973525643e-3|
Rydberg constant|R∞|10973731.568157|1/m
Bohr radius|a₀|5.29177210544e-11|m
Classical electron radius|rₑ|2.8179403205e-15|m
Compton wavelength|λ|2.42631023538e-12|m
Vacuum permittivity|ε₀|8.8541878188e-12|F/m
Vacuum permeability|μ₀|1.25663706127e-6|N/A²
Impedance of free space|Z₀|376.730313412|Ω
Bohr magneton|μB|9.2740100657e-24|J/T
Magnetic flux quantum|Φ₀|=2.067833848e-15|Wb
Josephson constant|KJ|=4.835978484e14|Hz/V
Von Klitzing constant|RK|=25812.80745|Ω
Planck length|lP|1.616255e-35|m
Planck time|tP|5.391247e-44|s
Planck mass|mP|2.176434e-8|kg
Planck temperature|TP|1.416784e32|K`

const HIGH = '⁰¹²³⁴⁵⁶⁷⁸⁹'

function row(line) {
  const [title, symbol, raw, unit] = line.split('|')
  const value = raw.replace('=', '')
  const pretty = value.replace(/e(-?)(\d+)/, (_, minus, n) => ` × 10${minus && '⁻'}${n.replace(/\d/g, (d) => HIGH[d])}`)
  return {
    title,
    subtitle: `${pretty} ${unit}`.trim(),
    hint: symbol,
    icon: 'atom',
    keywords: [symbol, raw === value ? 'measured' : 'exact'],
    copy: value,
    actions: [{ title: 'Copy With Unit', icon: 'copy', run: () => ({ copy: `${symbol} = ${pretty} ${unit}`.trim() }) }],
  }
}

export default {
  id: 'physical-constants',
  title: 'Physical Constants',
  about: 'Look up and copy constants such as c, h, G and R. CODATA 2022 values.',
  icon: 'atom',
  tags: ['Science'],
  items: [
    {
      title: 'Physical Constants',
      keywords: ['speed of light', 'planck', 'boltzmann', 'avogadro', 'gravity', 'gas constant', 'electron', 'physics', 'codata'],
      run: () => ({ title: 'Physical Constants', placeholder: 'Name or symbol', empty: 'No such constant here', list: DATA.split('\n').map(row) }),
    },
  ],
}

export const demo = 'physical constants'
export const tests = [
  { item: 0, rows: 37, first: 'Speed of light', shows: '299792458 m/s', then: { pick: 0, copies: '299792458' } },
  { item: 0, type: 'avogadro', rows: 1, shows: '6.02214076 × 10²³ 1/mol', then: { pick: 0, copies: '6.02214076e23' } },
  { item: 0, type: 'gravitational', then: { action: 'Copy With Unit', copies: 'G = 6.67430 × 10⁻¹¹ m³/(kg·s²)' } },
  { item: 0, type: 'fine', shows: '7.2973525643 × 10⁻³', then: { action: 'Copy With Unit', copies: 'α = 7.2973525643 × 10⁻³' } },
  { item: 0, type: 'phlogiston', rows: 0, shows: 'No such constant' },
]
