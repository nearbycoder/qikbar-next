const QUERY = /^(\d{1,2})(?::(\d\d))? ?(am|pm)? (\D+)$/i
/** Short names, countries and cities that have no zone of their own name. */
const ALIASES = {
  UTC: 'utc,gmt,z',
  'America/New_York': 'et,est,edt,eastern,nyc,boston,washington,miami,atlanta',
  'America/Chicago': 'ct,cst,cdt,central,dallas,houston,austin',
  'America/Toronto': 'montreal,ottawa',
  'America/Denver': 'mt,mst,mdt,mountain',
  'America/Los_Angeles': 'pt,pst,pdt,pacific,san francisco,seattle,california,sf,la',
  'Europe/London': 'bst,uk,england',
  'Europe/Paris': 'cet,cest,france',
  'Europe/Berlin': 'germany,munich,frankfurt,hamburg',
  'Europe/Madrid': 'barcelona,spain',
  'Europe/Rome': 'milan,italy',
  'Europe/Zurich': 'geneva,switzerland',
  'Europe/Athens': 'eet,eest,greece',
  'Asia/Kolkata': 'ist,india,kolkata,mumbai,delhi,bangalore',
  'Asia/Shanghai': 'china,beijing,shenzhen',
  'Asia/Tokyo': 'jst,japan,osaka',
  'Asia/Seoul': 'kst,korea',
  'Asia/Singapore': 'sgt',
  'Australia/Sydney': 'aest,aedt',
}
const here = () => [Intl.DateTimeFormat().resolvedOptions().timeZone, 'your time']
/** Browsers still list some zones under an old name. */
const NAMES = { Calcutta: 'Kolkata', Kiev: 'Kyiv', Saigon: 'Ho Chi Minh', Rangoon: 'Yangon', Katmandu: 'Kathmandu', Godthab: 'Nuuk', Faeroe: 'Faroe', Asmera: 'Asmara', Truk: 'Chuuk', Ponape: 'Pohnpei' }
const city = (zone) => {
  const name = zone.replace(/.*\//, '').replaceAll('_', ' ')
  return NAMES[name] ?? name
}

/** The zone and the name to show for it. */
function find(text) {
  const t = text.trim().toLowerCase()
  const alias = Object.keys(ALIASES).find((z) => ALIASES[z].split(',').includes(t))
  if (alias) return [alias, t.length > 3 ? t.replace(/\b./g, (c) => c.toUpperCase()) : alias === 'UTC' ? alias : city(alias)]
  const zone = t.length > 2 && Intl.supportedValuesOf('timeZone').find((z) => city(z).toLowerCase().startsWith(t))
  return zone && [zone, city(zone)]
}

/** Milliseconds a zone is ahead of UTC at a moment. */
function ahead(t, timeZone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(t).map((x) => [x.type, x.value]))
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(t / 6e4) * 6e4
}

function row(h, m, [from, fromName], [to, toName]) {
  // Today's date in the first zone, at the given time.
  const now = Date.now()
  const local = Math.floor((now + ahead(now, from)) / 864e5) * 864e5 + (h * 60 + m) * 6e4
  let t = local - ahead(local, from)
  // Again, in case the clocks change in between.
  t = local - ahead(t, from)
  const show = (timeZone, options) => new Date(t).toLocaleString(undefined, { timeZone, ...options })
  const time = show(to, { timeStyle: 'short' })
  const text = `${show(from, { timeStyle: 'short' })} ${fromName}`
  return {
    id: from + to,
    title: `${time} ${toName}`,
    subtitle: `${text} (${show(from, { timeZoneName: 'short' }).split(' ').pop()})`,
    hint: `${show(to, { weekday: 'long' })}, ${show(to, { timeZoneName: 'short' }).split(' ').pop()}`,
    icon: 'clock',
    copy: `${text} is ${time} ${toName}`,
  }
}

function rows(query) {
  const [, hour, minute = 0, half, rest] = query.trim().match(QUERY) ?? []
  if (!hour || (half ? hour < 1 || hour > 12 : hour > 23) || minute > 59) return []
  const h = half ? (hour % 12) + (/p/i.test(half) ? 12 : 0) : +hour
  const [, a, b] = rest.match(/^(?:(.*?) ?\b)?(?:in|to) (.+)$/i) ?? [, rest]
  const from = a && find(a)
  const to = b && find(b)
  if ((a && !from) || (b && !to)) return []
  if (from) return [row(h, +minute, from, to ?? here())]
  // "3pm in tokyo" can mean either.
  return [row(h, +minute, to, here()), row(h, +minute, here(), to)]
}

export default {
  id: 'time-zone-converter',
  title: 'Time Zone Converter',
  about: 'Convert a time between cities or zones: 3pm new york to london.',
  icon: 'globe',
  tags: ['Time'],
  items: [
    {
      title: 'Convert Time Zones',
      keywords: ['timezone', 'utc', 'est', 'pst', 'cet', 'meeting', 'clock'],
      run: () => ({
        title: 'Time Zones',
        placeholder: '3pm new york to london',
        empty: 'Type a time and one or two places, such as 3pm new york to london or 15:00 utc',
        wait: 0,
        list: rows,
      }),
    },
  ],
  sources: [{ title: 'Time zones', match: /^\d{1,2}(:\d\d( ?[ap]m)?| ?[ap]m) [a-z][a-z ]+$/i, top: true, search: rows }],
}

export const demo = '3pm new york to london'
/** Chrome lists these zones under their old names. */
const zonesOf = Intl.supportedValuesOf
const before = () => void (Intl.supportedValuesOf = () => ['Asia/Calcutta', 'Asia/Saigon', 'Europe/Kiev', 'Europe/London'])
const check = () => void (Intl.supportedValuesOf = zonesOf)
export const tests = [
  { query: '3pm new york to london', rows: 1, first: '8:00 PM London', shows: ['3:00 PM New York (EST)', 'Thursday'], then: { pick: 0, copies: '3:00 PM New York is 8:00 PM London' } },
  { now: '2026-07-01T12:00:00Z', query: '15:30 pst to tokyo', first: '7:30 AM Tokyo', shows: ['(PDT)', 'Thursday'] },
  { tz: 'Europe/Paris', query: '9:15 am utc', first: '10:15 AM your time' },
  { tz: 'Europe/Paris', query: '3pm in tokyo', rows: 2, first: '7:00 AM your time', shows: ['11:00 PM Tokyo'] },
  { query: '12am mumbai to utc', first: '6:30 PM UTC', shows: ['Wednesday', '12:00 AM Mumbai'] },
  { before, query: '9am kyiv to london', first: '7:00 AM London', shows: '9:00 AM Kyiv', check },
  { before, query: '9am london to ho chi minh', first: '4:00 PM Ho Chi Minh', check },
  { query: '3pm meeting in room', rows: 0 },
  { query: '25:00 utc', rows: 0 },
  { query: '5 km to mi', rows: 0 },
  { item: 0, rows: 0, shows: 'Type a time', then: { type: '18:00 berlin to sf', first: '9:00 AM Los Angeles', shows: '6:00 PM Berlin' } },
]
