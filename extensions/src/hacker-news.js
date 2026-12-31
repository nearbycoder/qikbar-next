const API = 'https://hn.algolia.com/api/v1/search?hitsPerPage=30&'

const ago = (seconds) => {
  const units = [['day', 86400], ['hour', 3600], ['minute', 60]]
  const [unit, size] = units.find(([, s]) => seconds >= s) ?? units[2]
  return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'short' }).format(-Math.floor(seconds / size), unit)
}

export default {
  id: 'hacker-news',
  title: 'Hacker News',
  about: 'Read the front page of Hacker News, or search every story.',
  icon: 'news',
  tags: ['Live'],
  items: [
    {
      title: 'Hacker News',
      keywords: ['hn', 'tech', 'startup', 'ycombinator', 'stories'],
      run: () => ({
        title: 'Hacker News',
        placeholder: 'Search all stories',
        empty: 'No stories found',
        wait: 250,
        async list(query, { signal }) {
          const q = query.trim()
          const res = await fetch(API + (q ? `tags=story&query=${encodeURIComponent(q)}` : 'tags=front_page'), { signal })
          if (!res.ok) throw new Error('Hacker News search is not answering. Try again in a minute.')
          return (await res.json()).hits.map((s) => {
            const comments = `https://news.ycombinator.com/item?id=${s.objectID}`
            const href = /^https?:/.test(s.url) ? s.url : comments
            return {
              id: s.objectID,
              title: s.title,
              subtitle: `${new URL(href).hostname.replace('www.', '')}, ${ago(Date.now() / 1000 - s.created_at_i)}, ${s.num_comments ?? 0} comments`,
              icon: 'news',
              hint: `${s.points ?? 0}`,
              href,
              actions: [
                { title: 'Open Comments', icon: 'chat', run: (ctx) => ctx.go(comments) },
                { title: 'Copy Link', icon: 'link', run: () => ({ copy: href }) },
              ],
            }
          })
        },
      }),
    },
  ],
}

export const demo = 'hacker news'
export const live = API + 'tags=front_page'

const hit = { objectID: '7', title: 'Show HN: Qikbar', url: 'https://www.qikbar.com/', points: 321, num_comments: 45, created_at_i: 1768471200 }
const front = [
  ['51130763', 'Tell HN: Happy New Year', null, 631, 232, 1798711400],
  ['51133629', 'Niri 26.12 Released', 'https://lwn.net/Articles/1117144/', 155, 73, 1798729122],
  ['51129845', 'Show HN: Picgrep – ripgrep for images', 'https://github.com/sunmodza/picgrep', 195, 39, 1798703734],
  ['51135159', 'Nimony 6.0.0 – The final evolution of Nim', 'https://nimony.org/version_6_0_0.html', 120, 31, 1798735185],
  ['51103500', 'Researcher Used an iPhone Camera and AI to Reconstruct Sound from a Vinyl Record', 'https://petapixel.com/', 110, 84, 1798551198],
].map(([objectID, title, url, points, num_comments, created_at_i]) => ({ objectID, title, url, points, num_comments, created_at_i }))
export const tests = [
  {
    mock: { 'https://hn.algolia.com/api/v1/search?hitsPerPage=30&tags=front_page': { hits: [hit, { objectID: '8', title: 'Ask HN: Why?', created_at_i: 1768478000 }] } },
    item: 0,
    rows: 2,
    shows: ['qikbar.com, 2 hr. ago, 45 comments', '321', 'news.ycombinator.com, 6 min. ago, 0 comments'],
    then: { pick: 0, opens: 'https://www.qikbar.com/' },
  },
  {
    mock: { 'https://hn.algolia.com/api/v1/search?hitsPerPage=30&tags=story&query=rust': { hits: [hit] }, 'https:': { hits: [] } },
    item: 0,
    type: 'rust',
    action: 'Open Comments',
    opens: 'https://news.ycombinator.com/item?id=7',
  },
  { mock: { 'https:': 500 }, item: 0, fails: 'not answering' },
  { now: '2026-12-31T18:00:00Z', mock: { 'https:': { hits: front } }, item: 0, rows: 5, first: 'Tell HN: Happy New Year', shows: 'lwn.net, 3 hr. ago, 73 comments', preview: true },
]
