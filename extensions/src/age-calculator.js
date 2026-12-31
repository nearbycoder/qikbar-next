const DAY = 864e5
const count = (n, unit) => `${n.toLocaleString()} ${unit}${n === 1 ? '' : 's'}`

/** The same day some months later, or the last one: February 29 counts on February 28 in other years. */
function later(t, months) {
  const date = new Date(t)
  date.setUTCMonth(date.getUTCMonth() + months)
  if (date.getUTCDate() !== new Date(t).getUTCDate()) date.setUTCDate(0)
  return +date
}

export default {
  id: 'age-calculator',
  title: 'Age Calculator',
  about: 'Exact age in years, months and days, today or on another date.',
  icon: 'user',
  tags: ['Time'],
  items: [
    {
      title: 'Calculate Age',
      keywords: ['birthday', 'how old', 'born', 'years old'],
      args: [
        { name: 'born', placeholder: 'Date of birth', type: 'date' },
        { name: 'on', placeholder: 'On (today)', type: 'date', optional: true },
      ],
      run({ args }) {
        const now = new Date()
        const from = Date.parse(args.born)
        const to = args.on ? Date.parse(args.on) : Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
        if (from > to) throw new Error('The date of birth comes after the other date')
        const [a, b] = [new Date(from), new Date(to)]
        let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth()
        if (later(from, months) > to) months--
        const days = Math.round((to - from) / DAY)
        const years = count(Math.floor(months / 12), 'year')
        const row = (title) => ({ title, icon: 'user', copy: title })
        return {
          title: 'Age',
          list: [
            row(years),
            row(`${years}, ${count(months % 12, 'month')}, ${count(Math.round((to - later(from, months)) / DAY), 'day')}`),
            row(count(months, 'month')),
            row(count(Math.floor(days / 7), 'week')),
            row(count(days, 'day')),
          ],
        }
      },
    },
  ],
}

export const demo = 'age'
export const tests = [
  { item: 0, args: { born: '1990-05-20' }, rows: 5, first: '35 years', shows: ['35 years, 7 months, 26 days', '427 months', '1,860 weeks', '13,024 days'], preview: true, then: { pick: 0, copies: '35 years' } },
  { item: 0, args: { born: '2008-02-29', on: '2026-02-27' }, first: '17 years', shows: '17 years, 11 months, 29 days' },
  { item: 0, args: { born: '2008-02-29', on: '2026-02-28' }, first: '18 years', shows: '18 years, 0 months, 0 days' },
  { item: 0, args: { born: '2025-12-31', on: '2026-01-15' }, first: '0 years', shows: ['15 days', '2 weeks'] },
  { item: 0, args: { born: '2027-01-01' }, fails: 'comes after' },
]
