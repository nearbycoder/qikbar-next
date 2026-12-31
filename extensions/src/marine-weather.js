async function get(url, signal) {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error('Open-Meteo is not answering. Try again in a minute.')
  return res.json()
}

const height = (m) => `${m.toFixed(1)} m (${(m * 3.28084).toFixed(1)} ft)`
/** Where waves come from, as one of eight directions. */
const from = (degrees) => ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(degrees / 45) % 8]

export default {
  id: 'marine-weather',
  title: 'Waves and Sea',
  about: 'Wave height, swell and water temperature for any coast, for seven days.',
  icon: '🌊',
  tags: ['Live'],
  items: [
    {
      title: 'Check Waves and Sea',
      keywords: ['surf', 'swell', 'marine', 'beach', 'water temperature', 'sailing', 'ocean'],
      args: [{ name: 'place', placeholder: 'Town by the sea' }],
      async run({ args, signal }) {
        const [place] = (await get(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(args.place.trim())}`, signal)).results ?? []
        if (!place) throw new Error(`No place called “${args.place}”`)
        const { current: c, daily } = await get(
          `https://marine-api.open-meteo.com/v1/marine?latitude=${place.latitude}&longitude=${place.longitude}&timezone=auto&current=wave_height,wave_direction,wave_period,sea_surface_temperature&daily=wave_height_max,wave_period_max,wave_direction_dominant`,
          signal,
        )
        if (c.wave_height == null) throw new Error(`${place.name} is not by the sea. Try a town on the coast.`)
        const t = c.sea_surface_temperature
        const water = t == null ? '' : ` Water ${Math.round(t)} °C (${Math.round(t * 1.8 + 32)} °F).`
        const days = daily.time.map((day, i) =>
          daily.wave_height_max[i] == null ? '' : `\n| ${i ? new Date(day + 'T12:00').toLocaleDateString(undefined, { weekday: 'long' }) : 'Today'} | ${height(daily.wave_height_max[i])} | ${Math.round(daily.wave_period_max[i])} s | ${from(daily.wave_direction_dominant[i])} |`,
        )
        return {
          title: `Sea at ${place.name}`,
          detail: `# ${height(c.wave_height)}\n\nWaves from the ${from(c.wave_direction)}, one every ${Math.round(c.wave_period)} seconds.${water}\n\n| Day | Highest waves | Period | From |\n| --- | ---: | ---: | --- |${days.join('')}\n\nA model for open water. Waves at the beach differ, and it is not made for navigation.`,
          meta: [
            { label: 'Place', value: [place.name, place.admin1, place.country].filter(Boolean).join(', ') },
            { label: 'Source', value: 'Open-Meteo', href: 'https://open-meteo.com/en/docs/marine-weather-api' },
          ],
          copy: `${place.name}: waves ${height(c.wave_height)} from the ${from(c.wave_direction)}.${water}`,
        }
      },
    },
  ],
}

export const demo = 'waves sea'
export const live = 'https://marine-api.open-meteo.com/v1/marine?latitude=43.48&longitude=-1.56&current=wave_height'

const G = 'https://geocoding-api.open-meteo.com/v1/search?count=1&name='
const M = 'https://marine-api.open-meteo.com/v1/marine?latitude='
const mock = {
  [G + 'Biarritz']: { results: [{ name: 'Biarritz', country: 'France', latitude: 43, longitude: -1 }] },
  [G + 'Vienna']: { results: [{ name: 'Vienna', country: 'Austria', latitude: 48, longitude: 16 }] },
  [G + 'Ericeira']: { results: [{ name: 'Ericeira', country: 'Portugal', latitude: 39, longitude: -9.4 }] },
  [G]: {},
  // 5.4 × 3.28084 = 17.7 and 13.6 × 1.8 + 32 = 56.5.
  [M + '43']: { current: { wave_height: 5.4, wave_direction: 307, wave_period: 11.95, sea_surface_temperature: 13.6 }, daily: { time: ['2026-01-15', '2026-01-16', '2026-01-17'], wave_height_max: [5.52, 1, null], wave_period_max: [12.1, 8.4, null], wave_direction_dominant: [310, 350, null] } },
  [M + '39']: {
    current: { wave_height: 2.1, wave_direction: 312, wave_period: 13.2, sea_surface_temperature: 15.3 },
    daily: { time: ['2026-01-15', '2026-01-16', '2026-01-17', '2026-01-18', '2026-01-19'], wave_height_max: [2.4, 1.9, 1.6, 2.2, 3.1], wave_period_max: [13.6, 12.4, 11.1, 12.7, 14.9], wave_direction_dominant: [312, 309, 301, 315, 318] },
  },
  [M + '48']: { current: { wave_height: null, sea_surface_temperature: null }, daily: {} },
}
export const tests = [
  {
    mock, item: 0, args: { place: 'Biarritz' }, shows: ['# 5.4 m (17.7 ft)', 'from the northwest, one every 12 seconds. Water 14 °C (56 °F).', '| Today | 5.5 m (18.1 ft) | 12 s | northwest |\n| Friday | 1.0 m (3.3 ft) | 8 s | north |\n\nA model'],
    then: { enter: true, copies: 'Biarritz: waves 5.4 m (17.7 ft) from the northwest. Water 14 °C (56 °F).' },
  },
  { mock, item: 0, args: { place: 'Vienna' }, fails: 'Vienna is not by the sea' },
  { mock, item: 0, args: { place: 'Nowhere' }, fails: 'No place called' },
  { mock: { 'https:': 500 }, item: 0, args: { place: 'x' }, fails: 'Open-Meteo is not answering' },
  { mock, item: 0, args: { place: 'Ericeira' }, then: { enter: true, copies: 'Ericeira: waves 2.1 m (6.9 ft) from the northwest. Water 15 °C (60 °F).', preview: true } },
]
