const QUERY = /^(?:todo|to-do)[: ]\s*(\S.*)$/i
const all = (ctx) => ctx.store.get('all') ?? []

function add(ctx, text) {
  if (!text.trim()) throw new Error('Type what to do')
  ctx.store.set('all', [...all(ctx), { id: Date.now(), text: text.trim() }])
  return { toast: 'To-do added' }
}

/** Save and show the list again, with a way back when something is gone. */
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
  title: 'To-Dos',
  placeholder: 'Find or add a to-do',
  empty: 'Nothing to do. Type something to add it.',
  wait: 0,
  list(query, ctx) {
    const q = query.trim()
    const rows = [false, true].flatMap((done) =>
      all(ctx)
        .filter((t) => !!t.done === done && t.text.toLowerCase().includes(q.toLowerCase()))
        .map((t) => ({
          id: String(t.id),
          title: t.text,
          icon: done ? 'check' : '○',
          section: done ? 'Done' : 'To do',
          run: (c) => save(c, all(c).map((x) => (x.id === t.id ? { ...x, done: !done } : x))),
          actions: [
            { title: 'Delete', icon: 'trash', shortcut: 'mod+backspace', danger: true, run: (c) => save(c, all(c).filter((x) => x.id !== t.id), 'To-do deleted') },
            ...(all(ctx).some((x) => x.done) ? [{ title: 'Delete Finished', icon: 'trash', run: (c) => save(c, all(c).filter((x) => !x.done), 'To-dos deleted') }] : []),
          ],
        })),
    )
    if (q) rows.push({
      id: 'add', title: `Add “${q}”`, icon: 'plus',
      run(c) {
        add(c, q)
        c.setQuery('')
        return false
      },
    })
    return rows
  },
}

export default {
  id: 'todo-list',
  title: 'To-Do List',
  about: 'Add to-dos from the bar and tick them off. They stay in this browser.',
  icon: 'check',
  tags: ['Productivity'],
  items: [
    { title: 'To-Do List', keywords: ['todo', 'tasks'], run: () => view },
    { title: 'Add To-Do', icon: 'plus', keywords: ['todo', 'task'], args: [{ name: 'text', placeholder: 'What to do' }], run: (ctx) => add(ctx, ctx.args.text) },
  ],
  sources: [
    {
      match: QUERY,
      top: true,
      search(query) {
        const [, text] = query.match(QUERY)
        return [{ id: 'add', title: `Add to-do: ${text}`, icon: 'plus', run: (ctx) => add(ctx, text) }]
      },
    },
  ],
}

export const demo = 'todo buy milk'

const store = { all: [{ id: 1, text: 'Call Ann' }, { id: 2, text: 'Water plants' }, { id: 3, text: 'Pay rent', done: true }] }
export const tests = [
  { item: 'To-Do List', rows: 0, shows: 'Nothing to do' },
  { item: 'Add', args: { text: ' Buy milk ' }, shows: 'To-do added', stores: { all: [{ id: 1768478400000, text: 'Buy milk' }] } },
  { item: 'Add', args: { text: ' ' }, fails: 'Type what to do' },
  { query: 'todo buy milk', first: 'Add to-do: buy milk', then: { pick: 0, stores: { all: [{ text: 'buy milk' }] } } },
  { query: 'todo', rows: 0 },
  { query: 'todos of last week', rows: 0 },
  { store, item: 'To-Do List', rows: 3, pick: 'Call Ann', stores: { all: [{ id: 1, done: true }, { id: 2 }, { id: 3 }] }, first: 'Water plants', then: { pick: 'Pay rent', stores: { all: [{ done: true }, {}, { done: false }] } } },
  { store, item: 'To-Do List', type: 'plant', rows: 2, then: { pick: 'Add', rows: 4, stores: { all: [{}, {}, {}, { text: 'plant' }] } } },
  { store, item: 'To-Do List', select: 'Call', action: 'Delete', rows: 2, shows: 'To-do deleted', then: { undo: true, rows: 3 } },
  { store, item: 'To-Do List', action: 'Delete Finished', rows: 2, hides: 'Pay rent' },
  { store: { all: ['Buy milk', 'Call the dentist', 'Book train tickets', 'Water the plants', 'Pay rent'].map((text, i) => ({ id: i + 1, text, done: i > 3 })) }, item: 'To-Do List', rows: 5, first: 'Buy milk', shows: 'Done', preview: true },
]
