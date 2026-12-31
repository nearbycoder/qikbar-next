const all = (ctx) => ctx.store.get('decks') ?? {}
/** Days until a card comes back, by how often in a row it was known. */
const WAIT = [0, 1, 3, 7, 16, 35, 90]
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5)
const due = (cards) => cards.filter((c) => c.due <= today())

function save(ctx, name, cards) {
  const decks = all(ctx)
  if (cards) decks[name] = cards
  else delete decks[name]
  ctx.store.set('decks', decks)
}

const form = (ctx, name = '', cards = []) => ({
  title: name || 'New Deck',
  button: 'Save Deck',
  form: [
    { name: 'name', label: 'Name', value: name, placeholder: 'Spanish', check: (v) => (v !== name && all(ctx)[v] ? 'You have a deck with this name' : '') },
    { name: 'text', label: 'Cards', type: 'textarea', value: cards.map((c) => `${c.front} = ${c.back}`).join('\n'), placeholder: 'el perro = the dog', help: 'One per line: question = answer', check: (v) => (/^\s*\S.*? = .*\S/m.test(v) ? '' : 'Write at least one card, such as: el perro = the dog') },
  ],
  submit(values) {
    const next = values.text.split('\n').map((l) => l.trim().split(/\s+=\s+/)).filter((l) => l[1]).map(([front, ...back]) => {
      const old = cards.find((c) => c.front === front)
      return { front, back: back.join(' = '), known: old?.known ?? 0, due: old?.due ?? 0 }
    })
    if (name !== values.name) save(ctx, name)
    save(ctx, values.name, next)
    return { toast: `${next.length} card${next.length > 1 ? 's' : ''} saved` }
  },
})

/** One card: the question, then the answer and two choices. */
function card(name, queue, open) {
  const [c, ...rest] = queue
  if (!c) return { title: name, detail: '## All done for today\n\nCards you know come back after 1, 3, 7, 16, 35 and 90 days.' }
  const answer = (title, icon, known) => ({
    title,
    icon,
    detail: `## ${c.front}\n\n---\n\n## ${c.back}`,
    run(ctx) {
      save(ctx, name, all(ctx)[name].map((x) => (x.front === c.front ? { ...x, known, due: c.due > today() && known ? c.due : today() + WAIT[known] } : x)))
      // A card that was not known comes again at the end.
      ctx.render(card(name, known ? rest : [...rest, { ...c, known }]))
      return false
    },
  })
  return {
    title: `${name}: ${queue.length} left`,
    split: true,
    list: open
      ? [answer('I knew it', 'check', c.due > today() ? c.known : Math.min(c.known + 1, 6)), answer('Not yet', 'x', 0)]
      : [{ title: 'Show the answer', icon: 'eye', detail: `## ${c.front}`, run: (ctx) => (ctx.render(card(name, queue, true)), false) }],
  }
}

export default {
  id: 'flashcards',
  title: 'Flashcards',
  about: 'Learn with cards that come back after 1, 3, 7 and more days, once you know them.',
  icon: 'school',
  tags: ['Productivity'],
  items: [
    {
      title: 'Study Flashcards',
      keywords: ['learn', 'cards', 'deck', 'memorize', 'spaced repetition', 'vocabulary'],
      run: (ctx) => ({
        title: 'Flashcards',
        placeholder: 'Find a deck',
        empty: 'No decks. Run “New Flashcard Deck” to write one.',
        list: Object.entries(all(ctx)).map(([name, cards]) => ({
          title: name,
          icon: 'layers',
          subtitle: `${cards.length} card${cards.length > 1 ? 's' : ''}`,
          hint: `${due(cards).length} due`,
          run: () => card(name, due(cards)),
          actions: [
            { title: 'Study All Cards', icon: 'refresh', run: () => card(name, cards) },
            { title: 'Edit Deck', icon: 'edit', run: (c) => form(c, name, cards) },
            {
              title: 'Delete Deck', icon: 'trash', danger: true,
              async run(c) {
                if (!(await c.confirm({ title: `Delete ${name}?`, message: 'The cards and your progress will be gone.', yes: 'Delete', danger: true }))) return false
                save(c, name)
                return { toast: 'Deck deleted' }
              },
            },
          ],
        })),
      }),
    },
    { title: 'New Flashcard Deck', icon: 'plus', keywords: ['cards', 'add', 'learn', 'vocabulary'], run: (ctx) => form(ctx) },
  ],
}

export const demo = 'study flashcards'

// January 15, 2026 is day 20468 since 1970.
const cards = [{ front: 'uno', back: 'one', known: 2, due: 20468 }, { front: 'dos', back: 'two', known: 0, due: 0 }, { front: 'tres', back: 'three', known: 3, due: 20470 }]
const store = { decks: { Spanish: cards } }
export const tests = [
  { item: 'Study', rows: 0, shows: 'No decks' },
  { item: 'New', then: { submit: { name: 'Math', text: '2 + 2 = 4\nnonsense\na = b = c' }, shows: '2 cards saved', stores: { decks: { Math: [{ front: '2 + 2', back: '4', known: 0, due: 0 }, { front: 'a', back: 'b = c', known: 0, due: 0 }] } } } },
  { item: 'New', then: { submit: { name: 'x', text: 'one two' }, shows: 'at least one card' } },
  { store, item: 'New', then: { submit: { name: 'Spanish', text: 'a = b' }, shows: 'You have a deck with this name', stores: { decks: { Spanish: [{}, {}, {}] } } } },
  {
    store,
    item: 'Study',
    shows: ['3 cards', '2 due'],
    then: [
      { enter: true, shows: ['## uno', '2 left'], hides: 'one' },
      { enter: true, shows: '## one' },
      { pick: 'I knew it', shows: '## dos', stores: { decks: { Spanish: [{ front: 'uno', known: 3, due: 20475 }, {}, {}] } } },
      { enter: true },
      { pick: 'Not yet', shows: ['## dos', '1 left'], stores: { decks: { Spanish: [{}, { front: 'dos', known: 0, due: 20468 }, {}] } } },
      { enter: true },
      { pick: 'I knew it', shows: 'All done for today', stores: { decks: { Spanish: [{}, { known: 1, due: 20469 }, {}] } } },
    ],
  },
  { store, item: 'Study', action: 'Edit', shows: 'uno = one', then: { submit: { name: 'ES', text: 'uno = 1\ncuatro = four' }, stores: { decks: { Spanish: undefined, ES: [{ front: 'uno', back: '1', known: 2, due: 20468 }, { front: 'cuatro', known: 0 }] } } } },
  // Practice before a card is due does not count as knowing it for longer.
  { store: { decks: { Spanish: cards.slice(2) } }, item: 'Study', action: 'Study All', then: [{ enter: true }, { pick: 'I knew it', shows: 'All done', stores: { decks: { Spanish: [{ known: 3, due: 20470 }] } } }] },
  { store, item: 'Study', action: 'Study All', shows: '3 left' },
  { store, item: 'Study', action: 'Delete', shows: 'progress will be gone', check: ({ store }) => !store.decks.Spanish },
  { store, confirm: false, item: 'Study', action: 'Delete', stores: { decks: { Spanish: [{}, {}, {}] } } },
  {
    store: { decks: { Spanish: ['la biblioteca = the library', 'el desayuno = breakfast', 'la lluvia = the rain'].map((c) => ({ front: c.split(' = ')[0], back: c.split(' = ')[1], known: 0, due: 0 })) } },
    item: 'Study',
    then: [{ enter: true, shows: '3 left' }, { enter: true, rows: 2, shows: ['## la biblioteca', '## the library'], preview: true }],
  },
]
