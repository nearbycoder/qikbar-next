const BASE = '(?:today|now|tomorrow|yesterday|\\d{4}-\\d\\d-\\d\\d)'
const STEP = '\\d{1,5} ?(?:day|week|month|year)s?'
const QUERY = new RegExp(`^(?:${BASE}(?: ?[-+−] ?${STEP})+|in ${STEP}|${STEP} (?:ago|(?:from|after|before) ${BASE}))$`, 'i')

/** Months keep the day, or take the last one: January 31 + 1 month is February 28. */
function add(date, n, unit) {
  if (/^[dw]/.test(unit)) return date.setUTCDate(date.getUTCDate() + n * (unit[0] === 'w' ? 7 : 1))
  const day = date.getUTCDate()
  date.setUTCMonth(date.getUTCMonth() + n * (unit[0] === 'y' ? 12 : 1))
  if (date.getUTCDate() < day) date.setUTCDate(0)
}

function rows(query) {
  const text = query.trim().toLowerCase()
  if (!QUERY.test(text)) return []
  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const [base] = text.match(BASE) ?? []
  const date = new Date(/^\d/.test(base) ? base : today + (base === 'tomorrow') * 864e5 - (base === 'yesterday') * 864e5)
  if (isNaN(date)) return []
  // Browsers turn February 30 into March 2.
  if (/^\d/.test(base) && !date.toISOString().startsWith(base)) return []
  const back = / (ago|before)/.test(text)
  for (const [, sign, n, unit] of text.replace(base, '').matchAll(/([-−]?) ?(\d+) ?([dwmy])/g)) add(date, sign || back ? -n : +n, unit)
  if (isNaN(date)) return []
  const show = (options) => date.toLocaleDateString(undefined, { ...options, timeZone: 'UTC' })
  const days = Math.round((date - today) / 864e5)
  return Object.entries({
    [show({ dateStyle: 'full' })]: new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(days, 'day'),
    [show()]: 'Short',
    [date.toISOString().slice(0, -14)]: 'ISO 8601',
  }).map(([title, hint]) => ({ title, hint, icon: 'calendar', copy: title }))
}

export default {
  id: 'date-add',
  title: 'Add to a Date',
  about: 'Add or subtract days, weeks, months and years: in 90 days, today + 3 weeks.',
  icon: 'calendar',
  tags: ['Time'],
  items: [
    {
      title: 'Add to a Date',
      keywords: ['subtract', 'days from now', 'ago', 'later', 'deadline', 'plus'],
      run: () => ({
        title: 'Add to a Date',
        placeholder: 'today + 3 weeks',
        empty: 'Type something like in 90 days, 2 weeks ago or 2026-01-31 + 1 month - 1 day',
        wait: 0,
        list: rows,
      }),
    },
  ],
  sources: [{ title: 'Date', match: QUERY, top: true, search: rows }],
}

export const demo = 'today + 3 weeks'
export const tests = [
  { query: 'in 90 days', rows: 3, first: 'Wednesday, April 15, 2026', shows: ['4/15/2026', '2026-04-15', 'in 90 days'], then: { pick: 2, copies: '2026-04-15' } },
  { query: 'Today + 3 weeks - 1 day', first: 'Wednesday, February 4, 2026' },
  { query: '2024-01-31 + 1 month', first: 'Thursday, February 29, 2024' },
  { query: '2024-02-29 - 1 year', first: 'Tuesday, February 28, 2023' },
  { query: '6 months ago', first: 'Tuesday, July 15, 2025' },
  { query: '10 days before 2026-01-05', first: 'Friday, December 26, 2025' },
  { query: '2 days after tomorrow', first: 'Sunday, January 18, 2026' },
  { tz: 'Pacific/Auckland', query: 'today + 1 day', first: 'Saturday, January 17, 2026' },
  { query: '90 days', rows: 0 },
  { query: '2026-02-41 + 1 day', rows: 0 },
  { query: '2026-02-30 + 1 day', rows: 0 },
  { item: 0, rows: 0, shows: 'Type something like', then: { type: 'yesterday + 1 week', first: 'Wednesday, January 21, 2026' } },
]
