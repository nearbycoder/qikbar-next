const QUERY = /^(?:rhymes? (?:with|for)|what rhymes with) ([a-z][a-z' -]*?)\??$/i

async function ask(relation, word, signal) {
  const res = await fetch(`https://api.datamuse.com/words?md=s&max=100&${relation}=${encodeURIComponent(word)}`, { signal })
  if (!res.ok) throw new Error('Datamuse is not answering. Try again in a minute.')
  return res.json()
}

const view = (query = '') => ({
  title: 'Rhymes',
  placeholder: 'English word',
  empty: 'No rhymes here. Type an English word, such as light',
  query,
  wait: 300,
  async list(query, { signal }) {
    const word = query.trim()
    if (!word) return []
    const [full, near] = await Promise.all(['rel_rhy', 'rel_nry'].map((r) => ask(r, word, signal)))
    const row = (section) => (w) => ({ id: w.word, section, title: w.word, icon: 'music', copy: w.word })
    // Short words first: they are the easiest to fit into a line.
    return [
      ...full.sort((a, b) => a.numSyllables - b.numSyllables).map((w) => row(w.numSyllables > 1 ? `${w.numSyllables} syllables` : '1 syllable')(w)),
      ...near.filter((w) => !full.some((f) => f.word === w.word)).slice(0, 40).map(row('Almost rhymes')),
    ]
  },
})

export default {
  id: 'rhymes',
  title: 'Rhymes',
  about: 'Find words that rhyme, sorted by syllables, and near rhymes.',
  icon: 'music',
  tags: ['Language'],
  items: [{ title: 'Find Rhymes', keywords: ['rhyming', 'poem', 'lyrics', 'song', 'rap', 'verse'], run: () => view() }],
  sources: [
    {
      match: QUERY,
      top: true,
      search(query) {
        const word = query.match(QUERY)[1]
        return [{ id: 'rhymes', title: `Rhymes with “${word}”`, icon: 'music', run: () => view(word) }]
      },
    },
  ],
}

export const demo = 'rhymes with light'
export const live = 'https://api.datamuse.com/words?md=s&max=1&rel_rhy=light'

const url = (r) => `https://api.datamuse.com/words?md=s&max=100&${r}=`
const mock = {
  [url('rel_rhy') + 'light']: [{ word: 'insight', numSyllables: 2 }, { word: 'night', numSyllables: 1 }],
  [url('rel_nry') + 'light']: [{ word: 'life', numSyllables: 1 }],
  'https://api.datamuse.com/': [],
}
const light = {
  [url('rel_rhy') + 'light']: [['bright', 1], ['night', 1], ['flight', 1], ['delight', 2], ['tonight', 2], ['midnight', 2]].map(([word, numSyllables]) => ({ word, numSyllables })),
  'https://api.datamuse.com/': [],
}
export const tests = [
  { mock: light, item: 0, type: 'light', preview: true, rows: 6, first: 'bright', shows: ['2 syllables', 'delight'] },
  { mock, item: 0, rows: 0, then: [{ type: 'light', rows: 3, first: 'night', shows: ['1 syllable', '2 syllables', 'Almost rhymes'] }, { pick: 'insight', copies: 'insight' }] },
  { mock, query: 'what rhymes with light?', first: 'Rhymes with “light”', then: { pick: 0, rows: 3 } },
  { mock, item: 0, type: 'zzz', rows: 0, shows: 'No rhymes here' },
  { query: 'rhymes', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'x', fails: 'Datamuse is not answering' },
]
