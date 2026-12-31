const pad = (n, length = 2, fill = '0') => String(n).padStart(length, fill)
const day = (d) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5)
const word = (d, option) => d.toLocaleString('en', option)
const hour = (d) => d.getHours() % 12 || 12

/** The ISO week belongs to the year of its Thursday. */
function iso(d) {
  const thursday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 4 - (d.getDay() || 7))
  return [thursday.getFullYear(), Math.floor(day(thursday) / 7) + 1]
}

function zone(d) {
  const m = -d.getTimezoneOffset()
  return (m < 0 ? '-' : '+') + pad(Math.floor(Math.abs(m) / 60)) + pad(Math.abs(m) % 60)
}

// Code: what it means, how to work it out. A text instead of a function is a shortcut for other codes.
const CODES = {
  Y: ['Year', (d) => d.getFullYear()],
  y: ['Year, two digits', (d) => pad(d.getFullYear() % 100)],
  m: ['Month, 01 to 12', (d) => pad(d.getMonth() + 1)],
  d: ['Day, 01 to 31', (d) => pad(d.getDate())],
  e: ['Day with a space instead of 0', (d) => pad(d.getDate(), 2, ' ')],
  H: ['Hour, 00 to 23', (d) => pad(d.getHours())],
  I: ['Hour, 01 to 12', (d) => pad(hour(d))],
  M: ['Minute', (d) => pad(d.getMinutes())],
  S: ['Second', (d) => pad(d.getSeconds())],
  p: ['AM or PM', (d) => (d.getHours() < 12 ? 'AM' : 'PM')],
  f: ['Microseconds, Python and D3', (d) => pad(d.getMilliseconds() * 1000, 6)],
  L: ['Milliseconds, Ruby and D3', (d) => pad(d.getMilliseconds(), 3)],
  B: ['Month name', (d) => word(d, { month: 'long' })],
  b: ['Month name, short', (d) => word(d, { month: 'short' })],
  A: ['Weekday', (d) => word(d, { weekday: 'long' })],
  a: ['Weekday, short', (d) => word(d, { weekday: 'short' })],
  j: ['Day of the year', (d) => pad(day(d) + 1, 3)],
  u: ['Weekday, Monday is 1', (d) => d.getDay() || 7],
  w: ['Weekday, Sunday is 0', (d) => d.getDay()],
  V: ['ISO week', (d) => pad(iso(d)[1])],
  G: ['Year of the ISO week', (d) => iso(d)[0]],
  U: ['Week, starting on Sunday', (d) => pad(Math.floor((day(d) + 7 - d.getDay()) / 7))],
  W: ['Week, starting on Monday', (d) => pad(Math.floor((day(d) + 7 - ((d.getDay() + 6) % 7)) / 7))],
  z: ['Offset from UTC', zone],
  Z: ['Time zone name', (d) => word(d, { timeZoneName: 'short' }).split(' ').pop()],
  s: ['Unix time, not in Python’s documentation', (d) => Math.floor(d / 1000)],
  F: ['Date, same as %Y-%m-%d', '%Y-%m-%d'],
  T: ['Time, same as %H:%M:%S', '%H:%M:%S'],
  R: ['Time without seconds', '%H:%M'],
  D: ['Date in the US order', '%m/%d/%y'],
  '%': ['A percent sign', () => '%'],
}

const format = (text, date) =>
  text.replace(/%(-?)([a-z%])/gi, (all, plain, code) => {
    const make = CODES[code]?.[1]
    if (!make) throw new Error(`${all} is not in this list`)
    const out = make.call ? `${make(date)}` : format(make, date)
    return plain ? out.replace(/^[0 ]+(?=.)/, '') : out
  })

export default {
  id: 'strftime-codes',
  title: 'strftime Codes',
  about: 'Look up date format codes like %Y-%m-%d, and try a format with the current time.',
  icon: 'calendar',
  tags: ['Developer'],
  items: [
    {
      title: 'strftime Codes',
      keywords: ['date format', 'python', 'ruby', 'php', 'percent', 'datetime', 'strptime'],
      run: () => ({
        title: 'strftime Codes',
        placeholder: 'Search, or type a format such as %d %B %Y',
        empty: 'No such code. Try month, week or hour.',
        wait: 0,
        list(query) {
          const now = new Date()
          if (query.includes('%')) return [{ id: 'try', title: format(query, now) || query, subtitle: '%-d leaves out the zero on Linux and macOS', hint: 'Now', copy: query, icon: 'calendar' }]
          return Object.entries(CODES)
            .map(([code, [subtitle]]) => ({ title: '%' + code, subtitle, hint: format('%' + code, now), copy: '%' + code }))
            .filter((r) => r.subtitle.toLowerCase().includes(query.trim().toLowerCase()))
        },
      }),
    },
  ],
}

export const demo = 'strftime'
export const tests = [
  { item: 0, rows: 31, first: '%Y', shows: '2026' },
  { item: 0, type: '%A, %-d %B %Y at %I:%M %p', first: 'Thursday, 15 January 2026 at 12:00 PM', then: { pick: 0, copies: '%A, %-d %B %Y at %I:%M %p' } },
  { now: '2026-12-31T23:05:09.120Z', item: 0, type: '%j %U %W %G-W%V-%u %y %e %L %f %s', first: '365 52 52 2026-W53-4 26 31 120 120000 1798758309' },
  { now: '2027-01-01T01:00:00Z', tz: 'America/New_York', item: 0, type: '%F %T %z %Z', first: '2026-12-31 20:00:00 -0500 EST' },
  { now: '2027-01-03T00:00:00Z', item: 0, type: '%U %W %V %G %w %-j %%', first: '01 00 53 2026 0 3 %' },
  { item: 0, type: 'month name', rows: 2 },
  { item: 0, type: '%Q', fails: '%Q is not in this list' },
  { item: 0, type: 'zodiac', rows: 0, shows: 'No such code' },
]
