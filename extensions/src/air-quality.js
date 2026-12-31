// The upper end of each level, from the European Environment Agency and the US EPA.
const EU = [[20, 'good'], [40, 'fair'], [60, 'moderate'], [80, 'poor'], [100, 'very poor'], [Infinity, 'extremely poor']]
const US = [[50, 'good'], [100, 'moderate'], [150, 'unhealthy for sensitive groups'], [200, 'unhealthy'], [300, 'very unhealthy'], [Infinity, 'hazardous']]
const PARTS = { pm2_5: 'Fine dust, PM2.5', pm10: 'Dust, PM10', ozone: 'Ozone', nitrogen_dioxide: 'Nitrogen dioxide', sulphur_dioxide: 'Sulfur dioxide', carbon_monoxide: 'Carbon monoxide' }
const level = (scale, n) => (n == null ? 'no data' : `${Math.round(n)}, ${scale.find(([top]) => Math.round(n) <= top)[1]}`)

async function get(url, signal) {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error('Open-Meteo is not answering. Try again in a minute.')
  return res.json()
}

export default {
  id: 'air-quality',
  title: 'Air Quality',
  about: 'The air quality index and the pollutants in the air of any city.',
  icon: 'leaf',
  tags: ['Live'],
  items: [
    {
      title: 'Check Air Quality',
      keywords: ['aqi', 'pollution', 'smog', 'ozone', 'pm2.5', 'dust', 'uv'],
      args: [{ name: 'city', placeholder: 'City' }],
      async run({ args, signal }) {
        const [place] = (await get(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(args.city.trim())}`, signal)).results ?? []
        if (!place) throw new Error(`No place called “${args.city}”`)
        const { current } = await get(
          `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.latitude}&longitude=${place.longitude}&timezone=auto&current=european_aqi,us_aqi,uv_index,${Object.keys(PARTS)}`,
          signal,
        )
        const eu = level(EU, current.european_aqi)
        const us = level(US, current.us_aqi)
        return {
          title: `Air in ${place.name}`,
          detail: `# ${eu}\n\nEuropean index: ${eu}. US index: ${us}. UV index: ${current.uv_index ?? 'no data'}.\n\n| In the air | µg/m³ |\n| --- | ---: |\n${Object.entries(PARTS).map(([key, name]) => `| ${name} | ${current[key] ?? 'no data'} |`).join('\n')}\n\nCalculated by a weather model for a wide area, not measured in your street.`,
          meta: [
            { label: 'Place', value: [place.name, place.admin1, place.country].filter(Boolean).join(', ') },
            { label: 'Local time', value: current.time.replace('T', ' ') },
            { label: 'Source', value: 'Open-Meteo and CAMS', href: 'https://open-meteo.com/en/docs/air-quality-api' },
          ],
          copy: `Air quality in ${place.name}: ${eu} (European index), ${us} (US index)`,
        }
      },
    },
  ],
}

export const demo = 'air quality'
export const live = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=48.85&longitude=2.35&current=european_aqi'

const at = (n) => `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${n}&`
const mock = {
  'https://geocoding-api.open-meteo.com/v1/search?count=1&name=Paris': { results: [{ name: 'Paris', admin1: 'Île-de-France', country: 'France', latitude: 1, longitude: 2 }] },
  'https://geocoding-api.open-meteo.com/v1/search?count=1&name=Delhi': { results: [{ name: 'Delhi', country: 'India', latitude: 3, longitude: 4 }] },
  'https://geocoding-api.open-meteo.com/': {},
  [at(1)]: { current: { time: '2026-01-15T13:00', european_aqi: 40, us_aqi: 51, uv_index: 1.2, pm2_5: 5.3, pm10: 11.2, ozone: 46, nitrogen_dioxide: 27.8, sulphur_dioxide: 1, carbon_monoxide: 180 } },
  [at(3)]: { current: { time: '2026-01-15T17:30', european_aqi: 101, us_aqi: 151, uv_index: null, pm2_5: 160 } },
}
export const tests = [
  { mock, item: 0, args: { city: 'Paris' }, shows: ['# 40, fair', 'US index: 51, moderate', '| Fine dust, PM2.5 | 5.3 |', 'Paris, Île-de-France, France', '2026-01-15 13:00'], then: { enter: true, copies: 'Air quality in Paris: 40, fair (European index), 51, moderate (US index)' } },
  { mock, item: 0, args: { city: 'Delhi' }, shows: ['# 101, extremely poor', '151, unhealthy.', 'UV index: no data', '| Ozone | no data |'] },
  { mock, item: 0, args: { city: 'Nowhere' }, fails: 'No place called “Nowhere”' },
  { mock: { 'https:': 500 }, item: 0, args: { city: 'Paris' }, fails: 'Open-Meteo is not answering' },
]
