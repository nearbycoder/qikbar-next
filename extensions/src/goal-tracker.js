const all = (ctx) => ctx.store.get('all') ?? []
const number = (n) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })

function save(ctx, next, title) {
  const before = all(ctx)
  const set = (list) => {
    ctx.store.set('all', list)
    ctx.render(view(ctx))
  }
  set(next)
  if (title) ctx.toast({ title, undo: () => set(before) })
  return false
}

/** What is left to do each day until the date. */
function pace({ target, now, by, unit }) {
  if (now >= target) return 'Reached'
  if (!by) return `${number(target - now)} ${unit} to go`
  const today = new Date()
  const days = Math.round((Date.parse(by) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5) + 1
  if (days < 1) return `${number(target - now)} ${unit} short, the date has passed`
  const each = (target - now) / days
  return `${each < 1 && days > 7 ? `${number(each * 7)} ${unit} a week` : `${number(each)} ${unit} a day`} for ${days} day${days > 1 ? 's' : ''}`
}

const view = (ctx) => ({
  title: 'Goals',
  placeholder: 'Find a goal',
  empty: 'No goals. Run “New Goal” to set one.',
  list: all(ctx).map((g) => {
    const share = Math.min(1, Math.max(0, g.now / g.target))
    return {
      title: g.name,
      icon: share < 1 ? 'target' : 'trophy',
      subtitle: '▰'.repeat(Math.floor(share * 10)).padEnd(10, '▱') + `  ${pace(g)}`,
      hint: `${number(g.now)} of ${number(g.target)} ${g.unit}`,
      args: [{ name: 'value', placeholder: '+1 to add, 12 to set' }],
      run(c) {
        const text = c.args.value.replace(/\s|,(?=\d{3})/g, '')
        if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(text)) throw new Error('Enter +1 to add, -1 to take away, or 12 to set the number')
        return save(c, all(c).map((x) => (x.name === g.name ? { ...x, now: +(/^\d|^\./.test(text) ? +text : x.now + +text).toFixed(6) } : x)))
      },
      actions: [{ title: 'Delete Goal', icon: 'trash', danger: true, run: (c) => save(c, all(c).filter((x) => x.name !== g.name), 'Goal deleted') }],
    }
  }),
})

export default {
  id: 'goal-tracker',
  title: 'Goal Tracker',
  about: 'Set goals with a number and a date, and see the pace you need to reach them.',
  icon: 'target',
  tags: ['Productivity'],
  items: [
    { title: 'Goals', keywords: ['goal tracker', 'progress', 'target', 'resolution'], run: view },
    {
      title: 'New Goal',
      icon: 'plus',
      keywords: ['goal tracker', 'target', 'set', 'add'],
      run: (ctx) => ({
        title: 'New Goal',
        button: 'Save Goal',
        form: [
          { name: 'name', label: 'Goal', placeholder: 'Read more', check: (v) => (all(ctx).some((g) => g.name === v) ? 'You have a goal with this name' : '') },
          { name: 'target', label: 'Target', type: 'number', placeholder: '24', check: (v) => (v > 0 ? '' : 'Enter a number above 0') },
          { name: 'unit', label: 'Unit', placeholder: 'books', optional: true },
          { name: 'now', label: 'So far', type: 'number', value: 0, optional: true },
          { name: 'by', label: 'By', type: 'date', optional: true },
        ],
        submit(goal, c) {
          c.store.set('all', [...all(c), { ...goal, now: goal.now ?? 0 }])
          return { toast: 'Goal saved' }
        },
      }),
    },
  ],
}

export const demo = 'goals'

const store = { all: [{ name: 'Read', target: 24, unit: 'books', now: 6, by: '2026-06-30' }, { name: 'Save', target: 5000, unit: '€', now: 4999.5, by: '' }] }
export const tests = [
  { item: 'Goals', rows: 0, shows: 'No goals' },
  { item: 'New', then: { submit: { name: 'Run', target: '100', unit: 'km', by: '2026-01-24' }, stores: { all: [{ name: 'Run', target: 100, unit: 'km', now: 0, by: '2026-01-24' }] }, shows: 'saved' } },
  { store, item: 'New', then: { submit: { name: 'Read', target: '0' }, shows: ['You have a goal with this name', 'above 0'] } },
  // 18 books in the 167 days from January 15 to June 30 are 0.754 a week.
  { store, item: 'Goals', rows: 2, shows: ['▰▰▱▱▱▱▱▱▱▱  0.75 books a week for 167 days', '6 of 24 books', '0.5 € to go', '4,999.5 of 5,000 €'] },
  { store, item: 'Goals', then: [{ pick: 'Read', args: { value: '+1' }, stores: { all: [{ now: 7 }, {}] } }, { pick: 'Read', args: { value: '24' }, shows: 'Reached' }, { pick: 'Read', args: { value: '-2.5' }, shows: '21.5 of 24' }] },
  { store, item: 'Goals', then: { pick: 'Read', args: { value: 'some' }, fails: 'Enter +1 to add' } },
  { store: { all: [{ name: 'Run', target: 10, unit: 'km', now: 4, by: '2026-01-15' }, { name: 'Late', target: 10, unit: 'km', now: 4, by: '2026-01-14' }] }, item: 'Goals', shows: ['6 km a day for 1 day', '6 km short'] },
  { store, item: 'Goals', action: 'Delete', rows: 1, then: { undo: true, rows: 2 } },
  {
    store: { all: [
      { name: 'Read more', target: 24, unit: 'books', now: 9, by: '2026-12-31' },
      { name: 'Run', target: 500, unit: 'km', now: 210, by: '2026-06-30' },
      { name: 'Save for Japan', target: 3000, unit: '€', now: 2450, by: '2026-04-01' },
      { name: 'Learn Spanish', target: 60, unit: 'lessons', now: 60, by: '' },
    ] },
    item: 'Goals', rows: 4, shows: ['▰▰▰▱▱▱▱▱▱▱  0.3 books a week', '2,450 of 3,000 €', 'Reached'], preview: true,
  },
]
