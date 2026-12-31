const ALIASES = {
  UTC: 'utc,gmt',
  'America/New_York': 'boston,washington,miami,atlanta,nyc',
  'America/Chicago': 'dallas,houston,austin',
  'America/Los_Angeles': 'san francisco,seattle,san diego,las vegas,sf,la',
  'America/Toronto': 'montreal,ottawa',
  'America/Sao_Paulo': 'rio de janeiro,rio',
  'Europe/Berlin': 'munich,frankfurt,hamburg,cologne',
  'Europe/Madrid': 'barcelona',
  'Europe/Rome': 'milan',
  'Europe/Zurich': 'geneva',
  'Asia/Jerusalem': 'tel aviv',
  'Africa/Johannesburg': 'cape town',
  'Asia/Kolkata': 'kolkata,mumbai,delhi,bangalore,india',
  'Asia/Shanghai': 'beijing,shenzhen',
}
/** Browsers still list some zones under an old name. */
const NAMES = { Calcutta: 'Kolkata', Kiev: 'Kyiv', Saigon: 'Ho Chi Minh', Rangoon: 'Yangon', Katmandu: 'Kathmandu', Godthab: 'Nuuk', Faeroe: 'Faroe', Asmera: 'Asmara', Truk: 'Chuuk', Ponape: 'Pohnpei' }
const city = (zone) => {
  const name = zone.replace(/.*\//, '').replaceAll('_', ' ')
  return NAMES[name] ?? name
}

function find(text) {
  const t = text.toLowerCase()
  const alias = Object.keys(ALIASES).find((z) => ALIASES[z].split(',').includes(t))
  const zone = alias ?? Intl.supportedValuesOf('timeZone').find((z) => city(z).toLowerCase().startsWith(t))
  if (!zone) throw new Error(`“${text}” is not a known city. Try the largest one nearby.`)
  return [alias && t.length > 3 ? t.replace(/\b./g, (c) => c.toUpperCase()) : city(zone), zone]
}

const clock = (t, timeZone) => t.toLocaleTimeString(undefined, { timeZone, timeStyle: 'short' })
/** The weekday, when it is another one than here. */
const day = (t, timeZone) => {
  const [there, here] = [timeZone, undefined].map((zone) => t.toLocaleDateString(undefined, { timeZone: zone, weekday: 'short' }))
  return there === here ? '' : ` (${there})`
}
/** Hours before 9:00 or after 17:00 for a meeting of one hour. */
function outside(t, timeZone) {
  const [h, m] = t.toLocaleTimeString('en-GB', { timeZone }).split(':')
  const hour = +h + m / 60
  return Math.max(0, 9 - hour, hour - 16)
}

function rows(query) {
  const names = query.split(/[,;]/).map((t) => t.trim()).filter((t) => t.length > 1)
  if (!names.length) return []
  const places = [['You', undefined], ...names.map(find)]
  const start = new Date()
  start.setHours(24, 0, 0, 0)
  return Array.from({ length: 24 }, (_, h) => {
    const t = new Date(+start + h * 36e5)
    const off = places.map(([, zone]) => outside(t, zone))
    const title = places.slice(1).map(([name, zone]) => `${clock(t, zone)} ${name}${day(t, zone)}`).join(', ')
    const count = off.filter((n) => n).length
    return {
      id: String(h),
      title: `${clock(t)} here, ${title}`,
      hint: count ? `${count} outside 9–5` : 'Fits everyone',
      icon: count ? 'clock' : 'check',
      copy: `${clock(t)} (${Intl.DateTimeFormat().resolvedOptions().timeZone}), ${title}`,
      // A long way off for one is worse than a little for all.
      cost: off.reduce((sum, n) => sum + n * n, 0),
    }
  })
    .sort((a, b) => a.cost - b.cost)
    .slice(0, 8)
    .map(({ cost, ...row }) => row)
}

export default {
  id: 'time-zone-meeting',
  title: 'Meeting Time Finder',
  about: 'Find hours that are working time for you and for people in other cities.',
  icon: 'users',
  tags: ['Time'],
  items: [
    {
      title: 'Find a Meeting Time',
      keywords: ['timezone', 'time zone', 'overlap', 'working hours', 'call', 'schedule', 'world'],
      run: () => ({
        title: 'Meeting Time',
        placeholder: 'New York, Berlin',
        empty: 'Type the cities of the others, separated by commas. Hours are for tomorrow, best first.',
        wait: 300,
        list: rows,
      }),
    },
  ],
}

export const demo = 'meeting time'
/** Chrome lists these zones under their old names. */
const zonesOf = Intl.supportedValuesOf
const before = () => void (Intl.supportedValuesOf = () => ['Asia/Calcutta', 'Asia/Saigon', 'Europe/Kiev', 'Europe/London'])
const check = () => void (Intl.supportedValuesOf = zonesOf)
export const tests = [
  { tz: 'Europe/London', item: 0, rows: 0, shows: 'separated by commas', then: [{ type: 'new york, berlin', rows: 8, first: '2:00 PM here, 9:00 AM New York, 3:00 PM Berlin', shows: ['Fits everyone', '3:00 PM here, 10:00 AM New York, 4:00 PM Berlin', '1 outside 9–5'] }, { pick: 0, copies: '2:00 PM (Europe/London), 9:00 AM New York, 3:00 PM Berlin' }] },
  { tz: 'America/Los_Angeles', item: 0, type: 'mumbai', first: '6:00 PM here, 7:30 AM Mumbai (Sat)', shows: 'outside' },
  // From nine to five in Los Angeles it is the next day in Tokyo, once both are at work.
  { tz: 'America/Los_Angeles', item: 0, type: 'tokyo', first: '4:00 PM here, 9:00 AM Tokyo (Sat)', shows: 'Fits everyone' },
  { before, tz: 'Europe/London', item: 0, type: 'kyiv, ho chi minh', shows: ['Kyiv', 'Ho Chi Minh'], check },
  { item: 0, type: 'london, atlantis', fails: '“atlantis” is not a known city' },
]
