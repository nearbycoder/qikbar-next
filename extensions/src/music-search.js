export default {
  id: 'music-search',
  title: 'Music Search',
  about: 'Find songs in the Apple Music catalog and copy artist and title.',
  icon: 'music',
  tags: ['Live'],
  items: [
    {
      title: 'Search Songs',
      keywords: ['music', 'artist', 'album', 'track', 'itunes', 'apple music'],
      run: () => ({
        title: 'Songs on Apple Music',
        placeholder: 'Song or artist',
        empty: 'Type a song or an artist',
        wait: 500,
        // Apple lets others show covers and previews only next to its store badge, so these are left out.
        async list(query, { signal }) {
          if (!query.trim()) return []
          const res = await fetch(`https://itunes.apple.com/search?media=music&entity=song&limit=25&term=${encodeURIComponent(query)}`, { signal })
          if (!res.ok) throw new Error('The Apple Music catalog is not answering. It allows about 20 searches a minute.')
          return (await res.json()).results.map((s) => ({
            id: String(s.trackId),
            title: s.trackName,
            subtitle: `${s.artistName}, ${s.collectionName}`,
            hint: [s.releaseDate?.slice(0, 4), s.trackTimeMillis && `${Math.floor(s.trackTimeMillis / 6e4)}:${String(Math.floor(s.trackTimeMillis / 1e3) % 60).padStart(2, '0')}`].filter(Boolean).join(', '),
            href: s.trackViewUrl,
            actions: [{ title: 'Copy Artist and Title', icon: 'copy', run: () => ({ copy: `${s.artistName} – ${s.trackName}` }) }],
          }))
        },
      }),
    },
  ],
}

export const demo = 'search songs'
export const live = 'https://itunes.apple.com/search?media=music&entity=song&limit=1&term=blue'

const song = { trackId: 1, trackName: 'Blue Train', artistName: 'John Coltrane', collectionName: 'Blue Train', releaseDate: '1958-01-01T12:00:00Z', trackTimeMillis: 643128, trackViewUrl: 'https://music.apple.com/us/album/1' }
const mock = { 'https://itunes.apple.com/search?media=music&entity=song&limit=25&term=blue%20train': { results: [song, { ...song, trackId: 2, trackName: 'Blue', trackTimeMillis: undefined }] }, 'https://itunes.apple.com/': { results: [] } }
const coltrane = [
  song,
  { ...song, trackId: 3, trackName: 'Giant Steps', collectionName: 'Giant Steps', releaseDate: '1960-01-01T12:00:00Z', trackTimeMillis: 283000 },
  { ...song, trackId: 4, trackName: 'Naima', collectionName: 'Giant Steps', releaseDate: '1960-01-01T12:00:00Z', trackTimeMillis: 261000 },
  { ...song, trackId: 5, trackName: 'My Favorite Things', collectionName: 'My Favorite Things', releaseDate: '1961-03-01T12:00:00Z', trackTimeMillis: 821000 },
  { ...song, trackId: 6, trackName: 'In a Sentimental Mood', artistName: 'Duke Ellington & John Coltrane', collectionName: 'Duke Ellington & John Coltrane', releaseDate: '1963-02-01T12:00:00Z', trackTimeMillis: 254000 },
]
export const tests = [
  {
    mock, item: 0, rows: 0, shows: 'Type a song',
    then: [
      { type: 'blue train', rows: 2, first: 'Blue Train', shows: ['John Coltrane, Blue Train', '1958, 10:43'] },
      { pick: 0, opens: 'https://music.apple.com/us/album/1' },
    ],
  },
  { mock, item: 0, type: 'blue train', action: 'Copy Artist', copies: 'John Coltrane – Blue Train' },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 403 }, item: 0, type: 'x', fails: 'about 20 searches a minute' },
  { mock: { 'https://itunes.apple.com/': { results: coltrane } }, item: 0, type: 'john coltrane', rows: 5, first: 'Blue Train', shows: '1960, 4:43', preview: true },
]
