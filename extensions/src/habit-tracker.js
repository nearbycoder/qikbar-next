const all = (ctx) => ctx.store.get('all') ?? []
/** A day as text, some days ago, in the local calendar. */
const day = (ago) => {
  const d = new Date()
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() - ago)).toISOString().slice(0, 10)
}

/** Days in a row up to today. Today may still be open. */
function streak(days) {
  let n = +!days.includes(day(0))
  const from = n
  while (days.includes(day(n))) n++
  return n - from
}

function save(ctx, next, title) {
  const before = all(ctx)
  const set = (list) => {
    ctx.store.set('all', list)
    ctx.render(view)
  }
  set(next)
  if (title) ctx.toast({ title, undo: () => set(before) })
  return false
}

const toggle = (name, ago) => (ctx) =>
  save(ctx, all(ctx).map((h) => (h.name !== name ? h : { name, days: h.days.includes(day(ago)) ? h.days.filter((d) => d !== day(ago)) : [...h.days, day(ago)] })))

const view = {
  title: 'Habits',
  placeholder: 'Find or add a habit',
  empty: 'No habits yet. Type one to add it.',
  wait: 0,
  list(query, ctx) {
    const q = query.trim()
    const rows = all(ctx)
      .filter((h) => h.name.toLowerCase().includes(q.toLowerCase()))
      .map(({ name, days }) => {
        const n = streak(days)
        return {
          title: name,
          icon: days.includes(day(0)) ? 'check' : '○',
          subtitle: [6, 5, 4, 3, 2, 1, 0].map((i) => (days.includes(day(i)) ? '●' : '○')).join(''),
          hint: n ? `${n} day${n > 1 ? 's' : ''} in a row` : '',
          run: toggle(name, 0),
          actions: [
            { title: 'Mark Yesterday', icon: 'history', run: toggle(name, 1) },
            { title: 'Delete Habit', icon: 'trash', danger: true, run: (c) => save(c, all(c).filter((h) => h.name !== name), 'Habit deleted') },
          ],
        }
      })
    if (q && !all(ctx).some((h) => h.name === q)) rows.push({
      id: '+', title: `Add “${q}”`, icon: 'plus',
      run(c) {
        c.store.set('all', [...all(c), { name: q, days: [] }])
        c.setQuery('')
        return false
      },
    })
    return rows
  },
}

export default {
  id: 'habit-tracker',
  title: 'Habit Tracker',
  about: 'Tick off daily habits and keep your streaks. The record stays in this browser.',
  icon: 'refresh',
  tags: ['Productivity'],
  items: [{ title: 'Habit Tracker', keywords: ['habits', 'streak', 'daily', 'routine'], run: () => view }],
}

export const demo = 'habit tracker'

const store = { all: [{ name: 'Read', days: ['2026-01-10', '2026-01-12', '2026-01-13', '2026-01-14'] }, { name: 'Run', days: ['2026-01-13'] }] }
export const tests = [
  {
    store: { all: [['Read 20 minutes', 9, 10, 11, 12, 13, 14, 15], ['Walk outside', 10, 12, 13, 14, 15], ['Practice Spanish', 9, 10, 12, 13, 14], ['Water the plants', 11, 14]].map(([name, ...days]) => ({ name, days: days.map((d) => '2026-01-' + String(d).padStart(2, '0')) })) },
    item: 0,
    rows: 4,
    shows: ['7 days in a row', '○●○●●●●'],
    preview: true,
  },
  { item: 0, rows: 0, shows: 'No habits yet', then: { type: 'Stretch', pick: 'Add', rows: 1, stores: { all: [{ name: 'Stretch', days: [] }] } } },
  { store, item: 0, rows: 2, shows: ['3 days in a row', '○●○●●●○'], then: [{ pick: 'Read', shows: '4 days in a row', stores: { all: [{ days: ['2026-01-10', '2026-01-12', '2026-01-13', '2026-01-14', '2026-01-15'] }, {}] } }, { pick: 'Read', shows: '3 days in a row' }] },
  { store, item: 0, select: 'Run', hides: '1 day in a row', action: 'Mark Yesterday', shows: '2 days in a row' },
  { store, item: 0, type: 'Read', rows: 1 },
  { store, item: 0, select: 'Read', action: 'Delete', rows: 1, then: { undo: true, rows: 2 } },
  { now: '2026-01-16T03:00:00Z', tz: 'America/New_York', store, item: 0, shows: '3 days in a row', then: { pick: 'Read', stores: { all: [{ days: ['2026-01-10', '2026-01-12', '2026-01-13', '2026-01-14', '2026-01-15'] }, {}] } } },
]
