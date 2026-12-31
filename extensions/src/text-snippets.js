const all = (ctx) => ctx.store.get('all') ?? []
const fill = (text) =>
  text.replace(/\{(date|time)\}/g, (_, what) => (what === 'date' ? new Date().toLocaleDateString(undefined, { dateStyle: 'long' }) : new Date().toLocaleTimeString(undefined, { timeStyle: 'short' })))

const form = (ctx, snippet) => ({
  title: snippet ? 'Edit Snippet' : 'New Snippet',
  button: 'Save Snippet',
  form: [
    { name: 'name', label: 'Name', value: snippet?.name, placeholder: 'Signature', check: (v) => (v !== snippet?.name && all(ctx).some((s) => s.name === v) ? 'You have a snippet with this name' : '') },
    { name: 'text', label: 'Text', type: 'textarea', value: snippet?.text ?? ctx.selection, help: '{date} and {time} become the current ones.' },
  ],
  submit({ name, text }) {
    ctx.store.set('all', [...all(ctx).filter((s) => s.name !== snippet?.name), { name, text }].sort((a, b) => a.name.localeCompare(b.name)))
    return { toast: 'Snippet saved' }
  },
})

const view = (ctx) => ({
  title: 'Snippets',
  placeholder: 'Find a snippet',
  empty: 'No snippets. Run “New Snippet” to save one.',
  list: all(ctx).map((s) => ({
    id: s.name,
    title: s.name,
    subtitle: s.text.slice(0, 99),
    keywords: [s.text],
    icon: 'text',
    run: () => ({ copy: fill(s.text) }),
    actions: [
      { title: 'Edit Snippet', icon: 'edit', run: (c) => form(c, s) },
      {
        title: 'Delete Snippet', icon: 'trash', shortcut: 'mod+backspace', danger: true,
        run(c) {
          const before = all(c)
          const set = (list) => (c.store.set('all', list), c.render(view(c)), false)
          c.toast({ title: 'Snippet deleted', undo: () => set(before) })
          return set(before.filter((x) => x.name !== s.name))
        },
      },
    ],
  })),
})

export default {
  id: 'text-snippets',
  title: 'Text Snippets',
  about: 'Save texts you type often and copy them by name, in this browser.',
  icon: 'text',
  tags: ['Productivity'],
  items: [
    { title: 'Text Snippets', keywords: ['canned replies', 'signature'], run: view },
    { title: 'New Snippet', icon: 'plus', keywords: ['save', 'add'], run: (ctx) => form(ctx) },
  ],
}

export const demo = 'text snippets'

const store = { all: [{ name: 'Address', text: 'Main St 1\nSpringfield' }, { name: 'Sign-off', text: 'Best,\nAnn, {date} {time}' }] }
const replies = [
  ['Bug report thanks', 'Thank you for the report. We can see the problem and will write again when it is fixed.'],
  ['Meeting link', 'Here is the link for our call: https://meet.example/weekly'],
  ['Office address', '12 Harbor Street, Springfield'],
  ['Refund', 'Your refund is on its way. It takes three to five days to arrive.'],
  ['Sign-off', 'Best wishes,\nThe support team, {date}'],
].map(([name, text]) => ({ name, text }))
export const tests = [
  { store: { all: replies }, item: 'Text', rows: 5, shows: 'Your refund is on its way', then: { pick: 0, preview: true, copies: /^Thank you for the report/ } },
  { item: 'Text', rows: 0, shows: 'No snippets' },
  { selection: 'Hello there', item: 'New', then: { submit: { name: 'Greeting' }, stores: { all: [{ name: 'Greeting', text: 'Hello there' }] } } },
  { item: 'New', then: { submit: { name: 'x' }, shows: 'Text: Required' } },
  { store, item: 'New', then: { submit: { name: 'Address', text: 'x' }, shows: 'You have a snippet with this name', stores: { all: [{ text: 'Main St 1\nSpringfield' }, {}] } } },
  { store, item: 'Text', rows: 2, shows: 'Main St 1\nSpringfield', then: { pick: 'Sign-off', copies: 'Best,\nAnn, January 15, 2026 12:00 PM' } },
  { store, item: 'Text', action: 'Edit', then: { submit: { name: 'Home', text: 'x' }, stores: { all: [{ name: 'Home', text: 'x' }, { name: 'Sign-off' }] } } },
  { store, item: 'Text', action: 'Delete', rows: 1, then: { undo: true, rows: 2 } },
]
