function rows(t) {
  const date = new Date(t)
  const as = (locale, options) => date.toLocaleDateString(locale, { ...options, timeZone: 'UTC' })
  const iso = date.toISOString().slice(0, -14)
  const digits = { year: 'numeric', month: '2-digit', day: '2-digit' }
  const day = as('en', { day: 'numeric' })
  const nth = day + ({ one: 'st', two: 'nd', few: 'rd' }[new Intl.PluralRules('en', { type: 'ordinal' }).select(day)] ?? 'th')
  return Object.entries({
    'ISO 8601': iso,
    'Long, United States': as('en-US', { dateStyle: 'long' }),
    'Long, United Kingdom': as('en-GB', { dateStyle: 'long' }),
    'With weekday': as('en-US', { dateStyle: 'full' }),
    'In words': `${nth} of ${as('en', { month: 'long' })} ${date.getUTCFullYear()}`,
    'United States': as('en-US', digits),
    'United Kingdom, France': as('en-GB', digits),
    Germany: as('de-DE', digits),
    Japan: as('ja-JP', { dateStyle: 'long' }),
    'Your language': as(undefined, { dateStyle: 'medium' }),
    'File names': iso.replaceAll('-', ''),
    'Email and HTTP (RFC)': date.toUTCString(),
  }).map(([hint, title]) => ({ id: hint, title, hint, keywords: [hint], icon: 'calendar', copy: title }))
}

export default {
  id: 'date-formats',
  title: 'Date Formats',
  about: 'Copy a date in 12 formats: ISO, US, UK, German, Japanese, RFC and more.',
  icon: 'calendar',
  tags: ['Time'],
  items: [
    {
      title: 'Format a Date',
      keywords: ['today', 'iso 8601', 'date formats', 'insert', 'rfc', 'copy'],
      args: [{ name: 'date', placeholder: 'Date (today)', type: 'date', optional: true }],
      run({ args }) {
        const now = new Date()
        return { title: 'Date Formats', placeholder: 'Find a format', list: rows(args.date ? Date.parse(args.date) : Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) }
      },
    },
  ],
}

export const demo = 'format a date'
export const tests = [
  {
    item: 0,
    args: { date: '2026-03-02' },
    rows: 12,
    first: '2026-03-02',
    shows: ['March 2, 2026', '2 March 2026', 'Monday, March 2, 2026', '2nd of March 2026', '03/02/2026', '02/03/2026', '02.03.2026', '2026年3月2日', 'Mar 2, 2026', '20260302', 'Mon, 02 Mar 2026 00:00:00 GMT'],
    then: [{ type: 'germany', rows: 1 }, { enter: true, copies: '02.03.2026' }],
  },
  { item: 0, first: '2026-01-15', shows: ['15th of'] },
  { item: 0, args: { date: '2027-01-03' }, shows: '3rd of' },
  { item: 0, args: { date: '2024-12-31' }, shows: '31st of' },
]
