const QUERY = /^(?:synonyms? (?:for|of)|another word for) ([a-z][a-z' -]*)$/i
const TYPES = { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb' }

async function ask(params, word, signal) {
  const res = await fetch(`https://api.datamuse.com/words?md=p&max=60&${params}=${encodeURIComponent(word)}`, { signal })
  if (!res.ok) throw new Error('Datamuse is not answering. Try again in a minute.')
  return res.json()
}

const view = (query = '') => ({
  title: 'Synonyms',
  placeholder: 'English word',
  empty: 'Type an English word, such as happy',
  query,
  wait: 300,
  async list(query, { signal }) {
    const word = query.trim()
    if (!word) return []
    const all = await Promise.all(['rel_syn', 'rel_ant', 'ml'].map((p) => ask(p, word, signal)))
    const seen = new Set()
    // The third list has near misses too, so it only adds what the others lack.
    return all.flatMap((words, i) =>
      words.filter((w) => !seen.has(w.word) && seen.add(w.word)).map((w) => ({
        id: w.word,
        section: ['Synonyms', 'Opposites', 'Related words'][i],
        title: w.word,
        hint: w.tags?.map((t) => TYPES[t]).filter(Boolean).join(', '),
        icon: 'text',
        copy: w.word,
        actions: [{ title: 'Find Its Synonyms', icon: 'search', run: (ctx) => (ctx.setQuery(w.word), false) }],
      })),
    )
  },
})

export default {
  id: 'synonyms',
  title: 'Synonyms',
  about: 'Find another word for something, its opposites and related words.',
  icon: 'convert',
  tags: ['Language'],
  items: [{ title: 'Find Synonyms', keywords: ['thesaurus', 'antonyms', 'opposite', 'similar', 'another word'], run: () => view() }],
  sources: [
    {
      match: QUERY,
      top: true,
      search(query) {
        const word = query.match(QUERY)[1]
        return [{ id: 'synonyms', title: `Synonyms for “${word}”`, icon: 'convert', run: () => view(word) }]
      },
    },
  ],
}

export const demo = 'another word for happy'
export const live = 'https://api.datamuse.com/words?md=p&max=1&rel_syn=happy'

const url = (p) => `https://api.datamuse.com/words?md=p&max=60&${p}=`
const mock = {
  [url('rel_syn') + 'happy']: [{ word: 'blissful', tags: ['adj'] }, { word: 'glad', tags: ['adj', 'prop', 'n'] }],
  [url('rel_ant') + 'happy']: [{ word: 'sad' }],
  [url('ml') + 'happy']: [{ word: 'glad', tags: ['adj'] }, { word: 'cheerful', tags: ['syn', 'adj'] }],
  'https://api.datamuse.com/': [],
}
const brave = {
  [url('rel_syn') + 'brave']: ['audacious', 'bold', 'courageous', 'fearless'].map((word) => ({ word, tags: ['adj'] })),
  [url('rel_ant') + 'brave']: ['timid', 'cowardly'].map((word) => ({ word, tags: ['adj'] })),
  'https://api.datamuse.com/': [],
}
export const tests = [
  { mock, item: 0, rows: 0, shows: 'Type an English word', then: [{ type: 'happy', rows: 4, first: 'blissful', shows: ['Synonyms', 'Opposites', 'Related words', 'adjective, noun'] }, { pick: 'glad', copies: 'glad' }] },
  { mock, item: 0, type: 'happy', action: 'Find Its', rows: 0, closed: false },
  { mock, query: 'synonym for happy', first: 'Synonyms for “happy”', then: { pick: 0, rows: 4 } },
  { query: 'another word', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'x', fails: 'Datamuse is not answering' },
  { mock: brave, item: 0, type: 'brave', first: 'audacious', shows: ['Opposites', 'timid', 'fearless'], preview: true },
]
