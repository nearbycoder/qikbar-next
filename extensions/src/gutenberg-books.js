const GUTENBERG = 'https://www.gutenberg.org/ebooks/'

export default {
  id: 'gutenberg-books',
  title: 'Free Classic Books',
  about: 'Find classics on Project Gutenberg to read online or download for free.',
  icon: 'book',
  tags: ['Live'],
  items: [
    {
      title: 'Search Free Classic Books',
      keywords: ['gutenberg', 'ebook', 'epub', 'kindle', 'public domain', 'read'],
      run: () => ({
        title: 'Project Gutenberg',
        placeholder: 'Title or author',
        empty: 'Type a title or an author, such as Jane Austen',
        wait: 400,
        // Open Library knows which books Project Gutenberg has, and answers browsers.
        async list(query, { signal }) {
          if (!query.trim()) return []
          const res = await fetch(`https://openlibrary.org/search.json?limit=30&fields=key,title,author_name,first_publish_year,id_project_gutenberg&q=${encodeURIComponent(query + ' id_project_gutenberg:*')}`, { signal })
          if (!res.ok) throw new Error('Open Library is not answering. Try again in a minute.')
          return (await res.json()).docs.map((b) => {
            // The oldest number is nearly always the main English edition.
            const book = GUTENBERG + Math.min(...b.id_project_gutenberg)
            const go = (title, icon, end) => ({ title, icon, run: (ctx) => ctx.go(book + end) })
            return {
              id: b.key,
              title: b.title,
              subtitle: b.author_name?.join(', '),
              icon: 'book',
              hint: b.first_publish_year && String(b.first_publish_year),
              href: book,
              actions: [go('Read Online', 'eye', '.html.images'), go('Download EPUB', 'download', '.epub3.images'), go('Open Plain Text', 'text', '.txt.utf-8')],
            }
          })
        },
      }),
    },
  ],
}

export const demo = 'free classic books'
export const live = 'https://openlibrary.org/search.json?limit=1&fields=title,id_project_gutenberg&q=alice%20id_project_gutenberg%3A*'

const mock = {
  '/&q=alice%20id_project_gutenberg%3A\\*$/': { docs: [{ key: '/works/OL138052W', title: 'Alice’s Adventures in Wonderland', author_name: ['Lewis Carroll'], first_publish_year: 1865, id_project_gutenberg: ['19002', '28885', '11'] }, { key: '/works/OL2W', title: 'Alice', id_project_gutenberg: ['99'] }] },
  'https://openlibrary.org/': { docs: [] },
}
export const tests = [
  { mock, item: 0, rows: 0, shows: 'such as Jane Austen', then: [{ type: 'alice', rows: 2, shows: ['Lewis Carroll', '1865'] }, { pick: 0, opens: 'https://www.gutenberg.org/ebooks/11' }] },
  { mock, item: 0, type: 'alice', action: 'EPUB', opens: 'https://www.gutenberg.org/ebooks/11.epub3.images' },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'x', fails: 'Open Library is not answering' },
  {
    mock: { '/&q=jane%20austen%20id_project_gutenberg%3A\\*$/': { docs: [['Pride and Prejudice', 1813, 1342], ['Emma', 1815, 158], ['Sense and Sensibility', 1811, 161], ['Persuasion', 1817, 105], ['Mansfield Park', 1814, 141]].map(([title, year, id]) => ({ key: title, title, author_name: ['Jane Austen'], first_publish_year: year, id_project_gutenberg: [`${id}`] })) } },
    item: 0, type: 'jane austen', preview: true, rows: 5, first: 'Pride and Prejudice', shows: ['Jane Austen', '1813'],
  },
]
