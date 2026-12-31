export default {
  id: 'space-news',
  title: 'Space News',
  about: 'News about rockets, missions and astronomy from many sites, newest first.',
  icon: 'rocket',
  tags: ['Live'],
  items: [
    {
      title: 'Read Space News',
      keywords: ['nasa', 'spacex', 'launch', 'astronomy', 'spaceflight', 'esa'],
      run: () => ({
        title: 'Space News',
        placeholder: 'Search all articles',
        empty: 'No articles found',
        split: true,
        wait: 400,
        async list(query, { signal }) {
          const res = await fetch(`https://api.spaceflightnewsapi.net/v4/articles/?limit=30&search=${encodeURIComponent(query.trim())}`, { signal })
          if (!res.ok) throw new Error('Spaceflight News is not answering. Try again in a minute.')
          return (await res.json()).results.map((a) => ({
            id: String(a.id),
            title: a.title,
            subtitle: a.news_site,
            icon: 'news',
            hint: new Date(a.published_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            href: a.url,
            detail: `# ${a.title}\n\n${a.news_site}, ${new Date(a.published_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}\n\n${a.summary}`,
            actions: [{ title: 'Copy Link', icon: 'link', run: () => ({ copy: a.url }) }],
          }))
        },
      }),
    },
  ],
}

export const demo = 'space news'
export const live = 'https://api.spaceflightnewsapi.net/v4/articles/?limit=1'

const article = { id: 1, title: 'Artemis rolls out', news_site: 'NASA', published_at: '2025-12-31T15:38:20Z', url: 'https://www.nasa.gov/artemis', summary: 'A rocket is seen.' }
const mock = {
  'https://api.spaceflightnewsapi.net/v4/articles/?limit=30&search=mars%20rover': { results: [{ ...article, id: 2, title: 'Mars' }] },
  'https://api.spaceflightnewsapi.net/v4/articles/?limit=30&search=zzz': { results: [] },
  'https://api.spaceflightnewsapi.net/v4/articles/?limit=30&search=': { results: [article, { ...article, id: 2, title: 'Mars' }] },
}
export const tests = [
  {
    mock: {
      'https://api.spaceflightnewsapi.net/': {
        results: [
          { ...article, id: 1, url: 'https://orbitdaily.example/1', title: 'Artemis II crew rehearses launch day', news_site: 'Orbit Daily', published_at: '2026-01-14T15:38:20Z', summary: 'The four astronauts put on their suits and practiced the hours before liftoff. The mission will fly around the Moon and back.' },
          { ...article, id: 2, url: 'https://deepfield.example/2', title: 'Webb looks at the air of a rocky planet', news_site: 'Deep Field', published_at: '2026-01-14T10:05:00Z' },
          { ...article, id: 3, url: 'https://launchlog.example/3', title: 'Reusable rocket lands for the 30th time', news_site: 'Launch Log', published_at: '2026-01-13T18:20:00Z' },
          { ...article, id: 4, url: 'https://nightsky.example/4', title: 'New camera will watch for asteroids', news_site: 'Night Sky Weekly', published_at: '2026-01-12T09:00:00Z' },
        ],
      },
    },
    item: 0,
    rows: 4,
    first: 'Artemis II crew rehearses launch day',
    shows: 'around the Moon',
    preview: true,
  },
  { mock, item: 0, rows: 2, shows: ['NASA, Dec 31, 2025, 3:38 PM', 'A rocket is seen.'], then: [{ type: 'mars rover', rows: 1, first: 'Mars' }, { pick: 0, opens: article.url }] },
  { mock, item: 0, action: 'Copy Link', copies: article.url },
  { mock, item: 0, type: 'zzz', rows: 0, shows: 'No articles found' },
  { mock: { 'https:': 500 }, item: 0, fails: 'Spaceflight News is not answering' },
]
