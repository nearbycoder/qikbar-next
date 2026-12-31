export default {
  id: 'open-library',
  title: 'Books',
  about: 'Search millions of books by title, author or ISBN on Open Library.',
  icon: 'book',
  tags: ['Live'],
  items: [
    {
      title: 'Search Books',
      keywords: ['author', 'isbn', 'novel', 'open library', 'read'],
      run: () => ({
        title: 'Open Library',
        placeholder: 'Title, author or ISBN',
        empty: 'Type a title, an author or an ISBN',
        wait: 400,
        async list(query, { signal }) {
          if (!query.trim()) return []
          const res = await fetch(`https://openlibrary.org/search.json?limit=20&fields=key,title,author_name,first_publish_year,cover_i,edition_count,ebook_access&q=${encodeURIComponent(query)}`, { signal })
          if (!res.ok) throw new Error('Open Library is not answering. Try again in a minute.')
          return (await res.json()).docs.map((b) => {
            const authors = b.author_name?.slice(0, 3).join(', ') ?? 'Unknown author'
            const href = 'https://openlibrary.org' + b.key
            return {
              id: b.key,
              title: b.title,
              subtitle: `${authors}${b.ebook_access === 'public' ? ', free to read' : b.ebook_access === 'borrowable' ? ', can be borrowed' : ''}`,
              icon: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-S.jpg` : 'book',
              hint: b.first_publish_year && String(b.first_publish_year),
              href,
              actions: [
                { title: 'Copy Title and Author', icon: 'copy', run: () => ({ copy: `${b.title}, ${authors}${b.first_publish_year ? ` (${b.first_publish_year})` : ''}` }) },
                { title: 'Copy Link', icon: 'link', run: () => ({ copy: href }) },
              ],
            }
          })
        },
      }),
    },
  ],
}

export const demo = 'search books'
export const live = 'https://openlibrary.org/search.json?limit=1&fields=key,title&q=dune'

const mock = {
  '/^https://openlibrary.org/search.json.+&q=dune$/': {
    docs: [
      { key: '/works/OL893414W', title: 'Dune', author_name: ['Frank Herbert'], first_publish_year: 1965, cover_i: 11481354, ebook_access: 'borrowable' },
      { key: '/works/OL1W', title: 'Dunes', ebook_access: 'public' },
    ],
  },
  '/&q=jane%20austen$/': {
    docs: [['Pride and Prejudice', 1813], ['Sense and Sensibility', 1811], ['Emma', 1815], ['Mansfield Park', 1814], ['Northanger Abbey', 1817]].map(([title, first_publish_year]) => ({ key: '/works/' + title, title, author_name: ['Jane Austen'], first_publish_year, ebook_access: 'public' })),
  },
  'https://openlibrary.org/': { docs: [] },
}
export const tests = [
  { mock, item: 0, rows: 0, shows: 'an ISBN', then: [{ type: 'dune', rows: 2, first: 'Dune', shows: ['Frank Herbert, can be borrowed', '1965', 'Unknown author, free to read'] }, { pick: 0, opens: 'https://openlibrary.org/works/OL893414W' }] },
  { mock, item: 0, type: 'dune', action: 'Title and Author', copies: 'Dune, Frank Herbert (1965)' },
  { mock, item: 0, type: 'dune', select: 1, action: 'Title and Author', copies: 'Dunes, Unknown author' },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 503 }, item: 0, type: 'x', fails: 'Open Library is not answering' },
  { mock, item: 0, type: 'jane austen', rows: 5, first: 'Pride and Prejudice', shows: 'Jane Austen, free to read', then: { action: 'Title and Author', copies: 'Pride and Prejudice, Jane Austen (1813)', preview: true } },
]
