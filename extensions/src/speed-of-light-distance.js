const C = 299792.458
const UNITS = { m: 1e-3, km: 1, ft: 0.0003048, mi: 1.609344, mile: 1.609344, miles: 1.609344, au: 149597870.7, ly: C * 31557600, pc: C * 31557600 * 3.261563777 }

const PLACES = `Around the Earth|40075 km
Geostationary satellite|35786 km
Moon|384400 km
Sun|1 au
Venus at its closest|38.2e6 km
Mars at its closest|54.6e6 km
Mars at its farthest|401.4e6 km
Jupiter at its closest|588.5e6 km
Saturn at its closest|1205.5e6 km
Neptune at its closest|4319e6 km
Voyager 1 in late 2026|25.9e9 km
Proxima Centauri, the nearest star|4.25 ly
Sirius|8.6 ly
Vega|25 ly
Orion Nebula|1340 ly
Center of the Milky Way|26700 ly
Andromeda Galaxy|2.5e6 ly`

const n = (v, digits = 4) => v.toLocaleString(undefined, { maximumSignificantDigits: digits })

function time(s) {
  const years = s / 31557600
  if (years > 0.99999) return years >= 1e6 ? `${n(years / 1e6)} million years` : `${n(years)} year${n(years) === '1' ? '' : 's'}`
  if (s < 1) return s < 1e-6 ? `${n(s * 1e9)} ns` : s < 1e-3 ? `${n(s * 1e6)} µs` : `${n(s * 1e3)} ms`
  if (s < 60) return `${n(s, 3)} s`
  if (s >= 172800) return `${n(s / 86400, 3)} days`
  // Rounded to the smaller unit first, so that no part reaches 60.
  const [size, big, small] = s < 3600 ? [1, 'min', 's'] : [60, 'h', 'min']
  const all = Math.round(s / size)
  return `${Math.floor(all / 60)} ${big} ${all % 60} ${small}`
}

function row(title, distance) {
  const [value, unit] = distance.split(' ')
  const t = time((value * UNITS[unit.toLowerCase()]) / C)
  return { title, subtitle: `${n(+value, 6)} ${unit === 'au' ? 'AU' : unit}`, hint: t, icon: 'sun', copy: t }
}

export default {
  id: 'speed-of-light-distance',
  title: 'Light Travel Time',
  about: 'How long light or a radio signal takes to reach the Moon, Mars or any distance.',
  icon: 'sun',
  tags: ['Science'],
  items: [
    {
      title: 'Light Travel Time',
      keywords: ['speed of light', 'distance', 'light year', 'signal delay', 'latency', 'space', 'astronomy', 'light minute'],
      run: () => ({
        title: 'Light Travel Time',
        placeholder: 'mars, or a distance such as 5000 km',
        empty: 'Not on the list. Type a distance in km, mi, m, AU, ly or pc.',
        wait: 0,
        list(query) {
          const q = query.trim().toLowerCase().replace(/,(?=\d{3})/g, '')
          const [, number, unit] = q.match(/^(\d*\.?\d+(?:e\d+)?)\s*([a-z]+)$/) ?? []
          if (UNITS[unit]) return [row('Your distance', `${number} ${unit}`)]
          return PLACES.split('\n').map((line) => row(...line.split('|'))).filter((r) => r.title.toLowerCase().includes(q))
        },
      }),
    },
  ],
}

export const demo = 'light travel time'
export const tests = [
  { item: 0, rows: 17, shows: ['1.28 s', '8 min 19 s', '133.7 ms', '26,700 years', '2.5 million years', '4.25 years', '24 h 0 min'], then: { pick: 'Sun', copies: '8 min 19 s' } },
  { item: 0, type: 'mars', rows: 2, shows: ['3 min 2 s', '22 min 19 s', '54,600,000 km'] },
  { item: 0, type: '6000 km', rows: 1, shows: '20.01 ms' },
  { item: 0, type: '1,000 km', rows: 1, shows: '3.336 ms' },
  { item: 0, type: '1 ly', check: ({ rows }) => rows[0].hint === '1 year' },
  { item: 0, type: '1 ft', shows: '1.017 ns' },
  { item: 0, type: '30 AU', shows: '4 h 10 min' },
  { item: 0, type: '1 pc', shows: '3.262 years' },
  { item: 0, type: '173.5 au', shows: '24 h 3 min' },
  { item: 0, type: 'narnia', rows: 0, shows: 'Type a distance' },
]
