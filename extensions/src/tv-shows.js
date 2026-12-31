const text = (html) => new DOMParser().parseFromString(html ?? '', 'text/html').body.textContent.trim()

async function get(path, signal) {
  const res = await fetch('https://api.tvmaze.com/' + path, { signal })
  if (!res.ok) throw new Error('TVmaze is not answering. Try again in a minute.')
  return res.json()
}

async function about(id) {
  const s = await get(`shows/${id}?embed=nextepisode`)
  const next = s._embedded?.nextepisode
  const day = (date) => new Date(date).toLocaleDateString(undefined, { dateStyle: 'medium' })
  const facts = {
    'Next episode': next && `${day(next.airstamp)}, season ${next.season}${next.number ? ` episode ${next.number}` : ''}`,
    Status: s.status,
    On: (s.network ?? s.webChannel)?.name,
    Ran: s.premiered && `${s.premiered.slice(0, 4)} to ${s.ended?.slice(0, 4) ?? 'now'}`,
    Genres: s.genres.join(', '),
    Rating: s.rating.average && `${s.rating.average} of 10`,
  }
  return `# ${s.name}\n\n${Object.entries(facts).filter((f) => f[1]).map(([k, v]) => `- **${k}:** ${v}`).join('\n')}\n\n${text(s.summary)}${s.image ? `\n\n![](${s.image.medium})` : ''}`
}

export default {
  id: 'tv-shows',
  title: 'TV Shows',
  about: 'Find a series and see when the next episode airs, from TVmaze.',
  icon: 'video',
  tags: ['Live'],
  items: [
    {
      title: 'Search TV Shows',
      keywords: ['series', 'episode', 'season', 'television', 'tvmaze', 'streaming'],
      run: () => ({
        title: 'TVmaze',
        placeholder: 'Name of a series',
        empty: 'Type the name of a series',
        split: true,
        wait: 300,
        list: async (query, { signal }) =>
          query.trim()
            ? (await get(`search/shows?q=${encodeURIComponent(query)}`, signal)).map(({ show: s }) => ({
                id: String(s.id),
                title: s.name,
                subtitle: (s.network ?? s.webChannel)?.name,
                icon: 'video',
                hint: s.premiered?.slice(0, 4),
                href: s.url,
                detail: () => about(s.id),
                actions: s.externals?.imdb ? [{ title: 'Open on IMDb', icon: 'external', run: (ctx) => ctx.go(`https://www.imdb.com/title/${s.externals.imdb}/`) }] : [],
              }))
            : [],
      }),
    },
  ],
}

export const demo = 'search tv shows'
export const live = 'https://api.tvmaze.com/search/shows?q=dark'
export const net = ['api.tvmaze.com', 'static.tvmaze.com']

const dark = { id: 17861, url: 'https://www.tvmaze.com/shows/17861/dark', name: 'Dark', genres: ['Drama', 'Mystery'], status: 'Ended', premiered: '2017-12-01', ended: '2020-06-27', rating: { average: 8.2 }, network: null, webChannel: { name: 'Netflix' }, externals: { imdb: 'tt5753856' }, image: { medium: 'https://static.tvmaze.com/d.jpg' }, summary: '<p>A <b>family</b> saga.</p>' }
const mock = {
  'https://api.tvmaze.com/search/shows?q=dark': [{ show: dark }, { show: { id: 2, name: 'Dark Noon', url: 'https://www.tvmaze.com/shows/2/x', premiered: null } }],
  'https://api.tvmaze.com/search/shows': [],
  'https://api.tvmaze.com/shows/17861?embed=nextepisode': dark,
  'https://api.tvmaze.com/shows/2?embed=nextepisode': { name: 'Dark Noon', genres: [], status: 'Running', rating: {}, premiered: '2025-01-01', summary: null, _embedded: { nextepisode: { season: 2, number: 3, airstamp: '2026-02-01T20:00:00+00:00' } } },
}
const winds = {
  'https://api.tvmaze.com/search/shows?q=dark': [['Dark Winds', 'AMC', '2022'], ['Dark', 'Netflix', '2017'], ['Dark Matter', 'Apple TV', '2024'], ['His Dark Materials', 'BBC One', '2019'], ['Dark Angel', 'FOX', '2000']].map(([name, network, year], i) => ({ show: { id: 90 + i, url: `https://www.tvmaze.com/shows/${90 + i}/x`, name, network: { name: network }, premiered: year + '-01-01' } })),
  'https://api.tvmaze.com/shows/90?': { name: 'Dark Winds', genres: ['Drama', 'Crime', 'Mystery'], status: 'Running', rating: { average: 7.7 }, network: { name: 'AMC' }, premiered: '2022-06-12', summary: '<p>Two Navajo police officers investigate crimes in the Southwest of the 1970s.</p>', _embedded: { nextepisode: { season: 4, number: 1, airstamp: '2026-02-15T20:00:00Z' } } },
}
export const tests = [
  { mock: winds, item: 0, type: 'dark', preview: true, rows: 5, first: 'Dark Winds', shows: ['AMC', '**Next episode:** Feb 15, 2026, season 4 episode 1', 'Navajo'] },
  {
    mock, item: 0, rows: 0, shows: 'Type the name',
    then: [
      { type: 'dark', rows: 2, shows: ['2017', '**On:** Netflix', '**Ran:** 2017 to 2020', '8.2 of 10', 'A family saga.\n\n![](https://static.tvmaze.com/d.jpg)'], hides: 'Next episode' },
      { select: 'Dark Noon', shows: ['**Next episode:** Feb 1, 2026, season 2 episode 3', '2025 to now'], hides: 'Rating' },
      { pick: 'Dark', opens: dark.url },
    ],
  },
  { mock, item: 0, type: 'dark', action: 'IMDb', opens: 'https://www.imdb.com/title/tt5753856/' },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 429 }, item: 0, type: 'x', fails: 'TVmaze is not answering' },
]
