const C = 299792458
const UNITS = { hz: 1, khz: 1e3, mhz: 1e6, ghz: 1e9, thz: 1e12, pm: 1e-12, nm: 1e-9, µm: 1e-6, μm: 1e-6, um: 1e-6, mm: 1e-3, cm: 1e-2, m: 1, km: 1e3 }

const pick = (v, units) => {
  const [size, unit] = units.find(([s]) => v >= s) ?? units.at(-1)
  return `${+(v / size).toPrecision(5)} ${unit}`
}
const length = (v) => pick(v, [[1e3, 'km'], [1, 'm'], [0.01, 'cm'], [1e-3, 'mm'], [1e-6, 'µm'], [1e-9, 'nm'], [1e-12, 'pm']])
const energy = (v) => pick(v, [[1e6, 'MeV'], [1e3, 'keV'], [1, 'eV'], [1e-3, 'meV'], [1e-6, 'µeV'], [1e-9, 'neV'], [1e-12, 'peV']])

// Shortest wavelength of each band, in meters.
const BANDS = [
  [1, 'Radio'], [1e-3, 'Microwave'], [750e-9, 'Infrared'], [625e-9, 'Red light'], [590e-9, 'Orange light'], [565e-9, 'Yellow light'], [500e-9, 'Green light'],
  [485e-9, 'Cyan light'], [450e-9, 'Blue light'], [380e-9, 'Violet light'], [10e-9, 'Ultraviolet'], [10e-12, 'X-ray'], [0, 'Gamma ray'],
]

function rows(query) {
  const [, number, unit = ''] = query.trim().match(/^(\d*\.?\d+(?:e[+-]?\d+)?)\s*([a-zµμ]+)$/i) ?? []
  const size = UNITS[unit.toLowerCase()]
  // "mHz" is not "MHz".
  if (!(number > 0) || !size || /^mH/.test(unit)) return []
  const v = number * size
  const hertz = /hz$/i.test(unit)
  const f = hertz ? v : C / v
  const l = C / f
  const row = (hint, title, icon = 'atom') => ({ id: hint, title, hint, icon, copy: title })
  return [
    hertz ? row('Wavelength', length(l)) : row('Frequency', pick(f, [[1e18, 'EHz'], [1e15, 'PHz'], [1e12, 'THz'], [1e9, 'GHz'], [1e6, 'MHz'], [1e3, 'kHz'], [1, 'Hz']])),
    row('Band', BANDS.find(([min]) => l >= min)[1], 'eye'),
    ...(l >= 1e-3 ? [row('Quarter wave, for an antenna', length(l / 4), 'ruler')] : []),
    row('Photon energy', energy((6.62607015e-34 * f) / 1.602176634e-19), 'bolt'),
    ...(hertz && f >= 16 && f <= 2e4 ? [row('As sound in air at 20 °C', length(343.2 / f), 'volume')] : []),
  ]
}

export default {
  id: 'wavelength-frequency',
  title: 'Wavelength and Frequency',
  about: 'Convert between wavelength and frequency, with band and photon energy.',
  icon: 'wifi',
  tags: ['Science'],
  items: [
    {
      title: 'Convert Wavelength',
      keywords: ['frequency', 'hertz', 'hz', 'nm', 'nanometers', 'light', 'color', 'radio', 'antenna', 'photon energy', 'spectrum', 'sound'],
      run: () => ({ title: 'Convert Wavelength', placeholder: '2.4 GHz or 550 nm', empty: 'Type a frequency such as 2.4 GHz, or a wavelength such as 550 nm', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Wavelength and Frequency', match: /^(\d*\.)?\d+ ?([kmgt]?hz|nm|[µμu]m)$/i, top: true, search: rows }],
}

export const demo = '2.4 GHz'
export const tests = [
  { query: '2.4 GHz', first: '12.491 cm', shows: ['Microwave', '3.1228 cm', '9.9256 µeV'], then: { pick: 0, copies: '12.491 cm' } },
  { query: '550 nm', first: '545.08 THz', shows: ['Green light', '2.2543 eV'], hides: 'antenna' },
  { query: '440 Hz', first: '681.35 km', shows: ['Radio', '78 cm', 'As sound'] },
  { query: '100 MHz', first: '2.9979 m', shows: 'Radio' },
  { item: 0, type: '10.6 um', first: '28.282 THz', shows: 'Infrared' },
  { item: 0, type: '0.154 nm', shows: ['X-ray', '8.0509 keV'] },
  { item: 0, type: '2 m', first: '149.9 MHz', shows: '50 cm' },
  { item: 0, type: '0 Hz', rows: 0 },
  { query: '5 mHz', rows: 0 },
  { item: 0, type: 'blue', rows: 0, shows: 'Type a frequency' },
  { query: '5 meters', rows: 0 },
]
