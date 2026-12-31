const NTH = 'first second third fourth fifth last'.split(' ')
const DAYS = 'sunmontuewedthufrisat'
const MONTHS = 'janfebmaraprmayjunjulaugsepoctnovdec'
const QUERY = /^(?:the )?(first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th|last) (sun|mon|tue|wed|thu|fri|sat)(?:s|nes|rs?|ur)?(?:days?)?(?: (?:of|in) (?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:,? (\d{4}))?|(?:each|every|the|a) month))?$/i

/** The date of a weekday in a month. A fifth one that does not exist lands in the next month. */
function find(year, month, nth, day) {
  const last = nth === 5
  // The last one is the first of the next month, a week earlier.
  const first = new Date(Date.UTC(year, month + last, 1))
  return first.setUTCDate(1 + ((day - first.getUTCDay() + 7) % 7) + (last ? -7 : nth * 7))
}

function rows(query) {
  const [, word, weekday, month, year] = query.trim().toLowerCase().match(QUERY) ?? []
  if (!word) return []
  const nth = /\d/.test(word) ? word[0] - 1 : NTH.indexOf(word)
  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const dates = []
  // A month and a year have one answer. Otherwise the next six, year by year or month by month.
  for (let i = 0; i < (year ? 1 : 40) && dates.length < 6; i++) {
    const m = month ? MONTHS.indexOf(month) / 3 : now.getMonth() + i
    const date = find(+(year ?? now.getFullYear()) + (month ? i : 0), m, nth, DAYS.indexOf(weekday) / 3)
    if (new Date(date).getUTCMonth() === m % 12 && (year || date >= today)) dates.push(date)
  }
  return dates.map((date) => {
    const title = new Date(date).toLocaleDateString(undefined, { dateStyle: 'full', timeZone: 'UTC' })
    return { title, hint: new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format((date - today) / 864e5, 'day'), icon: 'calendar', copy: title }
  })
}

export default {
  id: 'nth-weekday',
  title: 'Weekday of the Month',
  about: 'Dates such as the third Thursday of a month, for meetings that repeat.',
  icon: 'calendar',
  tags: ['Time'],
  items: [
    {
      title: 'Find a Weekday of the Month',
      keywords: ['third thursday', 'last friday', 'recurring', 'monthly meeting', 'date'],
      run: () => ({
        title: 'Weekday of the Month',
        placeholder: 'third thursday, or last monday of may',
        empty: 'Type something like third thursday, or last monday of may 2027',
        wait: 0,
        list: rows,
      }),
    },
  ],
  sources: [{ title: 'Date', match: /^(the )?(first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th|last) \w{3,9} (of|in) \w+( \d{4})?$/i, top: true, limit: 3, search: rows }],
}

export const demo = 'third thursday of may'
export const tests = [
  { query: 'last monday of may 2027', rows: 1, first: 'Monday, May 31, 2027', shows: 'in 501 days', then: { pick: 0, copies: 'Monday, May 31, 2027' } },
  { query: '4th thu in november', rows: 3, first: 'Thursday, November 26, 2026', shows: 'Thursday, November 25, 2027' },
  { query: 'first person in line', rows: 0 },
  { query: 'last name', rows: 0 },
  { query: 'first wedding in june', rows: 0 },
  { query: '2nd Tues of march 2027', first: 'Tuesday, March 9, 2027' },
  { query: 'first Wednesday of july 2027', first: 'Wednesday, July 7, 2027' },
  { query: 'fifth monday of february 2028', rows: 0 },
  { query: 'fifth tuesday of february 2028', first: 'Tuesday, February 29, 2028' },
  { query: 'last fri in december 2027', first: 'Friday, December 31, 2027' },
  { item: 0, rows: 0, shows: 'Type something like', then: [{ type: 'third thursday', rows: 6, first: 'Thursday, January 15, 2026', shows: ['today', 'Thursday, February 19, 2026'] }, { type: 'second tuesday', first: 'Tuesday, February 10, 2026' }, { type: 'fifth friday of february 2026', rows: 0 }, { type: 'fifth friday', first: 'Friday, January 30, 2026', shows: 'Friday, May 29, 2026' }] },
]
