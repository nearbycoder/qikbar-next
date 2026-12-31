export default {
  id: 'podcast-search',
  title: 'Podcasts',
  about: 'Search Apple Podcasts, and open a show or copy the RSS feed for your own app.',
  icon: 'mic',
  tags: ['Live'],
  items: [
    {
      title: 'Search Podcasts',
      keywords: ['rss', 'feed', 'episode', 'listen', 'show', 'itunes'],
      run: () => ({
        title: 'Apple Podcasts',
        placeholder: 'Name, person or topic',
        empty: 'Type a name or a topic',
        wait: 500,
        // Apple lets others show covers only next to its store badge, so these are left out.
        async list(query, { signal }) {
          if (!query.trim()) return []
          const res = await fetch(`https://itunes.apple.com/search?media=podcast&limit=25&term=${encodeURIComponent(query)}`, { signal })
          if (!res.ok) throw new Error('Apple Podcasts is not answering. It allows about 20 searches a minute.')
          return (await res.json()).results.map((p) => {
            const date = new Date(p.releaseDate)
            // Episodes for subscribers can have a date in the future.
            const newest = date <= Date.now() && `newest episode ${date.toLocaleDateString(undefined, { dateStyle: 'medium' })}`
            return {
              id: String(p.collectionId),
              title: p.collectionName,
              subtitle: [p.artistName, p.primaryGenreName, newest].filter(Boolean).join(', '),
              hint: `${p.trackCount} episodes`,
              href: p.collectionViewUrl,
              actions: p.feedUrl ? [{ title: 'Copy RSS Feed', icon: 'link', run: () => ({ copy: p.feedUrl }) }] : [],
            }
          })
        },
      }),
    },
  ],
}

export const demo = 'search podcasts'
export const live = 'https://itunes.apple.com/search?media=podcast&limit=1&term=history'

const show = { collectionId: 7, collectionName: 'The Rest Is History', artistName: 'Goalhanger', primaryGenreName: 'History', releaseDate: '2026-01-12T04:00:00Z', trackCount: 242, collectionViewUrl: 'https://podcasts.apple.com/us/podcast/id7', feedUrl: 'https://feeds.example/7' }
const mock = { 'https://itunes.apple.com/search?media=podcast&limit=25&term=history': { results: [show, { ...show, collectionId: 8, collectionName: 'Early', releaseDate: '2026-02-01T04:00:00Z' }] }, 'https://itunes.apple.com/': { results: [] } }
const shows = [
  ['The Rest Is History', 'Goalhanger', '2026-01-15', 780],
  ['Dan Carlin’s Hardcore History', 'Dan Carlin', '2025-12-19', 73],
  ['You’re Dead to Me', 'BBC Radio 4', '2026-01-09', 160],
  ['Revolutions', 'Mike Duncan', '2026-01-12', 390],
  ['Stuff You Missed in History Class', 'iHeartPodcasts', '2026-01-14', 2400],
].map(([collectionName, artistName, day, trackCount], collectionId) => ({ ...show, collectionId, collectionName, artistName, trackCount, releaseDate: day + 'T04:00:00Z' }))
export const tests = [
  { mock: { 'https://itunes.apple.com/': { results: shows } }, item: 0, type: 'history', preview: true, rows: 5, first: 'The Rest Is History', shows: ['Dan Carlin, History, newest episode Dec 19, 2025', '73 episodes'] },
  { mock, item: 0, rows: 0, shows: 'Type a name', then: [{ type: 'history', rows: 2, shows: ['Goalhanger, History, newest episode Jan 12, 2026', '242 episodes'], hides: '2026-02' }, { pick: 0, opens: show.collectionViewUrl }] },
  { mock, item: 0, type: 'history', action: 'RSS', copies: 'https://feeds.example/7' },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 403 }, item: 0, type: 'x', fails: 'Apple Podcasts is not answering' },
]
