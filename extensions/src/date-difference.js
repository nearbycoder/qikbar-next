const DAY = 864e5
const today = () => {
  const d = new Date()
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
}
const long = (t) => new Date(t).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' })
/** Browsers turn February 30 into March 2, so look whether the date stayed the same. */
const read = (text) => {
  const t = Date.parse(text)
  return isNaN(t) || !new Date(t).toISOString().startsWith(text) ? NaN : t
}
const count = (n, unit) => `${n.toLocaleString()} ${unit}${n === 1 ? '' : 's'}`

/** The same day of a later month, or its last day. */
function addMonths(t, months) {
  const d = new Date(t)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  const last = new Date(d)
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  return d.setUTCDate(Math.min(day, last.getUTCDate()))
}

function rows(a, b) {
  const [from, to] = [a, b].sort((x, y) => x - y)
  const days = Math.round((to - from) / DAY)
  const [start, end] = [new Date(from), new Date(to)]
  let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth()
  if (addMonths(from, months) > to) months--
  const parts = [[Math.floor(months / 12), 'year'], [months % 12, 'month'], [Math.round((to - addMonths(from, months)) / DAY), 'day']]
  let weekdays = Math.floor(days / 7) * 5
  for (let i = 0; i < days % 7; i++) if (new Date(from + i * DAY).getUTCDay() % 6) weekdays++
  const row = (title, subtitle) => ({ title, subtitle, icon: 'calendar', copy: title })
  return [
    row(count(days, 'day'), `${long(from)} to ${long(to)}`),
    row(count(days + 1, 'day'), 'Counting both the first and the last day'),
    ...(months > 0 ? [row(parts.filter(([n]) => n).map(([n, unit]) => count(n, unit)).join(', '), 'On the calendar')] : []),
    ...(days > 6 ? [row(count(Math.floor(days / 7), 'week') + (days % 7 ? ` and ${count(days % 7, 'day')}` : ''))] : []),
    row(count(weekdays, 'weekday'), 'Monday to Friday, without the last day'),
  ]
}

export default {
  id: 'date-difference',
  title: 'Date Difference',
  about: 'Days, weeks, months and weekdays between two dates.',
  icon: 'calendar',
  tags: ['Time'],
  items: [
    {
      title: 'Days Between Dates',
      keywords: ['difference', 'duration', 'how long', 'count', 'weeks', 'months'],
      args: [
        { name: 'from', placeholder: 'From', type: 'date' },
        { name: 'to', placeholder: 'To (today)', type: 'date', optional: true },
      ],
      run: ({ args }) => ({ title: 'Between Dates', list: rows(Date.parse(args.from), args.to ? Date.parse(args.to) : today()) }),
    },
  ],
  sources: [
    {
      title: 'Between dates',
      match: /^\d{4}-\d\d-\d\d ?(to|until|till|-|–) ?\d{4}-\d\d-\d\d$/i,
      top: true,
      search(query) {
        const [a, b] = query.match(/\d{4}-\d\d-\d\d/g).map(read)
        return isNaN(a - b) ? [] : rows(a, b)
      },
    },
  ],
}

export const demo = '2026-01-15 to 2026-12-25'
export const tests = [
  { query: '2026-01-15 to 2026-12-25', rows: 5, first: '344 days', shows: ['345 days', '11 months, 10 days', '49 weeks and 1 day', '246 weekdays', 'Jan 15, 2026 to Dec 25, 2026'], then: { pick: 0, copies: '344 days' } },
  { query: '2024-01-31 - 2024-02-29', shows: ['29 days', '1 month\n', '4 weeks and 1 day'] },
  { query: '2026-13-01 to 2026-12-25', rows: 0 },
  { query: '2026-02-30 to 2026-12-25', rows: 0 },
  { query: '2026-01-15', rows: 0 },
  { item: 0, args: { from: '2026-01-16' }, rows: 3, first: '1 day', shows: ['2 days', '1 weekday'] },
  { item: 0, args: { from: '2020-02-29', to: '2021-02-28' }, shows: ['365 days', '1 year\n', '52 weeks and 1 day', '260 weekdays'] },
  { item: 0, args: { from: '2026-01-15' }, first: '0 days', shows: '1 day' },
]
