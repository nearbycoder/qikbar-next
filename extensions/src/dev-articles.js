export default {
  id: 'dev-articles',
  title: 'DEV Articles',
  about: 'Read what the DEV community liked this month, for any tag.',
  icon: 'news',
  tags: ['Live'],
  items: [
    {
      title: 'Browse DEV Articles',
      keywords: ['dev.to', 'blog', 'tutorial', 'programming', 'posts'],
      run: () => ({
        title: 'Top of the month on DEV',
        placeholder: 'Tag, such as css or react',
        empty: 'No articles with that tag this month',
        wait: 400,
        async list(query, { signal }) {
          // Tags have no spaces or signs: "Web Dev" is webdev.
          const tag = query.toLowerCase().replace(/[^\p{L}\d]/gu, '')
          const res = await fetch(`https://dev.to/api/articles?per_page=30&top=30&tag=${encodeURIComponent(tag)}`, { signal })
          if (!res.ok) throw new Error('DEV is not answering. Try again in a minute.')
          return (await res.json()).map((a) => ({
            id: String(a.id),
            title: a.title,
            subtitle: `${a.user.name}, ${a.readable_publish_date}, ${a.reading_time_minutes} min, ${a.tag_list.join(' ')}`,
            icon: 'news',
            hint: `♥ ${a.positive_reactions_count}`,
            href: a.url,
            actions: [{ title: 'Copy Link', icon: 'link', run: () => ({ copy: a.url }) }],
          }))
        },
      }),
    },
  ],
}

export const demo = 'dev articles'
export const live = 'https://dev.to/api/articles?per_page=1&top=30&tag=css'

const article = { id: 5, title: 'CSS units explained', user: { name: 'Ada' }, readable_publish_date: 'Dec 25', reading_time_minutes: 8, tag_list: ['css', 'webdev'], positive_reactions_count: 72, url: 'https://dev.to/ada/css-units' }
const mock = {
  'https://dev.to/api/articles?per_page=30&top=30&tag=webdev': [article],
  'https://dev.to/api/articles?per_page=30&top=30&tag=zzz': [],
  'https://dev.to/api/articles?per_page=30&top=30&tag=': [article, { ...article, id: 6 }],
}
export const tests = [
  {
    mock: {
      'https://dev.to/': [
        { ...article, id: 1, title: 'What CSS grid can do now', user: { name: 'Maya' }, readable_publish_date: 'Jan 12', reading_time_minutes: 6, tag_list: ['css', 'webdev'], positive_reactions_count: 412 },
        { ...article, id: 2, title: 'Ten Git commands I use every day', user: { name: 'Tom' }, readable_publish_date: 'Jan 9', reading_time_minutes: 4, tag_list: ['git', 'beginners'], positive_reactions_count: 356 },
        { ...article, id: 3, title: 'Faster React lists without a library', user: { name: 'Lena' }, readable_publish_date: 'Jan 7', reading_time_minutes: 9, tag_list: ['react', 'performance'], positive_reactions_count: 287 },
        { ...article, id: 4, title: 'How I test small Node.js tools', user: { name: 'Sam' }, readable_publish_date: 'Dec 29', reading_time_minutes: 7, tag_list: ['node', 'testing'], positive_reactions_count: 194 },
      ],
    },
    item: 0,
    rows: 4,
    shows: 'Maya, Jan 12, 6 min, css webdev',
    preview: true,
  },
  { mock, item: 0, rows: 2, shows: ['Ada, Dec 25, 8 min, css webdev', '♥ 72'], then: [{ type: 'Web Dev', rows: 1 }, { pick: 0, opens: article.url }] },
  { mock, item: 0, action: 'Copy Link', copies: article.url },
  { mock, item: 0, type: 'zzz', rows: 0, shows: 'No articles with that tag' },
  { mock: { 'https:': 429 }, item: 0, fails: 'DEV is not answering' },
]
