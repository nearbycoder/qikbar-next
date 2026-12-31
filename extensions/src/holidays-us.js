// `7-4` is a fixed date. `11 4 4 1` is November, Thursday, the fourth, and one day later; a third number of 0 is the last.
const FEDERAL =
  'New Year’s Day,1-1|Martin Luther King Jr. Day,1 1 3|Presidents’ Day (Washington’s Birthday),2 1 3|Memorial Day,5 1 0|Juneteenth,6-19|Independence Day,7-4|Labor Day,9 1 1|Columbus Day / Indigenous Peoples’ Day,10 1 2|Veterans Day,11-11|Thanksgiving,11 4 4|Christmas Day,12-25'
const OTHER =
  'Groundhog Day,2-2|Valentine’s Day,2-14|Daylight saving time starts,3 0 2|St. Patrick’s Day,3-17|Easter Sunday,|Mother’s Day,5 0 2|Flag Day,6-14|Father’s Day,6 0 3|Halloween,10-31|Daylight saving time ends,11 0 1|Black Friday,11 4 4 1|Cyber Monday,11 4 4 4|Christmas Eve,12-24|New Year’s Eve,12-31'

/** Gregorian Easter. */
function easter(y) {
  const c = Math.floor(y / 100)
  const leap = c - (c >> 2)
  let moon = (19 * (y % 19) + 15 + leap - Math.floor((8 * c + 13) / 25)) % 30
  if (moon + (y % 19 > 10) > 28) moon--
  return new Date(y, 2, 28 + moon - ((y + (y >> 2) + moon + 2 - leap) % 7))
}

function on(rule, y) {
  if (!rule) return easter(y)
  if (rule.includes('-')) return new Date(`${y}/${rule.replace('-', '/')}`)
  const [month, day, nth, later = 0] = rule.split(' ').map(Number)
  // The last one is a week before the first of the next month.
  const first = new Date(y, nth ? month - 1 : month, 1)
  return new Date(y, first.getMonth(), 1 + ((day - first.getDay() + 7) % 7) + (nth - 1) * 7 + later)
}

const long = (d) => d.toLocaleDateString(undefined, { dateStyle: 'full' })
const iso = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)

const year = (y) =>
  [FEDERAL, OTHER].flatMap((all, other) =>
    all.split('|').map((line) => {
      const [title, rule] = line.split(',')
      const date = on(rule, y)
      const off = !other && [1, , , , , , -1][date.getDay()]
      const day = off && new Date(y, date.getMonth(), date.getDate() + off)
      return { id: title + y, title, date, copy: long(date), subtitle: long(date) + (day ? `, observed ${long(day)}` : ''), section: other ? 'Other days' : 'Federal holidays' }
    }),
    // Juneteenth is a holiday since 2021; the clocks change on these days since 2007.
  ).filter(({ title }) => y > (title === 'Juneteenth' ? 2020 : /^Day/.test(title) ? 2006 : 0))

export default {
  id: 'holidays-us',
  title: 'US Holidays',
  about: 'See when US federal holidays and other special days fall, in any year.',
  icon: 'calendar',
  tags: ['Time'],
  items: [
    {
      title: 'US Holidays',
      keywords: ['federal', 'bank holiday', 'thanksgiving', 'memorial day', 'labor day', 'days off', 'usa'],
      run: () => ({
        title: 'US Holidays',
        placeholder: 'Holiday, or a year such as 2027',
        empty: 'Type a holiday, or a year from 1986 to 2100',
        wait: 0,
        list(query) {
          const y = Number(query.match(/\b\d{4}\b/)?.[0] ?? 0)
          if (y && (y < 1986 || y > 2100)) return []
          const now = new Date()
          const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          // Without a year: the next one of each.
          const rows = y ? year(y) : [0, 1].flatMap((n) => year(today.getFullYear() + n)).filter((r, i, all) => r.date >= today && all.findIndex((x) => x.title === r.title && x.date >= today) === i)
          const words = query.toLowerCase().replace(/’/g, "'").split(/\s+/).filter((w) => w !== String(y))
          return rows
            .filter((r) => words.every((w) => `${r.title} ${r.subtitle}`.toLowerCase().replace(/’/g, "'").includes(w)))
            .sort((a, b) => b.section < a.section || (a.section === b.section ? a.date - b.date : -1))
            .map(({ date, ...row }) => {
              const days = Math.round((date - today) / 864e5)
              return { ...row, icon: 'calendar', hint: days < 0 ? '' : days ? `in ${days} day${days > 1 ? 's' : ''}` : 'today', actions: [{ title: 'Copy as YYYY-MM-DD', icon: 'copy', run: () => ({ copy: iso(date) }) }] }
            })
        },
      }),
    },
  ],
}

export const demo = 'us holidays'
export const tests = [
  // From the federal holiday schedule of the Office of Personnel Management for 2026 and 2027.
  {
    item: 0,
    type: '2026',
    rows: 25,
    first: 'New Year’s Day',
    shows: [
      'Monday, January 19, 2026', 'Monday, February 16, 2026', 'Monday, May 25, 2026', 'Friday, June 19, 2026', 'Saturday, July 4, 2026, observed Friday, July 3, 2026',
      'Monday, September 7, 2026', 'Monday, October 12, 2026', 'Wednesday, November 11, 2026', 'Thursday, November 26, 2026', 'Friday, December 25, 2026', 'Sunday, April 5, 2026',
    ],
    then: { select: 'Cyber Monday', action: 'YYYY', copies: '2026-11-30' },
  },
  { item: 0, type: '2027', shows: ['Sunday, July 4, 2027, observed Monday, July 5, 2027', 'Saturday, December 25, 2027, observed Friday, December 24, 2027', 'Monday, May 31, 2027', 'Sunday, March 14, 2027', 'Sunday, November 7, 2027'] },
  { item: 0, rows: 25, first: 'Martin Luther King Jr. Day', shows: ['in 4 days', 'Friday, January 1, 2027'], preview: true, then: [{ type: "mother's", rows: 1, shows: 'Sunday, May 10, 2026' }, { enter: true, copies: 'Sunday, May 10, 2026' }] },
  { item: 0, type: 'thanksgiving 2030', rows: 1, shows: 'Thursday, November 28, 2030' },
  { item: 0, type: '2019', rows: 24, hides: 'Juneteenth' },
  { item: 0, type: '2006', rows: 22, hides: 'Daylight', shows: 'Thursday, November 23, 2006' },
  { now: '2026-07-04T15:00:00Z', tz: 'America/New_York', item: 0, first: 'Independence Day', shows: 'today' },
  { item: 0, type: '1800', rows: 0, shows: 'from 1986 to 2100' },
]
