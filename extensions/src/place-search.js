export default {
  id: 'place-search',
  title: 'Place Search',
  about: 'Coordinates, elevation, population and time zone of any place on Earth.',
  icon: 'place',
  tags: ['Live'],
  items: [
    {
      title: 'Find Coordinates of a Place',
      keywords: ['latitude', 'longitude', 'geocode', 'city', 'elevation', 'timezone', 'gps'],
      run: () => ({
        title: 'Places on Open-Meteo',
        placeholder: 'City, village, mountain or postal code',
        empty: 'Type the name of a place',
        wait: 250,
        async list(query, { signal }) {
          if (query.trim().length < 2) return []
          const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=20&name=${encodeURIComponent(query.trim())}`, { signal })
          if (!res.ok) throw new Error('Open-Meteo is not answering. Try again in a minute.')
          return ((await res.json()).results ?? []).map((p) => {
            const at = `${p.latitude}, ${p.longitude}`
            const facts = [p.admin1, p.country, p.population && `${p.population.toLocaleString()} people`, p.elevation != null && `elevation ${Math.round(p.elevation)} m`, p.timezone]
            return {
              id: String(p.id),
              title: p.name,
              subtitle: facts.filter(Boolean).join(', '),
              icon: 'place',
              hint: at,
              copy: at,
              actions: [
                { title: 'Open Map', icon: 'map', run: (ctx) => ctx.go(`https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=12/${p.latitude}/${p.longitude}`) },
                ...(p.timezone ? [{ title: 'Copy Time Zone', icon: 'clock', run: () => ({ copy: p.timezone }) }] : []),
                { title: 'Data by Open-Meteo', icon: 'external', run: (ctx) => ctx.go('https://open-meteo.com') },
              ],
            }
          })
        },
      }),
    },
  ],
}

export const demo = 'coordinates place'
export const live = 'https://geocoding-api.open-meteo.com/v1/search?count=1&name=Springfield'

const mock = {
  'https://geocoding-api.open-meteo.com/v1/search?count=20&name=Springfield': {
    results: [
      { id: 1, name: 'Springfield', latitude: 37.21533, longitude: -93.29824, elevation: 396, timezone: 'America/Chicago', population: 170188, country: 'United States', admin1: 'Missouri' },
      { id: 2, name: 'Springfield Rock', latitude: -70, longitude: 0, elevation: 0 },
    ],
  },
  'https://geocoding-api.open-meteo.com/': { generationtime_ms: 1 },
}
export const tests = [
  {
    mock: {
      'https:': {
        results: [
          ['Missouri', 37.21533, -93.29824, 396, 'America/Chicago', 170188],
          ['Massachusetts', 42.10148, -72.58981, 21, 'America/New_York', 155929],
          ['Illinois', 39.80172, -89.64371, 182, 'America/Chicago', 114394],
          ['Oregon', 44.04624, -123.02203, 139, 'America/Los_Angeles', 61851],
          ['Ohio', 39.92423, -83.80882, 298, 'America/New_York', 58662],
        ].map(([admin1, latitude, longitude, elevation, timezone, population], id) => ({ id, name: 'Springfield', country: 'United States', admin1, latitude, longitude, elevation, timezone, population })),
      },
    },
    item: 0,
    type: 'Springfield',
    rows: 5,
    shows: '39.80172, -89.64371',
    preview: true,
  },
  { mock, item: 0, rows: 0, shows: 'Type the name', then: [{ type: 'Springfield', rows: 2, shows: ['Missouri, United States, 170,188 people, elevation 396 m, America/Chicago', '37.21533, -93.29824', 'elevation 0 m'] }, { pick: 0, copies: '37.21533, -93.29824' }] },
  { mock, item: 0, type: 'Springfield', action: 'Map', opens: 'https://www.openstreetmap.org/?mlat=37.21533&mlon=-93.29824#map=12/37.21533/-93.29824' },
  { mock, item: 0, type: 'Springfield', action: 'Time Zone', copies: 'America/Chicago' },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'xx', fails: 'Open-Meteo is not answering' },
]
