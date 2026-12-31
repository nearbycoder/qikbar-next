const DAY = 864e5
const NAMED = { 'New Year': '01-01', 'Valentine’s Day': '02-14', Halloween: '10-31', Christmas: '12-25', 'New Year’s Eve': '12-31' }
const clean = (text) => text.trim().toLowerCase().replace(/[’'.,]|(?<=\d)(st|nd|rd|th)\b/g, '').replace('xmas', 'christmas').replace(/^new years?( day)?$/, 'new year')

/** The start of today as if it were in UTC, so that every day has 24 hours. */
const today = () => {
  const d = new Date()
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
}

/** Without a year, the next time that day comes, or the last time with a `step` of -1. */
function parse(text, step = 1) {
  const t = clean(text)
  const named = NAMED[Object.keys(NAMED).find((n) => clean(n) === t)]
  const [, y, m, d] = (named ?? t).match(/^(?:(\d{4})-)?(\d\d?)-(\d\d?)$/) ?? []
  const [, before, name, after, year = y] = t.match(/^(?:(\d\d?) )?([a-z]{3,9})(?: (\d\d?))?(?: (\d{4}))?$/) ?? []
  const day = d ?? before ?? after
  const is = (date, options) => name && new Date(date).toLocaleDateString('en', { ...options, timeZone: 'UTC' }).toLowerCase().startsWith(name)
  if (!day) return [1, 2, 3, 4, 5, 6, 7].map((n) => today() + n * DAY * step).find((date) => is(date, { weekday: 'long' }))
  const month = m ? m - 1 : Array.from({ length: 12 }, (_, i) => Date.UTC(2000, i)).findIndex((date) => is(date, { month: 'long' }))
  // February 29 may be eight years away.
  for (let n = +(year ?? new Date().getFullYear()), i = 0; i < (year ? 1 : 9); i++) {
    const date = new Date(Date.UTC(n + i * step, month, day))
    if (month >= 0 && date.getUTCMonth() === month && (year || (date - today()) * step >= 0)) return +date
  }
}

const count = (n, unit) => `${n.toLocaleString()} ${unit}${n === 1 ? '' : 's'}`

/** Reads a date, also with words before it: `days since christmas`. */
function rows(text) {
  const [, since, rest] = text.trim().match(/^(?:.*\bdays )?(?:(?:(since)|until|till?|to) )?(.*)$/i)
  const t = parse(rest, since ? -1 : 1)
  if (t === undefined) return []
  const days = Math.round((t - today()) / DAY)
  const n = Math.abs(days)
  const [from, to] = [today(), t].sort((a, b) => a - b)
  let weekdays = Math.floor(n / 7) * 5
  for (let i = 0; i < n % 7; i++) if (new Date(from + i * DAY).getUTCDay() % 6) weekdays++
  const row = (title, subtitle) => ({ title, subtitle, icon: 'calendar', copy: title })
  return [
    row(days ? count(n, 'day') : 'Today', `${days < 0 ? 'Since' : 'Until'} ${new Date(t).toLocaleDateString(undefined, { dateStyle: 'full', timeZone: 'UTC' })}`),
    ...(n > 7 ? [row(count(Math.floor(n / 7), 'week') + (n % 7 ? ` and ${count(n % 7, 'day')}` : ''))] : []),
    ...(n ? [row(count(weekdays, 'weekday'), 'Monday to Friday, holidays not taken out')] : []),
  ]
}

export default {
  id: 'days-until',
  title: 'Days Until',
  about: 'How many days until, or since, a date: days until christmas.',
  icon: 'calendar',
  tags: ['Time'],
  items: [
    {
      title: 'Days Until a Date',
      keywords: ['since', 'how long', 'christmas', 'left', 'date'],
      run: () => ({
        title: 'Days Until',
        placeholder: 'dec 25, friday or 2027-03-01',
        empty: 'Type a date such as dec 25, 1 march 2027 or 2027-03-01',
        wait: 0,
        list: (query) =>
          query.trim()
            ? rows(query)
            : Object.keys(NAMED)
                .map((name) => ({ name, day: rows(name)[0], t: parse(name) }))
                .sort((a, b) => a.t - b.t)
                .map(({ name, day }) => ({ ...day, id: name, title: name, hint: day.title, copy: `${day.title} until ${name}` })),
      }),
    },
  ],
  sources: [{ title: 'Days', match: /^(how many )?days (until|till?|to|since) \S/i, top: true, search: rows }],
}

export const demo = 'days until christmas'
export const tests = [
  { query: 'days until christmas', rows: 3, first: '344 days', shows: ['Until Friday, December 25, 2026', '49 weeks and 1 day', '246 weekdays'], then: { pick: 0, copies: '344 days' } },
  { query: 'how many days since 2025-12-31', first: '15 days', shows: 'Since Wednesday, December 31, 2025' },
  { query: 'days since christmas', first: '21 days', shows: 'Since Thursday, December 25, 2025' },
  { query: 'days since monday', first: '3 days' },
  { item: 0, type: 'since 29 feb', shows: 'Since Thursday, February 29, 2024' },
  { query: 'days until thursday', first: '7 days' },
  { query: 'days till fri', first: '1 day' },
  { query: 'days to january 15th', rows: 1, first: 'Today' },
  { query: 'days to 14 jan', first: '364 days' },
  { query: 'days until 29 feb', shows: 'Tuesday, February 29, 2028' },
  { query: 'days until feb 30', rows: 0 },
  { query: 'days to pay', rows: 0 },
  { query: 'days off', rows: 0 },
  { item: 0, rows: 5, first: 'Valentine’s Day', shows: '30 days', then: { type: '1 march 2027', first: '410 days' } },
]
