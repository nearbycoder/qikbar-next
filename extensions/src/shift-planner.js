const DAY = 864e5
const words = (text) => text.split(/[,\n]/).map((t) => t.trim()).filter(Boolean)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)

/** Days with a person for each shift, in turn. Everyone works as often as the others, give or take one. */
function plan({ people, shifts, start, days, skip }) {
  const who = words(people)
  const what = words(shifts)
  // Four people and two shifts: A would always be early. So move on by one after every round.
  const shared = gcd(who.length, what.length)
  const round = shared > 1 ? (who.length * what.length) / shared : Infinity
  let turn = 0
  const rows = []
  for (let t = Date.parse(start); rows.length < days; t += DAY) {
    if (skip && new Date(t).getUTCDay() % 6 === 0) continue
    rows.push([
      new Date(t).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }),
      ...what.map(() => who[(turn + Math.floor(turn++ / round)) % who.length]),
    ])
  }
  return [['Day', ...what], ...rows]
}

export default {
  id: 'shift-planner',
  title: 'Shift Planner',
  about: 'Share out shifts or duties fairly over a number of days, as a table.',
  icon: 'users',
  tags: ['Time', 'Productivity'],
  items: [
    {
      title: 'Plan Shifts',
      keywords: ['rota', 'roster', 'schedule', 'on-call', 'duty', 'rotation', 'chores'],
      run({ store }) {
        const last = store.get('last') ?? {}
        const now = new Date()
        return {
          title: 'Shift Planner',
          button: 'Plan',
          form: [
            { name: 'people', label: 'People', type: 'textarea', placeholder: 'Ana, Ben, Cem', value: last.people, help: 'One per line, or with commas. Kept in this browser.', check: (v, { shifts }) => (words(v).length < Math.max(2, words(shifts).length) ? 'Enter at least two people, and as many as there are shifts a day' : '') },
            { name: 'shifts', label: 'Shifts each day', value: last.shifts ?? 'On duty', help: 'Separate several with commas: Early, Late', check: (v) => (words(v).length ? '' : 'Name at least one shift') },
            { name: 'start', label: 'First day', type: 'date', value: new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) },
            { name: 'days', label: 'Days', type: 'number', value: 14, check: (v) => (v >= 1 && v <= 366 && v % 1 === 0 ? '' : 'Enter 1 to 366 days') },
            { name: 'skip', label: 'Leave out weekends', type: 'checkbox' },
          ],
          submit(values, ctx) {
            const { people, shifts } = values
            ctx.store.set('last', { people, shifts })
            const [head, ...rows] = plan(values)
            const line = (cells) => `| ${cells.join(' | ')} |`
            return {
              title: 'Shifts',
              detail: [line(head), line(head.map(() => '---')), ...rows.map(line)].join('\n'),
              actions: [{ title: 'Copy for a Spreadsheet', icon: 'table', run: () => ({ copy: [head, ...rows].map((r) => r.join('\t')).join('\n') }) }],
            }
          },
        }
      },
    },
  ],
}

export const demo = 'plan shifts'
export const tests = [
  { item: 0, then: [{ submit: { people: 'Ana, Ben\nCem', days: 4 }, shows: ['| Day | On duty |', '| Thu, Jan 15 | Ana |', '| Fri, Jan 16 | Ben |', '| Sat, Jan 17 | Cem |', '| Sun, Jan 18 | '], stores: { last: { shifts: 'On duty' } } }, { action: 'Spreadsheet', copies: /^Day\tOn duty\nThu, Jan 15\tAna\n/ }] },
  { item: 0, then: { submit: { people: 'A,B,C,D', shifts: 'Early, Late', days: 4, skip: true }, shows: ['| Thu, Jan 15 | A | B |', '| Fri, Jan 16 | C | D |', '| Mon, Jan 19 | B | C |', '| Tue, Jan 20 | D | A |'] } },
  { item: 0, then: { submit: { people: 'A,B,C', shifts: 'Early, Late', days: 4 }, shows: ['Jan 16 | C | A |', 'Jan 17 | B | C |', 'Jan 18 | A | B |'] } },
  { item: 0, then: { submit: { people: 'Ana', days: 4 }, shows: 'at least two people' } },
  { store: { last: { people: 'Ana, Ben', shifts: 'Dishes' } }, item: 0, shows: ['Ana, Ben', 'Dishes'] },
]
