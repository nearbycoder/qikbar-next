const DAY = 864e5
const QUERY = /^(?:(\d{4})-?w(\d{1,2})|week (\d{1,2})(?: of|,)? (\d{4}))$/i

/** ISO 8601: weeks start on Monday, and week 1 has the first Thursday of the year. */
function iso(t) {
  const thursday = t + (3 - ((new Date(t).getUTCDay() + 6) % 7)) * DAY
  const year = new Date(thursday).getUTCFullYear()
  const week = Math.floor((thursday - Date.UTC(year, 0)) / DAY / 7) + 1
  return { year, week, monday: thursday - 3 * DAY, code: `${year}-W${String(week).padStart(2, '0')}` }
}

const dates = (from) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).formatRange(from, from + 6 * DAY)
const row = (title, hint, subtitle) => ({ id: hint, title, hint, subtitle, icon: 'calendar', copy: title })

export default {
  id: 'week-number',
  title: 'Week Number',
  about: 'The week number of a date, and the dates of a week.',
  icon: 'calendar',
  tags: ['Time'],
  items: [
    {
      title: 'Week Number',
      keywords: ['iso week', 'calendar week', 'day of the year'],
      args: [{ name: 'date', placeholder: 'Date (today)', type: 'date', optional: true }],
      run({ args }) {
        const now = new Date()
        const t = args.date ? Date.parse(args.date) : Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
        const { week, monday, code } = iso(t)
        const date = new Date(t)
        const start = Date.UTC(date.getUTCFullYear(), 0)
        const day = (t - start) / DAY
        return {
          title: args.date || 'Today',
          list: [
            row(`Week ${week}`, 'ISO, from Monday', dates(monday)),
            row(`Week ${Math.floor((day + new Date(start).getUTCDay()) / 7) + 1}`, 'US, from Sunday', dates(t - date.getUTCDay() * DAY)),
            row(code, 'ISO code'),
            row(`Day ${day + 1}`, 'Of the year'),
          ],
        }
      },
    },
  ],
  sources: [
    {
      title: 'Week',
      match: QUERY,
      top: true,
      search(query) {
        const [, y, w, week = w, year = y] = query.match(QUERY)
        // January 4 is always in week 1.
        const { monday } = iso(Date.UTC(year, 0, 4))
        const from = monday + (week - 1) * 7 * DAY
        return iso(from).year === +year ? [row(dates(from), iso(from).code, 'From Monday')] : []
      },
    },
  ],
}

export const demo = 'week number'
export const tests = [
  { item: 0, rows: 4, first: 'Week 3', shows: ['Jan 12 – 18, 2026', 'Jan 11 – 17, 2026', '2026-W03', 'Day 15'], then: { pick: 2, copies: '2026-W03' } },
  { item: 0, args: { date: '2027-01-01' }, first: 'Week 53', shows: ['2026-W53', 'Week 1\n', 'Day 1'] },
  { item: 0, args: { date: '2024-12-30' }, first: 'Week 1', shows: ['2025-W01', 'Day 365', 'Week 53'] },
  { query: '2026-W23', rows: 1, first: 'Jun 1 – 7, 2026', then: { pick: 0, copies: /^Jun 1/ } },
  { query: 'week 1 of 2025', first: 'Dec 30, 2024 – Jan 5, 2025', shows: '2025-W01' },
  { query: 'week 53 2026', first: 'Dec 28, 2026 – Jan 3, 2027' },
  { query: 'week 53 2025', rows: 0 },
  { query: 'week 0 2025', rows: 0 },
  { query: 'week plan', rows: 0 },
]
