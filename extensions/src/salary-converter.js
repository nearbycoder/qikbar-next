const QUERY = /^((?:[$€£]\d|\d,?\d)[\d,]*(?:\.\d+)?)(k?) ?(?:\/ ?|an? |per )(h|hr|hour|day|week|mo|month|y|yr|year)$/i
/** Reads 1,234.50 and 10,99. */
const number = (text) => +text.replace(/[$€£\s]|,(?=\d{3}(\D|$))/g, '').replace(',', '.')
const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Pay for every period, from a text such as "60k a year". */
function rows(query, { hours, weeks }) {
  const [, digits, k, unit] = query.trim().match(QUERY) ?? []
  if (!digits) return []
  // How often each is paid in a year.
  const times = { h: hours * weeks, d: 5 * weeks, w: weeks, f: weeks / 2, m: 12, y: 1 }
  const year = number(digits) * (k ? 1000 : 1) * times[unit[0].toLowerCase()]
  return Object.entries({ h: 'An hour', d: 'A day', w: 'A week', f: 'Every two weeks', m: 'A month', y: 'A year' }).map(([key, hint]) => ({
    id: key,
    title: money(year / times[key]),
    hint,
    icon: 'dollar',
    copy: (year / times[key]).toFixed(2),
  }))
}

export default {
  id: 'salary-converter',
  title: 'Salary Converter',
  about: 'Turn pay by the hour, day, week, month or year into all the others, before tax.',
  icon: 'briefcase',
  tags: ['Money'],
  prefs: [
    { name: 'hours', label: 'Hours a week', type: 'number', value: 40 },
    { name: 'weeks', label: 'Paid weeks a year', type: 'number', value: 52 },
  ],
  items: [
    {
      title: 'Convert Salary',
      keywords: ['hourly', 'wage', 'pay', 'annual'],
      run: (ctx) => ({
        title: `Salary at ${ctx.prefs.hours} Hours a Week`,
        placeholder: '60k a year or 25 an hour',
        empty: 'Type an amount and a period',
        wait: 0,
        list: (query) => rows(query, ctx.prefs),
      }),
    },
  ],
  sources: [{ title: 'Salary', match: QUERY, top: true, search: (query, ctx) => rows(query, ctx.prefs) }],
}

export const demo = '60k a year'
export const tests = [
  { query: '60k a year', rows: 6, first: '28.85', shows: ['230.77', '1,153.85', '2,307.69', '5,000.00', '60,000.00'], then: { pick: 0, copies: '28.85' } },
  { query: '$25/hour', shows: ['52,000.00', '4,333.33'] },
  { prefs: { hours: 35, weeks: 46 }, query: '100 a day', shows: ['14.29', '23,000.00'] },
  { query: '€25,50 an hour', first: '25.50' },
  { query: '5 a day', rows: 0 },
  { query: '60 miles per hour', rows: 0 },
  { item: 0, rows: 0, shows: 'Type an amount and a period', then: [{ type: '3,000 per month', first: '17.31' }, { pick: 5, copies: '36000.00' }] },
]
