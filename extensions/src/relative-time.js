const UNITS = { second: 1, minute: 60, hour: 3600 }
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const phrase = (units) => {
  const unit = `(\\d{1,5}|an?) (${units})s?`
  return new RegExp(`^(?:in ${unit}|${unit} (ago|from now)|(next|last) (${DAYS.join('|')}))$`, 'i')
}
const QUERY = phrase('second|minute|hour|day|week|month|year')

/** The date a phrase means, or undefined. */
function parse(text) {
  const m = text.toLowerCase().match(QUERY)
  if (!m) return
  const date = new Date()
  if (m[7]) {
    const days = (DAYS.indexOf(m[7]) - date.getDay() + 7) % 7
    date.setDate(date.getDate() + (m[6] === 'next' ? days || 7 : days - 7))
    return date
  }
  const unit = m[2] ?? m[4]
  const n = (Number(m[1] ?? m[3]) || +/^a/.test(m[1] ?? m[3])) * (m[5] === 'ago' ? -1 : 1)
  if (unit === 'month' || unit === 'year') {
    const day = date.getDate()
    date.setMonth(date.getMonth() + n * (unit === 'year' ? 12 : 1))
    // January 31 plus a month is the last day of February.
    if (date.getDate() !== day) date.setDate(0)
  } else if (unit === 'day' || unit === 'week') date.setDate(date.getDate() + n * (unit === 'week' ? 7 : 1))
  else date.setTime(+date + n * UNITS[unit] * 1000)
  return date
}

const pad = (n) => String(n).padStart(2, '0')
const row = (hint, title) => ({ id: hint, title, hint, icon: 'clock', copy: title })
const dates = (d) => [
  row('Date', d.toLocaleDateString(undefined, { dateStyle: 'full' })),
  row('Date and time', d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })),
  row('YYYY-MM-DD', `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`),
  row('ISO 8601, UTC', d.toISOString()),
]

/** "3 weeks ago" in every unit in which it is at least one. A date without a time counts in whole days from today. */
function relative(date, bare) {
  const now = new Date()
  const s = (date - now) / 1000
  const [from, to] = [date, bare ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : now].sort((a, b) => a - b)
  // Counted on the calendar, so January 15 to January 15 is a year.
  const time = (d) => d.getDate() * 86400 + (d - new Date(d).setHours(0, 0, 0, 0)) / 1000
  const months = (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth() - (time(to) < time(from))
  // Days with a change of the clocks are an hour longer or shorter.
  const days = bare ? Math.round((to - from) / 864e5) : Math.floor((to - from) / 864e5)
  const sign = date === from ? -1 : 1
  const all = { year: Math.floor(months / 12) * sign, month: months * sign, week: Math.floor(days / 7) * sign, day: days * sign, hour: s / 3600, minute: s / 60, second: s }
  return Object.entries(all)
    .map(([unit, n]) => [unit, Math.trunc(n) || 0])
    .filter(([unit, n]) => n || unit === 'second')
    .map(([unit, n]) => row(`In ${unit}s`, new Intl.RelativeTimeFormat().format(n, unit)))
}

function list(query) {
  const q = query.trim()
  const date = parse(q)
  if (date) return isNaN(date) ? [] : dates(date)
  // A bare date means midnight here, not in Greenwich.
  const typed = new Date(/^\d{4}-\d\d?-\d\d?$/.test(q) ? q.replace(/-/g, '/') : q)
  return /\d{4}/.test(q) && !isNaN(typed) ? relative(typed, !q.includes(':')) : []
}

export default {
  id: 'relative-time',
  title: 'Relative Time',
  about: 'Turn a date into “3 weeks ago”, and “next friday” or “in 36 hours” into a date.',
  icon: 'history',
  tags: ['Time'],
  items: [
    {
      title: 'Relative Time',
      keywords: ['ago', 'from now', 'how long since', 'time until', 'date'],
      run: () => ({ title: 'Relative Time', placeholder: '3 weeks ago, or 2025-06-01 14:00', empty: 'Type “3 weeks ago”, “in 90 days”, “next friday” or a date such as 2025-06-01', wait: 0, list }),
    },
  ],
  // Days, weeks and months from now are for Add to a Date.
  sources: [{ title: 'Relative Time', match: phrase('second|minute|hour'), top: true, search: list }],
}

export const demo = 'next friday'
export const tests = [
  { item: 0, type: '3 weeks ago', rows: 4, first: 'Thursday, December 25, 2025', shows: ['Dec 25, 2025, 12:00 PM', '2025-12-25T12:00:00.000Z'], then: { pick: '2025-12-25', copies: '2025-12-25' } },
  { query: 'in 90 minutes', shows: '2026-01-15T13:30:00.000Z' },
  { query: 'in 36 hours', first: 'Saturday, January 17, 2026' },
  { query: '3 weeks ago', rows: 0 },
  { item: 0, type: 'a year from now', first: 'Friday, January 15, 2027' },
  { now: '2026-01-31T09:00:00Z', item: 0, type: 'in 1 month', first: 'Saturday, February 28, 2026' },
  { query: 'next Thursday', first: 'Thursday, January 22, 2026' },
  { query: 'last friday', first: 'Friday, January 9, 2026' },
  { query: 'in 5 km', rows: 0 },
  { query: '3 weeks', rows: 0 },
  { item: 0, type: '2025-12-01', first: '1 month ago', shows: ['6 weeks ago', '45 days ago', '1,092 hours ago'] },
  { item: 0, type: '2025-01-15', first: '1 year ago', shows: ['12 months ago', '365 days ago'] },
  { item: 0, type: '2026-01-17', first: 'in 2 days', shows: 'in 36 hours' },
  { item: 0, type: '2026-01-13 13:00', first: '1 day ago', shows: '47 hours ago' },
  { item: 0, type: '2027-03-14', first: 'in 1 year', shows: 'in 13 months' },
  { now: '2026-03-20T12:00:00Z', tz: 'America/New_York', item: 0, type: '2026-03-01', first: '2 weeks ago', shows: '19 days ago' },
  { item: 0, type: '2026-01-15 12:00:30', rows: 1, first: 'in 30 seconds' },
  { item: 0, type: 'soon', rows: 0, shows: 'Type “3 weeks ago”' },
]
