const relative = (ms) => {
  const units = [['year', 31536000], ['month', 2628000], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]]
  const s = Math.round(ms / 1000)
  const [unit, size] = units.find((u) => Math.abs(s) >= u[1]) ?? units[5]
  return new Intl.RelativeTimeFormat().format(Math.trunc(s / size), unit)
}

function rows(date) {
  const values = {
    'Your time': date.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'long' }),
    'ISO 8601': date.toISOString(),
    Seconds: String(Math.floor(date / 1000)),
    Milliseconds: String(+date),
    Relative: relative(date - Date.now()),
  }
  return Object.entries(values).map(([hint, title]) => ({ id: hint, title, hint, icon: 'clock', copy: title }))
}

export default {
  id: 'unix-time',
  title: 'Unix Time',
  about: 'Turn Unix timestamps into dates, and dates into timestamps.',
  icon: 'clock',
  tags: ['Time'],
  items: [
    { title: 'Copy Unix Timestamp', keywords: ['epoch', 'now', 'seconds'], run: () => ({ copy: String(Math.floor(Date.now() / 1000)) }) },
    { title: 'Copy ISO Timestamp', keywords: ['8601', 'now', 'utc', 'date'], quiet: true, run: () => ({ copy: new Date().toISOString() }) },
  ],
  sources: [
    {
      title: 'Unix Time',
      // 10 digits are seconds, 13 are milliseconds.
      match: /^(\d{10}|\d{13}|\d{4}-\d\d-\d\d([ T]\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:?\d\d)?)?)$/i,
      top: true,
      search(query) {
        const date = new Date(/^\d+$/.test(query) ? query * (query.length > 10 ? 1 : 1000) : query)
        return isNaN(date) ? [] : rows(date)
      },
    },
  ],
}

export const demo = '1700000000'
export const tests = [
  { item: 'Unix', copies: '1768478400' },
  { item: 'ISO', copies: '2026-01-15T12:00:00.000Z' },
  { query: '1700000000', rows: 5, shows: ['Tuesday, November 14, 2023 at 10:13:20 PM UTC', '2023-11-14T22:13:20.000Z', '2 years ago'], then: { pick: '1700000000000', copies: '1700000000000' } },
  { tz: 'America/New_York', query: '1700000000123', shows: ['5:13:20 PM EST', '20.123Z'] },
  { query: '2026-01-15T12:00:30Z', shows: ['1768478430', 'in 30 seconds'] },
  // 36 hours are not always tomorrow, and 365 days are a year.
  { query: '2026-01-17T00:00:00Z', shows: 'in 1 day' },
  { query: '2025-01-15T12:00:00Z', shows: '1 year ago' },
  { query: '2026-13-45', rows: 0 },
  { query: '12345', rows: 0 },
]
