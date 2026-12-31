const DAY = 864e5
const WEEK = 7 * DAY

export default {
  id: 'due-date',
  title: 'Due Date',
  about: 'Estimate a pregnancy due date, the current week and the trimesters.',
  icon: '👶',
  tags: ['Health'],
  items: [
    {
      title: 'Pregnancy Due Date',
      keywords: ['baby', 'weeks pregnant', 'trimester', 'conception', 'last period', 'birth', 'expecting'],
      args: [
        { name: 'date', placeholder: 'Date', type: 'date' },
        { name: 'from', options: ['Last period began', 'Conceived'], optional: true },
        { name: 'cycle', placeholder: 'Cycle (28)', type: 'number', optional: true },
      ],
      run({ args }) {
        const cycle = +(args.cycle || 28)
        if (!(cycle >= 20 && cycle <= 45)) throw new Error('Enter a cycle from 20 to 45 days')
        // Weeks are counted from two weeks before conception, whichever date is known.
        const date = Date.parse(args.date)
        const start = date + (args.from === 'Conceived' ? -14 : cycle - 28) * DAY
        const today = Date.parse(new Date().toLocaleDateString('sv'))
        const days = Math.round((today - start) / DAY)
        if (!(date <= today && days <= 308)) throw new Error('Enter a date within the last ten months')
        const row = (hint, time, subtitle) => {
          const title = new Date(time).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
          return { id: hint, title, subtitle, hint, icon: 'calendar', copy: title }
        }
        const now = `${Math.floor(days / 7)} weeks and ${days % 7} day${days % 7 === 1 ? '' : 's'}`
        return {
          title: 'Pregnancy Due Date',
          list: [
            row('Due date', start + 40 * WEEK, 'An estimate, give or take two weeks'),
            ...(days >= 0 ? [{ id: 'now', title: now, subtitle: days < 98 ? 'First trimester' : days < 196 ? 'Second trimester' : 'Third trimester', hint: 'Today', icon: 'clock', copy: now }] : []),
            row('Second trimester', start + 14 * WEEK, 'Week 14'),
            row('Third trimester', start + 28 * WEEK, 'Week 28'),
            row('Full term', start + 39 * WEEK, 'Week 39'),
          ],
        }
      },
    },
  ],
}

export const demo = 'pregnancy due date'
export const tests = [
  {
    item: 0,
    args: { date: '2025-10-01' },
    rows: 5,
    first: 'Wednesday, July 8, 2026',
    shows: ['15 weeks and 1 day', 'Second trimester', 'Wednesday, January 7, 2026', 'Wednesday, April 15, 2026', 'Wednesday, July 1, 2026', 'An estimate'],
    then: { pick: 0, copies: 'Wednesday, July 8, 2026' },
  },
  { item: 0, args: { date: '2025-10-01', cycle: 35 }, first: 'Wednesday, July 15, 2026' },
  { item: 0, args: { date: '2025-10-15', from: 'Conceived' }, first: 'Wednesday, July 8, 2026' },
  { item: 0, args: { date: '2026-01-15', cycle: 45 }, first: 'Sunday, November 8, 2026' },
  { item: 0, args: { date: '2026-01-20' }, fails: 'last ten months' },
  { item: 0, args: { date: '2020-01-01' }, fails: 'last ten months' },
  { item: 0, args: { date: '2025-10-01', cycle: 5 }, fails: '20 to 45 days' },
]
