const QUERY = /^(?:define|definition of|meaning of|what does(?=.* mean\??$)) ([a-z][a-z' -]*?)(?: mean)?\??$/i

async function define(word, signal) {
  const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { signal })
  if (res.status === 404) throw new Error(`No English definition of “${word}”. Check the spelling.`)
  if (!res.ok) throw new Error('The dictionary is not answering. Try again in a minute.')
  const entries = await res.json()
  const meanings = entries.flatMap((e) => e.meanings)
  const sounds = entries.flatMap((e) => e.phonetics)
  const audio = sounds.find((p) => p.audio)?.audio
  const words = (title, key) => {
    const all = [...new Set(meanings.flatMap((m) => m[key]))]
    return all.length ? `\n\n**${title}:** ${all.join(', ')}` : ''
  }
  return {
    title: entries[0].word,
    detail: `# ${entries[0].word}\n\n${sounds.find((p) => p.text)?.text ?? ''}\n\n${meanings
      .map((m) => `## ${m.partOfSpeech}\n\n${m.definitions.slice(0, 6).map((d, i) => `${i + 1}. ${d.definition}${d.example ? `\n   *${d.example}*` : ''}`).join('\n')}`)
      .join('\n\n')}${words('Synonyms', 'synonyms')}${words('Antonyms', 'antonyms')}`,
    copy: `${entries[0].word}: ${meanings[0].definitions[0].definition}`,
    actions: audio && [{ title: 'Hear It', icon: 'volume', run: () => (new Audio(audio).play(), false) }],
  }
}

export default {
  id: 'dictionary',
  title: 'English Dictionary',
  about: 'Definitions, examples and pronunciation of English words.',
  icon: 'book',
  tags: ['Language'],
  items: [
    {
      title: 'Define a Word',
      keywords: ['meaning', 'definition', 'pronunciation'],
      args: [{ name: 'word', placeholder: 'English word' }],
      run: ({ args, signal }) => define(args.word.trim(), signal),
    },
  ],
  sources: [
    {
      match: QUERY,
      top: true,
      search(query) {
        const word = query.match(QUERY)[1]
        return [{ id: 'define', title: `Define “${word}”`, icon: 'book', run: (ctx) => define(word, ctx.signal) }]
      },
    },
  ],
}

export const demo = 'define serene'
export const live = 'https://api.dictionaryapi.dev/api/v2/entries/en/serene'
export const net = ['api.dictionaryapi.dev']

const entry = {
  word: 'serene',
  phonetics: [{ audio: '' }, { text: '/səˈɹiːn/', audio: 'https://api.dictionaryapi.dev/media/serene-us.mp3' }],
  meanings: [
    { partOfSpeech: 'adjective', definitions: [{ definition: 'Peaceful, calm.', example: 'a serene lake' }, { definition: 'Without worry.' }], synonyms: ['calm', 'calm', 'peaceful'], antonyms: [] },
    { partOfSpeech: 'verb', definitions: [{ definition: 'To make serene.' }], synonyms: [], antonyms: ['disturb'] },
  ],
}
const mock = { 'https://api.dictionaryapi.dev/api/v2/entries/en/serene': [entry], 'https://api.dictionaryapi.dev/api/v2/entries/en/plain': [{ ...entry, word: 'plain', phonetics: [] }], 'https://api.dictionaryapi.dev/': 404 }
export const tests = [
  {
    mock, item: 0, args: { word: 'serene' },
    shows: ['/səˈɹiːn/', '## adjective\n\n1. Peaceful, calm.\n   *a serene lake*\n2. Without worry.', '**Synonyms:** calm, peaceful\n\n**Antonyms:** disturb'],
    then: { enter: true, copies: 'serene: Peaceful, calm.' },
  },
  { mock, item: 0, args: { word: 'plain' }, hides: '/s', check: ({ view }) => !view.actions },
  { before: ({ window }) => void Object.assign(window, { Audio: function (url) { this.play = () => window.document.body.append(url) } }), mock, item: 0, args: { word: 'serene' }, action: 'Hear It', check: ({ document }) => document.body.textContent.endsWith('serene-us.mp3') },
  { mock, item: 0, args: { word: 'zzzz' }, fails: 'No English definition of “zzzz”' },
  { mock: { 'https:': 500 }, item: 0, args: { word: 'x' }, fails: 'not answering' },
  { mock, query: 'what does serene mean', first: 'Define “serene”', then: { pick: 0, shows: 'Peaceful' } },
  { query: 'define serene', rows: 1 },
  { query: 'define', rows: 0 },
  { query: 'what does it cost?', rows: 0 },
  { query: 'what does it cost', rows: 0 },
  { query: 'What does serene mean?', rows: 1 },
]
