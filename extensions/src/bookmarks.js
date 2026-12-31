const all = (ctx) => ctx.store.get('all') ?? []
const web = (url) => URL.canParse(url) && /^https?:/.test(url)

const row = (b) => ({
  id: b.url,
  title: b.title,
  subtitle: b.url.replace(/^https?:\/\/(www\.)?/, ''),
  icon: 'bookmark',
  href: b.url,
  keywords: b.tags,
  hint: b.tags.join(', '),
})

function remove(ctx, rows) {
  const before = all(ctx)
  ctx.store.set('all', before.filter((b) => !rows.some((r) => r.id === b.url)))
  ctx.render(browse(ctx))
  ctx.toast({
    title: rows.length > 1 ? `${rows.length} bookmarks deleted` : 'Bookmark deleted',
    undo() {
      ctx.store.set('all', before)
      ctx.render(browse(ctx))
    },
  })
  return false
}

const browse = (ctx) => ({
  title: 'Bookmarks',
  placeholder: 'Find a bookmark',
  empty: 'No bookmarks. Run “Bookmark This Page” to add one.',
  multi: true,
  list: all(ctx).map(row),
  actions: [
    { title: 'Copy Link', icon: 'link', run: (_, item) => ({ copy: item.href }), many: (items) => ({ copy: items.map((i) => i.href).join('\n') }) },
    { title: 'Delete', icon: 'trash', shortcut: 'mod+backspace', danger: true, run: (c, item) => remove(c, [item]), many: (items, c) => remove(c, items) },
  ],
})

export default {
  id: 'bookmarks',
  title: 'Bookmarks',
  about: 'Save links with tags and find them from the bar. They stay in this browser.',
  icon: 'bookmark',
  tags: ['Productivity'],
  items: [
    { title: 'Bookmarks', keywords: ['links', 'saved', 'favorites'], run: browse },
    {
      title: 'Bookmark This Page',
      icon: 'plus',
      keywords: ['save', 'add', 'link', 'favorite'],
      run: () => ({
        title: 'New Bookmark',
        button: 'Save Bookmark',
        form: [
          { name: 'title', label: 'Title', value: document.title },
          { name: 'url', label: 'Link', type: 'url', value: location.href, check: (v) => (web(v) ? '' : 'Start the link with https://') },
          { name: 'tags', label: 'Tags', placeholder: 'design, reading', help: 'Separate tags with commas.', optional: true },
        ],
        submit({ title, url, tags }, ctx) {
          const saved = { title, url, tags: tags.split(',').map((t) => t.trim()).filter(Boolean) }
          ctx.store.set('all', [saved, ...all(ctx).filter((b) => b.url !== url)])
          return { toast: 'Bookmark saved' }
        },
      }),
    },
  ],
  sources: [
    {
      title: 'Bookmarks',
      min: 2,
      limit: 5,
      wait: 0,
      search(query, ctx) {
        const words = query.toLowerCase().split(/\s+/)
        return all(ctx).map(row).filter((r) => words.every((w) => `${r.title} ${r.subtitle} ${r.hint}`.toLowerCase().includes(w)))
      },
    },
  ],
}

export const demo = 'bookmark'

const store = { all: [{ title: 'MDN', url: 'https://developer.mozilla.org/', tags: ['docs', 'web'] }, { title: 'Zig', url: 'https://ziglang.org/', tags: [] }] }
const saved = {
  all: [
    { title: 'Can I Use', url: 'https://caniuse.com/', tags: ['web', 'css'] },
    { title: 'MDN Web Docs', url: 'https://developer.mozilla.org/', tags: ['web', 'docs'] },
    { title: 'Excalidraw', url: 'https://excalidraw.com/', tags: ['drawing'] },
    { title: 'Project Gutenberg', url: 'https://www.gutenberg.org/', tags: ['books', 'reading'] },
    { title: 'OpenStreetMap', url: 'https://www.openstreetmap.org/', tags: ['maps'] },
  ],
}
export const tests = [
  { item: 'Bookmarks', rows: 0, shows: 'No bookmarks' },
  { store, item: 'Bookmarks', rows: 2, shows: ['developer.mozilla.org', 'docs, web'], then: { pick: 'Zig', opens: 'https://ziglang.org/' } },
  { store, item: 'Bookmarks', select: 'Zig', action: 'Delete', rows: 1, stores: { all: [{ title: 'MDN' }] }, shows: 'Bookmark deleted', then: { undo: true, rows: 2 } },
  { store, item: 'Bookmarks', mark: ['MDN', 'Zig'], action: 'Delete', rows: 0, stores: { all: [] }, shows: '2 bookmarks deleted' },
  { store, item: 'Bookmarks', mark: ['MDN', 'Zig'], action: 'Copy Link', copies: 'https://developer.mozilla.org/\nhttps://ziglang.org/' },
  {
    html: '<title>Hello</title>',
    before: ({ document }) => void (document.title = 'Hello'),
    item: 'Bookmark This Page',
    shows: ['Hello', 'https://site.example/page'],
    then: { submit: { tags: 'a, b,' }, stores: { all: [{ title: 'Hello', url: 'https://site.example/page', tags: ['a', 'b'] }] }, shows: 'Bookmark saved' },
  },
  { item: 'Bookmark This Page', then: { submit: { title: 'x', url: 'ftp://x.example' }, shows: 'Start the link with https://', stores: { all: undefined } } },
  { store, query: 'web moz', rows: 1, first: 'MDN' },
  { store, query: 'nothing like it', rows: 0 },
  { store: saved, item: 'Bookmarks', rows: 5, first: 'Can I Use', preview: true },
]
