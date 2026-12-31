/** Large cities that have no time zone of their own name. */
const CITIES = {
  'America/Los_Angeles': 'San Francisco, Seattle, San Diego, Las Vegas',
  'America/New_York': 'Boston, Miami, Washington, Atlanta, Philadelphia',
  'America/Chicago': 'Houston, Dallas, Austin',
  'America/Toronto': 'Montreal, Ottawa',
  'America/Sao_Paulo': 'Rio de Janeiro',
  'Europe/London': 'Edinburgh, Manchester',
  'Europe/Berlin': 'Munich, Hamburg, Frankfurt, Cologne',
  'Europe/Madrid': 'Barcelona',
  'Europe/Rome': 'Milan, Naples',
  'Europe/Zurich': 'Geneva',
  'Africa/Johannesburg': 'Cape Town',
  'Asia/Dubai': 'Abu Dhabi',
  'Asia/Jerusalem': 'Tel Aviv',
  'Asia/Kolkata': 'Mumbai, Delhi, Bangalore, Chennai',
  'Asia/Shanghai': 'Beijing, Shenzhen, Guangzhou',
  'Asia/Tokyo': 'Osaka, Kyoto',
}

/** Browsers still list some zones under an old name. */
const NAMES = { Calcutta: 'Kolkata', Kiev: 'Kyiv', Saigon: 'Ho Chi Minh', Rangoon: 'Yangon', Katmandu: 'Kathmandu', Godthab: 'Nuuk', Faeroe: 'Faroe', Asmera: 'Asmara', Truk: 'Chuuk', Ponape: 'Pohnpei' }
const city = (zone) => {
  const name = zone.replace(/.*\//, '').replaceAll('_', ' ')
  return NAMES[name] ?? name
}

let zones
/** City name and time zone, sorted by city. */
const cities = () =>
  (zones ??= [
    ...Intl.supportedValuesOf('timeZone').filter((zone) => /^(A[a-z]+|Europe|Pacific|Indian)\//.test(zone)).map((zone) => [city(zone), zone]),
    ...Object.entries(CITIES).flatMap(([zone, names]) => names.split(', ').map((name) => [name, zone])),
  ].sort((a, b) => a[0].localeCompare(b[0])))

/** Minutes ahead of UTC. */
const offset = (date, timeZone) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(date).map((x) => [x.type, x.value]))
  return Math.ceil((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - date) / 6e4)
}

function row([city, timeZone]) {
  const now = new Date()
  const time = now.toLocaleTimeString(undefined, { timeZone, timeStyle: 'short' })
  const day = now.toLocaleDateString(undefined, { timeZone, weekday: 'long' })
  const ahead = (offset(now, timeZone) + now.getTimezoneOffset()) / 60
  return {
    id: city + timeZone,
    title: city,
    subtitle: `${day}, ${ahead ? `${Math.abs(ahead)} h ${ahead > 0 ? 'ahead' : 'behind'}` : 'same time as here'}`,
    icon: 'clock',
    keywords: [timeZone],
    hint: time,
    copy: `${time} in ${city}`,
  }
}

export default {
  id: 'world-clock',
  title: 'World Clock',
  about: 'See what time it is in any city.',
  icon: 'globe',
  tags: ['Time'],
  items: [
    {
      title: 'World Clock',
      keywords: ['time zone', 'timezone', 'city', 'hours'],
      run: () => ({
        title: 'World Clock',
        placeholder: 'Find a city',
        empty: 'No such city. Try the largest one nearby.',
        filter: true,
        async *list(_, { signal }) {
          while (!signal.aborted) {
            yield cities().map(row)
            // Wake up when the minute changes.
            await new Promise((done) => setTimeout(done, 60000 - (Date.now() % 60000)))
          }
        },
      }),
    },
  ],
  sources: [
    {
      title: 'World Clock',
      match: /^(what )?time (is it )?in \S.*$/i,
      top: true,
      limit: 4,
      search(query) {
        const q = query.replace(/^.*? in |\?$/gi, '').toLowerCase()
        return cities().filter(([city]) => city.toLowerCase().startsWith(q)).map(row)
      },
    },
  ],
}

export const demo = 'time in tokyo'
/** Chrome lists these zones under their old names. */
const zonesOf = Intl.supportedValuesOf
const before = () => void (Intl.supportedValuesOf = () => ['Asia/Calcutta', 'Asia/Saigon', 'Europe/Kiev', 'Europe/London'])
const check = () => void (Intl.supportedValuesOf = zonesOf)
export const tests = [
  { query: 'time in tokyo', first: 'Tokyo', shows: ['9:00 PM', 'Thursday, 9 h ahead'], then: { pick: 0, copies: '9:00 PM in Tokyo' } },
  { query: 'what time is it in san fran', shows: ['San Francisco', '4:00 AM', '8 h behind'] },
  { query: 'time in mumbai', shows: '5.5 h ahead' },
  { tz: 'Europe/Paris', query: 'time in barcelona', shows: 'same time as here' },
  { before, query: 'what time is it in kyiv?', first: 'Kyiv', shows: '2:00 PM', check },
  { before, item: 0, shows: ['Kolkata', 'Ho Chi Minh'], hides: ['Calcutta', 'Saigon'], check },
  { query: 'time in atlantis', rows: 0 },
  { query: 'time sheet', rows: 0 },
  { item: 0, min: 300, then: [{ type: 'mumbai', rows: 1, shows: '5:30 PM' }, { wait: 60000, shows: '5:31 PM' }] },
]
