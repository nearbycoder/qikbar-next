const FEEDS = { 'Magnitude 4.5 and up, last day': '4.5_day', 'Magnitude 4.5 and up, last week': '4.5_week', 'Magnitude 2.5 and up, last day': '2.5_day', 'All, last hour': 'all_hour', 'Significant, last month': 'significant_month' }

const ago = (ms) => {
  const minutes = Math.round((Date.now() - ms) / 6e4)
  const [n, unit] = minutes < 60 ? [minutes, 'minute'] : minutes < 2880 ? [Math.round(minutes / 60), 'hour'] : [Math.round(minutes / 1440), 'day']
  return new Intl.RelativeTimeFormat(undefined, { style: 'short' }).format(-n, unit)
}

export default {
  id: 'earthquakes-live',
  title: 'Latest Earthquakes',
  about: 'Earthquakes around the world from the US Geological Survey, newest first.',
  icon: 'alert',
  tags: ['Live'],
  items: [
    {
      title: 'Show Latest Earthquakes',
      keywords: ['quake', 'seismic', 'usgs', 'magnitude', 'tsunami', 'richter'],
      args: [{ name: 'which', options: Object.keys(FEEDS), optional: true }],
      run: ({ args }) => ({
        title: args.which,
        placeholder: 'Country or region',
        empty: 'No earthquakes to show',
        filter: true,
        async list(_, { signal }) {
          const res = await fetch(`https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${FEEDS[args.which]}.geojson`, { signal })
          if (!res.ok) throw new Error('The USGS is not answering. Try again in a minute.')
          return (await res.json()).features.map(({ id, properties: p, geometry: { coordinates: [lon, lat, depth] } }) => ({
            id,
            title: p.place ?? 'Unknown place',
            subtitle: [ago(p.time), `${Math.round(depth)} km deep`, p.tsunami && 'check for a tsunami warning', p.felt && `${p.felt} felt it`].filter(Boolean).join(', '),
            icon: p.mag >= 6 ? 'alert' : 'target',
            hint: p.mag == null ? '' : `M ${p.mag.toFixed(1)}`,
            href: p.url,
            actions: [{ title: 'Open Map', icon: 'map', run: (ctx) => ctx.go(`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=6/${lat}/${lon}`) }],
          }))
        },
      }),
    },
  ],
}

export const demo = 'latest earthquakes'
export const live = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson'

const quake = (id, hours, more, at = [138.08, -2.17, 10.4]) => ({ id, properties: { mag: 5.1, place: '248 km ESE of Biak, Indonesia', time: Date.parse('2026-01-15T12:00:00Z') - hours * 36e5, tsunami: 0, felt: null, url: `https://earthquake.usgs.gov/earthquakes/eventpage/${id}`, ...more }, geometry: { coordinates: at } })
const FEED = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/'
const mock = {
  [FEED + '4.5_day']: { features: [quake('a', 0.5), quake('b', 3, { mag: 7, tsunami: 1, felt: 40, place: 'Chile' }), quake('c', 72, { mag: null, place: null })] },
  [FEED + 'all_hour']: { features: [] },
}
const day = [
  quake('d1', 0.4, { mag: 4.8, place: '62 km SSW of Kokopo, Papua New Guinea' }, [152.05, -4.85, 54]),
  quake('d2', 2, { mag: 6.2, felt: 312, place: '41 km WNW of Coquimbo, Chile' }, [-71.75, -29.8, 31]),
  quake('d3', 5, { place: 'south of the Fiji Islands' }, [-178.2, -24.1, 540]),
  quake('d4', 9, { mag: 4.6, felt: 18, place: '27 km E of Hualien City, Taiwan' }, [121.87, 23.98, 16]),
  quake('d5', 14, { mag: 5.4, place: 'northern Mid-Atlantic Ridge' }, [-33.8, 35.3, 10]),
]
export const tests = [
  { mock: { [FEED + '4.5_day']: { features: day } }, item: 0, preview: true, rows: 5, shows: ['M 6.2', '312 felt it', '5 hr. ago'] },
  { mock, item: 0, rows: 3, shows: ['30 min. ago, 10 km deep', 'M 5.1', '3 hr. ago, 10 km deep, check for a tsunami warning, 40 felt it', 'M 7.0', '3 days ago'], then: [{ type: 'chile', rows: 1 }, { pick: 0, opens: /eventpage\/b$/ }] },
  { mock, item: 0, action: 'Map', opens: 'https://www.openstreetmap.org/?mlat=-2.17&mlon=138.08#map=6/-2.17/138.08' },
  { mock, item: 0, args: { which: 'All, last hour' }, rows: 0, shows: 'No earthquakes' },
  { mock: { 'https:': 500 }, item: 0, fails: 'USGS is not answering' },
]
