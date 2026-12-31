const all = (ctx) => ctx.store.get('all') ?? []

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

const form = (list, ctx) => ({
  title: list ? 'Edit Checklist' : 'New Checklist',
  button: 'Save Checklist',
  form: [
    { name: 'name', label: 'Name', value: list?.name, placeholder: 'Release', check: (v) => (v !== list?.name && all(ctx).some((l) => l.name === v) ? 'There is a checklist with this name' : '') },
    { name: 'steps', label: 'Steps', type: 'textarea', value: (list?.steps ?? []).map((s) => s.text).join('\n'), help: 'One per line.', check: (v) => (v.trim() ? '' : 'Write at least one step') },
  ],
  submit({ name, steps }) {
    // Steps that were there keep their tick.
    const next = { name, steps: [...new Set(steps.split('\n').map((t) => t.trim()).filter(Boolean))].map((text) => ({ text, done: !!list?.steps.find((s) => s.text === text)?.done })) }
    ctx.store.set('all', list ? all(ctx).map((l) => (l.name === list.name ? next : l)) : [...all(ctx), next])
    return { toast: 'Checklist saved' }
  },
})

const view = (ctx) => ({
  title: 'Checklists',
  placeholder: 'Find a step or a checklist',
  empty: 'No checklists. Run “New Checklist” to write one.',
  list: all(ctx).flatMap((list) => {
    const change = (steps) => (c) => save(c, all(c).map((l) => (l.name === list.name ? { ...l, steps: l.steps.map(steps) } : l)))
    const left = list.steps.filter((s) => !s.done).length
    return list.steps.map(({ text, done }) => ({
      // The section changes with every tick, and the selected row should stay.
      id: `${list.name}: ${text}`,
      title: text,
      icon: done ? 'check' : '○',
      section: `${list.name}: ${left ? `${left} of ${list.steps.length} left` : 'all done'}`,
      keywords: [list.name],
      run: change((s) => (s.text === text ? { text, done: !done } : s)),
      actions: [
        { title: 'Start Over', icon: 'refresh', run: change((s) => ({ text: s.text, done: false })) },
        { title: 'Edit Checklist', icon: 'edit', run: (c) => form(list, c) },
        { title: 'Copy as Markdown', icon: 'copy', run: () => ({ copy: `## ${list.name}\n\n${list.steps.map((s) => `- [${s.done ? 'x' : ' '}] ${s.text}`).join('\n')}` }) },
        { title: 'Delete Checklist', icon: 'trash', danger: true, run: (c) => save(c, all(c).filter((l) => l.name !== list.name), 'Checklist deleted') },
      ],
    }))
  }),
})

export default {
  id: 'checklists',
  title: 'Checklists',
  about: 'Keep checklists you use again and again, such as a release or packing list.',
  icon: 'list',
  tags: ['Productivity'],
  items: [
    { title: 'Checklists', keywords: ['routine', 'steps', 'procedure', 'packing'], run: view },
    { title: 'New Checklist', icon: 'plus', keywords: ['add', 'routine', 'steps'], run: (ctx) => form(undefined, ctx) },
  ],
}

export const demo = 'checklists'

const store = { all: [{ name: 'Release', steps: [{ text: 'Test', done: true }, { text: 'Tag', done: false }] }, { name: 'Trip', steps: [{ text: 'Passport', done: false }] }] }
const real = {
  all: [
    { name: 'Release', steps: [{ text: 'Run all tests', done: true }, { text: 'Update the changelog', done: true }, { text: 'Tag the version', done: false }] },
    { name: 'Weekend trip', steps: [{ text: 'Passport', done: true }, { text: 'Phone charger', done: false }, { text: 'Water the plants', done: false }] },
  ],
}
export const tests = [
  { item: 'Checklists', rows: 0, shows: 'No checklists' },
  { item: 'New', then: { submit: { name: 'Trip', steps: 'Passport\n\n Keys \nKeys' }, stores: { all: [{ name: 'Trip', steps: [{ text: 'Passport', done: false }, { text: 'Keys', done: false }] }] }, shows: 'saved' } },
  { store, item: 'New', then: { submit: { name: 'Trip', steps: ' ' }, shows: ['There is a checklist with this name', 'at least one step'] } },
  { store, item: 'Checklists', rows: 3, shows: ['Release: 1 of 2 left', 'Trip: 1 of 1 left'], then: [{ pick: 'Tag', shows: 'Release: all done' }, { select: 'Tag', action: 'Start Over', shows: 'Release: 2 of 2 left' }, { type: 'trip', rows: 1 }] },
  { store, item: 'Checklists', check: ({ rows }) => new Set(rows.map((r) => r.id)).size === 3 && rows[1].id === 'Release: Tag', pick: 'Tag', then: { check: ({ rows }) => rows[1].id === 'Release: Tag' } },
  { store, item: 'Checklists', action: 'Edit', shows: 'Test\nTag', then: { submit: { steps: 'Test\nShip' }, stores: { all: [{ steps: [{ text: 'Test', done: true }, { text: 'Ship', done: false }] }, { name: 'Trip' }] } } },
  { store, item: 'Checklists', action: 'Markdown', copies: '## Release\n\n- [x] Test\n- [ ] Tag' },
  { store, item: 'Checklists', action: 'Delete', rows: 1, then: { undo: true, rows: 3 } },
  { store: real, item: 'Checklists', rows: 6, shows: 'Release: 1 of 3 left', preview: true },
]
