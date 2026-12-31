const QUERY = /^(?:when is )?(?:orthodox )?easter(?: (?:in )?(\d{4}))?$/i
const DAY = 864e5

/** Easter Sunday: Western, or Orthodox, which is computed in the Julian calendar. */
function easter(y, orthodox) {
  const c = Math.floor(y / 100)
  // Leap days that only the Julian calendar has.
  const skipped = c - (c >> 2) - 2
  let moon = (19 * (y % 19) + 15 + (orthodox ? 0 : skipped + 2 - Math.floor((8 * c + 13) / 25))) % 30
  if (!orthodox && moon + (y % 19 > 10) > 28) moon--
  return Date.UTC(y, 2, 28 + moon - ((y + (y >> 2) + moon - (orthodox ? 0 : skipped)) % 7) + (orthodox ? skipped : 0))
}

const REST = { 'Ash Wednesday': -46, 'Palm Sunday': -7, 'Good Friday': -2, 'Easter Monday': 1, 'Ascension Day': 39, Pentecost: 49 }

const row = (title, time) => {
  const date = new Date(time).toLocaleDateString(undefined, { dateStyle: 'full', timeZone: 'UTC' })
  return { id: title, title: date, hint: title, icon: 'calendar', copy: date }
}

function rows(text) {
  const now = new Date()
  const y = Number(text || now.getFullYear())
  if (!(y >= 1583 && y <= 4099)) return []
  // Without a year: the next one of each. They can be five weeks apart.
  const next = (orthodox) => easter(y + (!text && easter(y, orthodox) < Date.UTC(y, now.getMonth(), now.getDate())), orthodox)
  const sunday = next()
  return [row('Easter', sunday), row('Orthodox Easter', next(true)), ...Object.entries(REST).map(([name, n]) => row(name, sunday + n * DAY))]
}

export default {
  id: 'easter-date',
  title: 'Easter Date',
  about: 'Find when Easter is in any year, Western and Orthodox, and the days around it.',
  icon: 'calendar',
  tags: ['Time'],
  items: [
    {
      title: 'Easter Date',
      keywords: ['good friday', 'ash wednesday', 'pentecost', 'orthodox', 'lent'],
      run: () => ({ title: 'Easter', placeholder: 'Year', empty: 'Type a year from 1583 to 4099', wait: 0, list: (query) => rows(query.trim()) }),
    },
  ],
  sources: [{ title: 'Easter', match: QUERY, top: true, limit: 2, search: (query) => rows(query.match(QUERY)[1]).slice(0, 2).sort(() => (/orth/i.test(query) ? -1 : 1)) }],
}

export const demo = 'easter 2027'
export const tests = [
  { query: 'easter 2027', rows: 2, first: 'Sunday, March 28, 2027', shows: 'Sunday, May 2, 2027', then: { pick: 0, copies: 'Sunday, March 28, 2027' } },
  { query: 'when is easter', first: 'Sunday, April 5, 2026', shows: 'Sunday, April 12, 2026' },
  { now: '2026-04-05T20:00:00Z', query: 'easter', first: 'Sunday, April 5, 2026' },
  { now: '2026-04-07T00:00:00Z', query: 'easter', first: 'Sunday, March 28, 2027' },
  { now: '2026-04-06T01:00:00Z', tz: 'America/New_York', query: 'easter', first: 'Sunday, April 5, 2026' },
  { now: '2026-04-07T12:00:00Z', query: 'when is orthodox easter', first: 'Sunday, April 12, 2026', shows: 'Sunday, March 28, 2027' },
  { query: 'easter eggs', rows: 0 },
  // The earliest and the latest date there are, and a year with both on one day.
  { item: 0, type: '1818', first: 'Sunday, March 22, 1818' },
  { item: 0, type: '1943', first: 'Sunday, April 25, 1943' },
  { item: 0, type: '2025', rows: 8, check: ({ rows }) => rows[0].title === 'Sunday, April 20, 2025' && rows[1].title === rows[0].title },
  { item: 0, type: '2024', shows: ['Sunday, March 31, 2024', 'Sunday, May 5, 2024', 'Wednesday, February 14, 2024', 'Friday, March 29, 2024', 'Thursday, May 9, 2024', 'Sunday, May 19, 2024'] },
  { item: 0, type: '12', rows: 0, shows: 'from 1583 to 4099' },
]
