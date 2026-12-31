const SKY = {
  0: ['☀️', 'Clear'], 1: ['🌤️', 'Mostly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Overcast'], 45: ['🌫️', 'Fog'], 48: ['🌫️', 'Freezing fog'],
  51: ['🌦️', 'Light drizzle'], 53: ['🌦️', 'Drizzle'], 55: ['🌧️', 'Heavy drizzle'], 56: ['🌧️', 'Freezing drizzle'], 57: ['🌧️', 'Freezing drizzle'],
  61: ['🌦️', 'Light rain'], 63: ['🌧️', 'Rain'], 65: ['🌧️', 'Heavy rain'], 66: ['🌧️', 'Freezing rain'], 67: ['🌧️', 'Freezing rain'],
  71: ['🌨️', 'Light snow'], 73: ['🌨️', 'Snow'], 75: ['❄️', 'Heavy snow'], 77: ['🌨️', 'Snow grains'], 80: ['🌦️', 'Light showers'], 81: ['🌧️', 'Showers'],
  82: ['⛈️', 'Violent showers'], 85: ['🌨️', 'Snow showers'], 86: ['❄️', 'Heavy snow showers'], 95: ['⛈️', 'Thunderstorm'], 96: ['⛈️', 'Thunderstorm with hail'], 99: ['⛈️', 'Thunderstorm with hail'],
}
const sky = (code) => SKY[code] ?? ['🌡️', 'Unknown']

async function get(url, signal) {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error('Open-Meteo is not answering. Try again in a minute.')
  return res.json()
}

const find = async (name, signal) =>
  (await get(`https://geocoding-api.open-meteo.com/v1/search?count=3&name=${encodeURIComponent(name)}`, signal)).results ?? []

const region = (p) => [p.admin1 !== p.name && p.admin1, p.country].filter(Boolean).join(', ')

async function forecast(place, { prefs, signal }) {
  const us = prefs.unit === 'fahrenheit'
  const f = await get(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&timezone=auto${us ? '&temperature_unit=fahrenheit&wind_speed_unit=mph' : ''}` +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    signal,
  )
  const c = f.current
  const [emoji, text] = sky(c.weather_code)
  const deg = (n) => `${Math.round(n)}°`
  const days = f.daily.time.map((day, i) => {
    const [e, t] = sky(f.daily.weather_code[i])
    const name = i ? new Date(day + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' }) : 'Today'
    return `| ${name} | ${e} ${t} | ${deg(f.daily.temperature_2m_max[i])} | ${deg(f.daily.temperature_2m_min[i])} | ${f.daily.precipitation_probability_max[i] ?? '–'}${f.daily.precipitation_probability_max[i] == null ? '' : '%'} |`
  })
  return {
    title: `Weather in ${place.name}`,
    detail: `# ${emoji} ${deg(c.temperature_2m)} ${text}\n\nFeels like ${deg(c.apparent_temperature)}, humidity ${c.relative_humidity_2m}%, wind ${Math.round(c.wind_speed_10m)} ${us ? 'mph' : 'km/h'}.\n\n| Day | Sky | High | Low | Rain |\n| --- | --- | ---: | ---: | ---: |\n${days.join('\n')}`,
    meta: [
      { label: 'Place', value: [place.name, region(place)].filter(Boolean).join(', ') },
      { label: 'Source', value: 'Open-Meteo', href: 'https://open-meteo.com' },
    ],
    copy: `${place.name}: ${deg(c.temperature_2m)}${us ? 'F' : 'C'}, ${text.toLowerCase()}`,
  }
}

export default {
  id: 'weather',
  title: 'Weather',
  about: 'Current weather and a 7-day forecast for any city.',
  icon: 'cloud',
  tags: ['Live'],
  prefs: [
    { name: 'unit', label: 'Units', type: 'select', value: 'celsius', options: [{ title: 'Celsius, km/h', value: 'celsius' }, { title: 'Fahrenheit, mph', value: 'fahrenheit' }] },
  ],
  items: [
    {
      title: 'Weather Forecast',
      keywords: ['temperature', 'rain', 'snow', 'wind'],
      args: [{ name: 'city', placeholder: 'City' }],
      async run(ctx) {
        const [place] = await find(ctx.args.city, ctx.signal)
        if (!place) throw new Error(`No place called “${ctx.args.city}”`)
        return forecast(place, ctx)
      },
    },
  ],
  sources: [
    {
      title: 'Weather',
      // “temperature 20 c to f” is not about a place.
      match: /^(?:weather|forecast|temperature)(?: (?:in|for|at))? ([^\s\d-].+)$/i,
      wait: 200,
      top: true,
      async search(query, { signal }) {
        const places = await find(query.replace(/^\S+( (in|for|at))? /i, ''), signal)
        return places.map((p) => ({
          id: `${p.latitude},${p.longitude}`,
          title: `Weather in ${p.name}`,
          subtitle: region(p),
          icon: 'cloud',
          run: (ctx) => forecast(p, ctx),
        }))
      },
    },
  ],
}

export const demo = 'weather in tokyo'
export const live = [
  'https://geocoding-api.open-meteo.com/v1/search?count=1&name=Tokyo',
  'https://api.open-meteo.com/v1/forecast?latitude=35.7&longitude=139.7&current=temperature_2m',
]

const mock = {
  'https://geocoding-api.open-meteo.com/v1/search?count=3&name=Tokyo': { results: [{ name: 'Tokyo', admin1: 'Tokyo', country: 'Japan', latitude: 35.69, longitude: 139.69 }] },
  'https://geocoding-api.open-meteo.com/v1/search?count=3&name=Lisbon': { results: [{ name: 'Lisbon', admin1: 'Lisbon', country: 'Portugal', latitude: 38.72, longitude: -9.13 }] },
  'https://api.open-meteo.com/v1/forecast?latitude=38.72&longitude=-9.13': {
    current: { temperature_2m: 14.2, apparent_temperature: 12.9, relative_humidity_2m: 71, wind_speed_10m: 13.4, weather_code: 2 },
    daily: {
      time: ['2026-01-15', '2026-01-16', '2026-01-17', '2026-01-18', '2026-01-19', '2026-01-20', '2026-01-21'], weather_code: [2, 1, 0, 3, 61, 80, 1],
      temperature_2m_max: [15.6, 16.1, 16.8, 15.2, 14.1, 13.7, 15.3], temperature_2m_min: [9.2, 8.7, 8.4, 9.6, 10.8, 9.9, 8.1], precipitation_probability_max: [10, 5, 0, 25, 80, 65, 10],
    },
  },
  'https://geocoding-api.open-meteo.com/': {},
  'https://api.open-meteo.com/v1/forecast?latitude=35.69&longitude=139.69': {
    current: { temperature_2m: 3.8, apparent_temperature: 1.8, relative_humidity_2m: 90, wind_speed_10m: 2.2, weather_code: 2 },
    daily: { time: ['2026-01-15', '2026-01-16'], weather_code: [51, 0], temperature_2m_max: [14.5, 9.1], temperature_2m_min: [1, 0.3], precipitation_probability_max: [84, null] },
  },
}
export const tests = [
  {
    mock,
    item: 0,
    args: { city: 'Tokyo' },
    shows: ['# ⛅ 4° Partly cloudy', 'wind 2 km/h', '| Today | 🌦️ Light drizzle | 15° | 1° | 84% |', '| Fri | ☀️ Clear | 9° | 0° | – |', 'Tokyo, Japan'],
    then: { enter: true, copies: 'Tokyo: 4°C, partly cloudy' },
  },
  { mock, item: 0, args: { city: 'Nowhereville' }, fails: 'No place called “Nowhereville”' },
  { mock: { 'https:': 503 }, item: 0, args: { city: 'Tokyo' }, fails: 'not answering' },
  { mock, prefs: { unit: 'fahrenheit' }, query: 'weather in Tokyo', rows: 1, first: 'Weather in Tokyo', then: { pick: 0, shows: 'mph' } },
  { query: 'weather', rows: 0 },
  { query: 'temperature 20 c to f', rows: 0 },
  { mock, item: 0, args: { city: 'Lisbon' }, shows: ['# ⛅ 14° Partly cloudy', '| Mon | 🌦️ Light rain | 14° | 11° | 80% |'], then: { enter: true, copies: 'Lisbon: 14°C, partly cloudy', preview: true } },
]
