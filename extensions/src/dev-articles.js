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
  { mock, item: 0, rows: 2, shows: ['Ada, Dec 25, 8 min, css webdev', '♥ 72'], then: [{ type: 'Web Dev', rows: 1 }, { pick: 0, opens: article.url }] },
  { mock, item: 0, action: 'Copy Link', copies: article.url },
  { mock, item: 0, type: 'zzz', rows: 0, shows: 'No articles with that tag' },
  { mock: { 'https:': 429 }, item: 0, fails: 'DEV is not answering' },
]
