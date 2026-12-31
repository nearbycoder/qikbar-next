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

const view = (ctx) => ({
  title: 'Reading List',
  placeholder: 'Find a saved page',
  empty: 'Nothing to read. Run “Read This Page Later” on a page to save it.',
  list: [false, true].flatMap((read) =>
    all(ctx)
      .filter((p) => !!p.read === read)
      .map(({ url, title }) => {
        const mark = (c, now) => all(c).map((p) => (p.url === url ? { ...p, read: now } : p))
        return {
          id: url,
          title,
          subtitle: url.replace(/^https?:\/\/(www\.)?/, ''),
          icon: read ? 'check' : 'book',
          section: read ? 'Read' : 'To read',
          href: url,
          // Opening a page counts as reading it.
          run(c) {
            c.store.set('all', mark(c, true))
            c.go(url)
          },
          actions: [
            { title: read ? 'Mark as Unread' : 'Mark as Read', icon: 'check', run: (c) => save(c, mark(c, !read)) },
            { title: 'Remove', icon: 'trash', shortcut: 'mod+backspace', danger: true, run: (c) => save(c, all(c).filter((p) => p.url !== url), 'Page removed') },
          ],
        }
      }),
  ),
})

export default {
  id: 'reading-list',
  title: 'Reading List',
  about: 'Save pages for later and see which you have read. The list stays in this browser.',
  icon: 'book',
  tags: ['Productivity'],
  items: [
    { title: 'Reading List', keywords: ['read later', 'articles', 'unread'], run: view },
    {
      title: 'Read This Page Later',
      icon: 'plus',
      keywords: ['save', 'add', 'reading list'],
      run(ctx) {
        const url = location.href
        ctx.store.set('all', [{ url, title: document.title.trim().slice(0, 200) || url }, ...all(ctx).filter((p) => p.url !== url)])
        return { toast: 'Saved to the reading list' }
      },
    },
  ],
}

export const demo = 'reading list'

const store = { all: [{ url: 'https://www.a.example/x', title: 'Old one', read: true }, { url: 'https://b.example/', title: 'New one' }] }
export const tests = [
  { item: 'Reading', rows: 0, shows: 'Nothing to read' },
  { before: ({ document }) => void (document.title = 'Long read'), item: 'Read This', shows: 'Saved', stores: { all: [{ url: 'https://site.example/page', title: 'Long read' }] } },
  { url: 'https://b.example/', store, item: 'Read This', stores: { all: [{ url: 'https://b.example/', title: 'https://b.example/' }, { title: 'Old one' }] } },
  { store, item: 'Reading', rows: 2, first: 'New one', shows: 'a.example/x', then: { enter: true, opens: 'https://b.example/', stores: { all: [{ read: true }, { read: true }] } } },
  { store, item: 'Reading', select: 'Old', action: 'Unread', stores: { all: [{ read: false }, {}] } },
  { store, item: 'Reading', select: 'Old', action: 'Remove', rows: 1, then: { undo: true, rows: 2 } },
  {
    store: {
      all: [
        { url: 'https://en.wikipedia.org/wiki/Aurora', title: 'Aurora - Wikipedia' },
        { url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout', title: 'CSS grid layout - MDN' },
        { url: 'https://www.gutenberg.org/ebooks/1342', title: 'Pride and Prejudice by Jane Austen' },
        { url: 'https://science.nasa.gov/moon/', title: 'Earth’s Moon - NASA Science', read: true },
        { url: 'https://www.rfc-editor.org/rfc/rfc9110', title: 'RFC 9110: HTTP Semantics', read: true },
      ],
    },
    item: 'Reading',
    rows: 5,
    first: 'Aurora - Wikipedia',
    preview: true,
  },
]
