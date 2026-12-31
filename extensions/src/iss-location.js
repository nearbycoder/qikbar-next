const API = 'https://api.wheretheiss.at/v1/'

async function get(path, signal) {
  const res = await fetch(API + path, { signal })
  if (!res.ok) throw new Error('“Where the ISS at?” is not answering. Try again in a minute.')
  return res.json()
}

const degrees = (n, [plus, minus]) => `${Math.abs(n).toFixed(1)}° ${n < 0 ? minus : plus}`

export default {
  id: 'iss-location',
  title: 'Space Station Tracker',
  about: 'Where the International Space Station is right now, updated as it flies.',
  icon: '🛰️',
  tags: ['Live'],
  items: [
    {
      title: 'Track the Space Station',
      keywords: ['iss', 'nasa', 'orbit', 'satellite', 'where'],
      run: () => ({
        title: 'International Space Station',
        placeholder: 'Updated every 5 seconds',
        empty: 'Looking for the station',
        filter: true,
        async *list(_, { signal }) {
          while (!signal.aborted) {
            const s = await get('satellites/25544', signal)
            const { country_code: code } = await get(`coordinates/${s.latitude},${s.longitude}`, signal)
            const at = `${degrees(s.latitude, 'NS')}, ${degrees(s.longitude, 'EW')}`
            const lat = s.latitude.toFixed(3)
            const lon = s.longitude.toFixed(3)
            const row = (id, title, hint, icon) => ({ id, title, hint, icon, copy: hint })
            yield [
              { id: 'at', title: 'Position', hint: at, icon: 'place', href: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=4/${lat}/${lon}`, actions: [{ title: 'Copy Position', icon: 'copy', run: () => ({ copy: `${lat}, ${lon}` }) }] },
              row('over', 'Over', code === '??' ? 'The sea' : new Intl.DisplayNames(undefined, { type: 'region' }).of(code), 'globe'),
              row('height', 'Height', `${Math.round(s.altitude)} km (${Math.round(s.altitude / 1.609344)} mi)`, 'arrow-up'),
              row('speed', 'Speed', `${Math.round(s.velocity).toLocaleString()} km/h (${Math.round(s.velocity / 1.609344).toLocaleString()} mph)`, 'rocket'),
              row('light', 'Light', s.visibility === 'eclipsed' ? 'In the shadow of the Earth' : 'In sunlight', s.visibility === 'eclipsed' ? 'moon' : 'sun'),
            ]
            await new Promise((done) => setTimeout(done, 5000))
          }
        },
      }),
    },
  ],
}

export const demo = 'space station'
export const live = 'https://api.wheretheiss.at/v1/satellites/25544'

let flight = 0
const mock = {
  [API + 'satellites/25544']: () => (flight++ % 2 ? { latitude: 35.68, longitude: 139.69, altitude: 420.7, velocity: 27595.03, visibility: 'daylight' } : { latitude: -12.345678, longitude: -30.98, altitude: 420.7, velocity: 27595.03, visibility: 'eclipsed' }),
  [API + 'coordinates/-12.345678,-30.98']: { country_code: '??' },
  [API + 'coordinates/35.68,139.69']: { country_code: 'JP' },
}
export const tests = [
  {
    // 420.7 ÷ 1.609344 = 261.4 and 27595.03 ÷ 1.609344 = 17146.7.
    before: () => void (flight = 0), mock, item: 0, rows: 5, shows: ['12.3° S, 31.0° W', 'The sea', '421 km (261 mi)', '27,595 km/h (17,147 mph)', 'In the shadow'],
    then: [{ wait: 5100, shows: ['35.7° N, 139.7° E', 'Japan', 'In sunlight'] }, { pick: 'Position', opens: 'https://www.openstreetmap.org/?mlat=35.680&mlon=139.690#map=4/35.680/139.690' }],
  },
  { before: () => void (flight = 0), mock, item: 0, action: 'Copy Position', copies: '-12.346, -30.980' },
  { mock: { 'https:': 429 }, item: 0, fails: 'is not answering' },
]
