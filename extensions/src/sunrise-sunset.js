const DAY = 864e5
const RAD = Math.PI / 180
const { sin, cos, asin, acos, atan2 } = Math

/** The sun as seen at `time`: how late it is, in degrees after clock noon, and how long it stays above `height` before and after noon, in ms. */
function sun(time, { latitude }, height) {
  const n = (time - 946728000000) / DAY
  const L = 280.46 + 0.9856474 * n
  const g = (357.528 + 0.9856003 * n) * RAD
  const l = (L + 1.915 * sin(g) + 0.02 * sin(2 * g)) * RAD
  const e = 23.439 * RAD
  const right = atan2(cos(e) * sin(l), cos(l)) / RAD
  const down = asin(sin(e) * sin(l))
  const late = ((((L - right + 180) % 360) + 360) % 360) - 180
  const h = (sin(height * RAD) - sin(latitude * RAD) * sin(down)) / (cos(latitude * RAD) * cos(down))
  return { late, half: (acos(Math.max(-1, Math.min(1, h))) / Math.PI) * (DAY / 2) }
}

function view(place, date) {
  const { timezone: timeZone } = place
  // The calendar day at the place, as midnight UTC.
  const day = date || new Date().toLocaleDateString('sv', { timeZone })
  const start = +new Date(day + 'T00:00Z')
  const clock = start + DAY / 2 - (place.longitude / 360) * DAY
  const noon = clock - (sun(clock, place, 0).late / 360) * DAY
  const at = (height, side) => {
    let t = noon
    let half
    // The sun moves a little until the event, so look again at that time.
    for (let i = 0; i < 3; i++) t = noon + side * (half = sun(t, place, height).half)
    return !half ? 'Not today' : half < DAY / 2 ? t : 'All day'
  }
  // Half a minute more, because the time format rounds down.
  const show = (t) => (typeof t === 'string' ? t : new Date(t + 3e4).toLocaleTimeString(undefined, { timeZone, timeStyle: 'short' }))
  const up = at(-0.833, -1)
  const down = at(-0.833, 1)
  // Near the polar day, only one of the two may exist.
  const odd = [up, down].find((t) => typeof t === 'string')
  const minutes = Math.round((down - up) / 6e4)
  const row = (hint, title, icon = 'sun') => ({ id: hint, title, hint, icon, copy: title })
  return {
    title: `${place.name}, ${new Date(start).toLocaleDateString(undefined, { timeZone: 'UTC', dateStyle: 'medium' })}${timeZone ? '' : ', your time'}`,
    list: [
      ...(odd
        ? [row('Sun', odd === 'All day' ? 'Up all day' : 'Down all day')]
        : [row('Sunrise', show(up)), row('Sunset', show(down), 'moon'), row('Daylight', `${Math.floor(minutes / 60)} h ${minutes % 60} min`, 'clock')]),
      row('Solar noon', show(noon)),
      row('First light', show(at(-6, -1)), 'eye'),
      row('Last light', show(at(-6, 1)), 'eye'),
    ],
  }
}

async function find(name, signal) {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=3&name=${encodeURIComponent(name)}`, { signal })
  if (!res.ok) throw new Error('Open-Meteo is not answering. Try again in a minute.')
  return (await res.json()).results ?? []
}

const here = () =>
  new Promise((yes, no) => {
    const fail = () => no(new Error('This browser did not share where you are. Type a city instead.'))
    // Pages without https have no geolocation at all.
    if (!navigator.geolocation) return fail()
    navigator.geolocation.getCurrentPosition(({ coords }) => yes({ name: 'Your location', latitude: coords.latitude, longitude: coords.longitude }), fail)
  })

export default {
  id: 'sunrise-sunset',
  title: 'Sunrise and Sunset',
  about: 'Sunrise, sunset and day length for a city, coordinates or where you are.',
  icon: 'sun',
  tags: ['Science'],
  items: [
    {
      title: 'Sunrise and Sunset',
      keywords: ['sun', 'daylight', 'dawn', 'dusk', 'twilight', 'golden hour', 'day length', 'solar noon'],
      args: [
        { name: 'place', placeholder: 'City (here)', optional: true },
        { name: 'date', placeholder: 'Date (today)', type: 'date', optional: true },
      ],
      async run({ args, signal }) {
        const [, latitude, longitude] = args.place?.match(/^\s*(-?\d+\.?\d*)[\s,]+(-?\d+\.?\d*)\s*$/) ?? []
        if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) throw new Error('Latitude goes from -90 to 90 and longitude from -180 to 180')
        const place = longitude ? { name: args.place, latitude: +latitude, longitude: +longitude } : args.place ? (await find(args.place, signal))[0] : await here()
        if (!place) throw new Error(`No place called “${args.place}”`)
        return view(place, args.date)
      },
    },
  ],
  sources: [
    {
      title: 'Sunrise and Sunset',
      match: /^(sunrise|sunset|daylight) (in|at|for) \S.+$/i,
      wait: 200,
      top: true,
      search: async (query, { signal }) =>
        (await find(query.replace(/^\S+ \S+ /, ''), signal)).map((p) => {
          const v = view(p)
          const [a, b] = v.list
          return { id: `${p.latitude},${p.longitude}`, title: b.hint === 'Sunset' ? `${a.title} to ${b.title}` : a.title, subtitle: [p.name, p.admin1, p.country].filter(Boolean).join(', '), icon: 'sun', run: () => v }
        }),
    },
  ],
}

export const demo = 'sunset in Berlin'
export const live = 'https://geocoding-api.open-meteo.com/v1/search?count=1&name=Berlin'

const berlin = { name: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.41, timezone: 'Europe/Berlin' }
const mock = {
  'https://geocoding-api.open-meteo.com/v1/search?count=3&name=Berlin': { results: [berlin] },
  'https://geocoding-api.open-meteo.com/v1/search?count=3&name=Tokyo': { results: [{ name: 'Tokyo', country: 'Japan', latitude: 35.69, longitude: 139.69, timezone: 'Asia/Tokyo' }] },
  'https://geocoding-api.open-meteo.com/v1/search?count=3&name=Sydney': { results: [{ name: 'Sydney', country: 'Australia', latitude: -33.87, longitude: 151.21, timezone: 'Australia/Sydney' }] },
  'https://geocoding-api.open-meteo.com/': {},
}
// Times are those of the US Naval Observatory for the same day and place. Its Tokyo sunrise is 6:50 and noon 11:50; ours are a few seconds over the half minute.
export const tests = [
  { mock, query: 'sunset in Berlin', rows: 1, first: '8:10 AM to 4:22 PM', shows: 'Berlin, Germany', then: { pick: 0, shows: ['Berlin, Jan 15, 2026', '8 h 12 min', '12:16 PM', '7:30 AM', '5:02 PM'] } },
  { mock, item: 0, args: { place: 'Tokyo' }, first: /^6:5[01] AM$/, shows: ['4:51 PM', /11:5[01] AM/, '6:23 AM', '5:19 PM'], then: { pick: 1, copies: '4:51 PM' } },
  { mock, item: 0, args: { place: 'Sydney', date: '2026-06-21' }, first: '7:00 AM', shows: ['4:54 PM', '11:57 AM', '6:32 AM', '5:22 PM', 'Jun 21, 2026'] },
  { item: 0, args: { place: '69.65, 18.96', date: '2026-06-21' }, tz: 'Europe/Oslo', first: 'Up all day', shows: ['All day', ', your time'] },
  { item: 0, args: { place: '69.65, 18.96', date: '2026-05-18' }, tz: 'Europe/Oslo', first: 'Up all day' },
  { item: 0, args: { place: '69.65, 18.96', date: '2026-12-21' }, tz: 'Europe/Oslo', first: 'Down all day' },
  { before: ({ window }) => Object.defineProperty(window.navigator, 'geolocation', { value: { getCurrentPosition: (ok) => ok({ coords: berlin }) }, configurable: true }), tz: 'Europe/Berlin', item: 0, first: '8:10 AM', shows: 'Your location' },
  { before: ({ window }) => Object.defineProperty(window.navigator, 'geolocation', { value: { getCurrentPosition: (_, no) => no({}) }, configurable: true }), item: 0, fails: 'Type a city instead' },
  { before: ({ window }) => Object.defineProperty(window.navigator, 'geolocation', { value: undefined, configurable: true }), item: 0, fails: 'Type a city instead' },
  { mock, item: 0, args: { place: 'Atlantis' }, fails: 'No place called “Atlantis”' },
  { item: 0, args: { place: '95, 10' }, fails: 'Latitude goes from' },
  { mock: { 'https:': 503 }, item: 0, args: { place: 'Berlin' }, fails: 'not answering' },
  { query: 'sunset boulevard', rows: 0 },
]
