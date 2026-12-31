const all = (ctx) => ctx.store.get('all') ?? []

const form = (title, note, ctx) => ({
  title,
  button: 'Save Note',
  form: [{ name: 'text', label: 'Note', type: 'textarea', value: note.text, help: 'The first line is the title.', check: (v) => (v.trim() ? '' : 'Write something first') }],
  submit({ text }) {
    // The note changed last comes first.
    ctx.store.set('all', [{ id: note.id ?? Date.now(), text: text.trim() }, ...all(ctx).filter((n) => n.id !== note.id)])
    return { toast: 'Note saved' }
  },
})

const browse = (ctx) => ({
  title: 'Notes',
  placeholder: 'Search your notes',
  empty: 'No notes here. Run “New Note” to write one.',
  split: true,
  list: all(ctx).map((n) => ({
    id: String(n.id),
    title: n.text.split('\n')[0].replace(/^#+ +/, '').slice(0, 100),
    keywords: [n.text],
    icon: 'edit',
    detail: n.text,
    run: (c) => form('Edit Note', n, c),
    actions: [
      { title: 'Copy Note', icon: 'copy', run: () => ({ copy: n.text }) },
      {
        title: 'Delete Note', icon: 'trash', shortcut: 'mod+backspace', danger: true,
        run(c) {
          const before = all(c)
          const set = (list) => (c.store.set('all', list), c.render(browse(c)), false)
          c.toast({ title: 'Note deleted', undo: () => set(before) })
          return set(before.filter((x) => x.id !== n.id))
        },
      },
    ],
  })),
})

export default {
  id: 'quick-notes',
  title: 'Quick Notes',
  about: 'Write notes in the bar and find them again. They stay in this browser.',
  icon: 'edit',
  tags: ['Productivity'],
  items: [
    { title: 'Quick Notes', keywords: ['search', 'memo'], run: browse },
    { title: 'New Note', icon: 'plus', keywords: ['write', 'add', 'memo'], run: (ctx) => form('New Note', { text: ctx.selection }, ctx) },
  ],
}

export const demo = 'quick notes'

const store = { all: [{ id: 2, text: '# Trip\nBook the **train**' }, { id: 1, text: 'Wifi code 1234' }] }
const notes = ['# Lisbon in May\n\n- [x] Book the train\n- [ ] Find a room near **Alfama**\n- [ ] Ask about surf lessons', 'Gift ideas\nA good pan, or concert tickets', 'Standup\nThe search fix ships on Thursday', 'Books to read'].map((text, i) => ({ id: 9 - i, text }))
export const tests = [
  { store: { all: notes }, item: 'Quick', preview: true, rows: 4, first: 'Lisbon in May', shows: '- [x] Book the train' },
  { item: 'Quick', rows: 0, shows: 'No notes here' },
  { item: 'New Note', then: { submit: { text: ' Milk\nand eggs ' }, shows: 'Note saved', stores: { all: [{ id: 1768478400000, text: 'Milk\nand eggs' }] } } },
  { selection: 'Quoted text', item: 'New Note', shows: 'Quoted text' },
  { item: 'New Note', then: { submit: { text: ' ' }, shows: 'Write something first', stores: { all: undefined } } },
  { store, item: 'Quick', rows: 2, first: 'Trip', shows: ['Book the **train**'], then: { type: 'train', rows: 1 } },
  { store, item: 'Quick', select: 'Wifi', action: 'Copy Note', copies: 'Wifi code 1234' },
  { store, item: 'Quick', pick: 'Wifi', then: { submit: { text: 'Wifi code 9' }, stores: { all: [{ id: 1, text: 'Wifi code 9' }, { id: 2 }] } } },
  { store, item: 'Quick', select: 'Trip', action: 'Delete Note', rows: 1, stores: { all: [{ id: 1 }] }, then: { undo: true, rows: 2 } },
]
