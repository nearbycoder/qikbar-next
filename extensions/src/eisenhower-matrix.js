const BOXES = ['Do first', 'Schedule', 'Delegate', 'Drop']
const WHY = ['urgent and important', 'important, not urgent', 'urgent, not important', 'neither']
const ICONS = ['fire', 'calendar', 'users', 'trash']
const all = (ctx) => ctx.store.get('all') ?? []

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

const view = {
  title: 'Eisenhower Matrix',
  placeholder: 'Find or add a task',
  empty: 'No tasks. Type one, then choose how urgent and important it is.',
  wait: 0,
  list(query, ctx) {
    const q = query.trim().slice(0, 200)
    const tasks = BOXES.flatMap((box, i) =>
      all(ctx).filter((t) => t.box === i && t.text.toLowerCase().includes(q.toLowerCase())).map(({ text }) => ({
        id: text,
        title: text,
        icon: ICONS[i],
        section: `${box}: ${WHY[i]}`,
        run: (c) => save(c, all(c).filter((t) => t.text !== text), `Done: ${text}`),
        actions: BOXES.map((to, k) => ({ title: `Move to ${to}`, icon: ICONS[k], run: (c) => save(c, all(c).map((t) => (t.text === text ? { text, box: k } : t))) })).filter((_, k) => k !== i),
      })),
    )
    if (!q || all(ctx).some((t) => t.text === q)) return tasks
    return [...tasks, ...BOXES.map((box, i) => ({
      id: '+' + i, title: `${box}: ${WHY[i]}`, section: `Add “${q}” to`, icon: ICONS[i],
      run(c) {
        c.store.set('all', [...all(c), { text: q, box: i }])
        c.setQuery('')
        return false
      },
    }))]
  },
}

export default {
  id: 'eisenhower-matrix',
  title: 'Eisenhower Matrix',
  about: 'Sort tasks by urgent and important, and do the right one first.',
  icon: 'grid',
  tags: ['Productivity'],
  items: [{ title: 'Eisenhower Matrix', keywords: ['priorities', 'urgent', 'important', 'tasks', 'prioritize'], run: () => view }],
}

export const demo = 'eisenhower matrix'

const store = { all: [{ text: 'Read paper', box: 1 }, { text: 'Fix outage', box: 0 }] }
export const tests = [
  { item: 0, rows: 0, shows: 'No tasks', then: { type: 'Plan trip', pick: 'Schedule', rows: 1, stores: { all: [{ text: 'Plan trip', box: 1 }] }, shows: 'Schedule: important, not urgent' } },
  { store, item: 0, rows: 2, first: 'Fix outage', then: [{ enter: true, rows: 1, shows: 'Done: Fix outage' }, { undo: true, rows: 2 }] },
  { store, item: 0, select: 'Read', action: 'Move to Delegate', stores: { all: [{ text: 'Read paper', box: 2 }, { box: 0 }] }, shows: 'Delegate: urgent, not important' },
  { store, item: 0, type: 'Fix outage', rows: 1 },
  {
    store: { all: [{ text: 'Send the tax form', box: 0 }, { text: 'Call the landlord back', box: 0 }, { text: 'Plan the summer trip', box: 1 }, { text: 'Book a dentist appointment', box: 1 }, { text: 'Order printer paper', box: 2 }, { text: 'Sort old photos', box: 3 }] },
    item: 0, rows: 6, first: 'Send the tax form', preview: true,
  },
]
