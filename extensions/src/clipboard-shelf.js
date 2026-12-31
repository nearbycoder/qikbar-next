const all = (ctx) => ctx.store.get('all') ?? []

async function add(ctx) {
  const text = ctx.selection || (await navigator.clipboard.readText().catch(() => {
    throw new Error('The browser did not allow it. Select the text on the page instead.')
  }))
  if (!text.trim()) throw new Error('The clipboard has no text')
  // The newest comes first, each text once, 50 at most.
  ctx.store.set('all', [text, ...all(ctx).filter((t) => t !== text)].slice(0, 50))
  return { toast: 'Added to the shelf' }
}

function remove(ctx, items) {
  const before = all(ctx)
  const set = (list) => {
    ctx.store.set('all', list)
    ctx.render(view(ctx))
  }
  set(before.filter((t) => !items.some((i) => i.id === t)))
  ctx.toast({ title: 'Removed from the shelf', undo: () => set(before) })
  return false
}

const view = (ctx) => ({
  title: 'Clipboard Shelf',
  placeholder: 'Find a piece of text',
  empty: 'Nothing here. Copy some text, then run “Add to Clipboard Shelf”.',
  multi: true,
  split: true,
  list: all(ctx).map((text) => ({
    id: text,
    title: text.trim().replace(/\s+/g, ' ').slice(0, 100),
    keywords: [text],
    icon: 'copy',
    // A long fence, so text with Markdown code in it stays whole.
    detail: '``````\n' + text + '\n``````',
    copy: text,
  })),
  actions: [
    { title: 'Copy Together', icon: 'layers', run: (_, item) => ({ copy: item.id }), many: (items) => ({ copy: items.map((i) => i.id).join('\n') }) },
    { title: 'Remove', icon: 'trash', shortcut: 'mod+backspace', danger: true, run: (c, item) => remove(c, [item]), many: (items, c) => remove(c, items) },
  ],
})

export default {
  id: 'clipboard-shelf',
  title: 'Clipboard Shelf',
  about: 'Put copied or selected text aside, and copy it again later. It stays in this browser.',
  icon: 'layers',
  tags: ['Productivity'],
  items: [
    { title: 'Clipboard Shelf', keywords: ['clipboard history', 'copied', 'paste'], run: view },
    { title: 'Add to Clipboard Shelf', icon: 'plus', keywords: ['save clipboard', 'keep', 'selection'], run: add },
  ],
}

export const demo = 'clipboard shelf'

const store = { all: ['first line\nsecond', 'https://example.com'] }
export const tests = [
  { item: 'Clipboard Shelf', rows: 0, shows: 'Nothing here' },
  { store, clipboard: 'https://example.com', item: 'Add', shows: 'Added', stores: { all: ['https://example.com', 'first line\nsecond'] } },
  { selection: 'picked', clipboard: 'copied', item: 'Add', stores: { all: ['picked'] } },
  { clipboard: ' ', item: 'Add', fails: 'has no text' },
  { before: ({ window }) => void (window.navigator.clipboard.readText = async () => { throw new Error('NotAllowed') }), item: 'Add', fails: 'did not allow it' },
  { store, item: 'Clipboard Shelf', rows: 2, first: 'first line second', then: { enter: true, copies: 'first line\nsecond' } },
  { store, item: 'Clipboard Shelf', mark: [0, 1], action: 'Copy Together', copies: 'first line\nsecond\nhttps://example.com' },
  { store, item: 'Clipboard Shelf', action: 'Remove', rows: 1, then: { undo: true, rows: 2 } },
  {
    store: { all: ['npm create vite@latest my-app\ncd my-app\nnpm install\nnpm run dev', 'https://developer.mozilla.org/en-US/docs/Web/CSS', 'Thanks for the quick reply. Tuesday at 10 works for me.', '#22d3ee'] },
    item: 'Clipboard Shelf', rows: 4, first: 'npm create vite@latest my-app cd my-app npm install npm run dev', preview: true,
  },
]
