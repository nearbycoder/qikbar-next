const text = (html) => new DOMParser().parseFromString(html, 'text/html').body.textContent.trim()

async function get(path, signal) {
  const res = await fetch('https://en.wiktionary.org/' + path, { signal })
  if (res.status === 404) return {}
  if (!res.ok) throw new Error('Wiktionary is not answering. Try again in a minute.')
  return res.json()
}

export default {
  id: 'wiktionary',
  title: 'Wiktionary',
  about: 'Look up a word from any language and read what it means in English.',
  icon: 'language',
  tags: ['Language'],
  items: [
    {
      title: 'Search Wiktionary',
      keywords: ['foreign', 'word', 'meaning', 'translate', 'german', 'french', 'spanish', 'latin'],
      run: () => ({
        title: 'Wiktionary',
        placeholder: 'Word in any language',
        empty: 'Type a word, such as Fernweh or gift',
        split: true,
        wait: 250,
        async list(query, { signal }) {
          if (!query.trim()) return []
          const [, titles, , links] = await get(`w/api.php?action=opensearch&limit=15&format=json&origin=*&search=${encodeURIComponent(query)}`, signal)
          return titles.map((title, i) => ({
            title,
            icon: 'book',
            href: links[i],
            async detail() {
              const languages = Object.values(await get(`api/rest_v1/page/definition/${encodeURIComponent(title)}`)).flat()
              let last
              return (
                languages
                  .map(({ language, partOfSpeech, definitions }) => {
                    const senses = definitions.map((d) => text(d.definition)).filter(Boolean)
                    const heading = language === last ? '' : `## ${(last = language)}\n\n`
                    return `${heading}*${partOfSpeech}*\n\n${senses.map((s, n) => `${n + 1}. ${s.replace(/\s+/g, ' ')}`).join('\n')}`
                  })
                  .join('\n\n') || 'No definitions yet.'
              )
            },
            actions: [{ title: 'Copy Link', icon: 'link', run: () => ({ copy: links[i] }) }],
          }))
        },
      }),
    },
  ],
}

export const demo = 'search wiktionary'
export const live = ['https://en.wiktionary.org/w/api.php?action=opensearch&limit=1&format=json&origin=*&search=gift', 'https://en.wiktionary.org/api/rest_v1/page/definition/gift']

const W = 'https://en.wiktionary.org/'
const mock = {
  [W + 'w/api.php?action=opensearch&limit=15&format=json&origin=*&search=gift']: ['gift', ['gift', 'gift of the gab'], ['', ''], [W + 'wiki/gift', W + 'wiki/gift_of_the_gab']],
  [W + 'w/api.php']: ['zzz', [], [], []],
  [W + 'api/rest_v1/page/definition/gift%20of']: 404,
  [W + 'api/rest_v1/page/definition/gift']: {
    en: [
      { language: 'English', partOfSpeech: 'Noun', definitions: [{ definition: 'Something <a href="/wiki/give">given</a> &amp; received.' }, { definition: '' }] },
      { language: 'English', partOfSpeech: 'Verb', definitions: [{ definition: 'To give.' }] },
    ],
    da: [{ language: 'Danish', partOfSpeech: 'Noun', definitions: [{ definition: '<b>poison</b>' }] }],
  },
}
export const tests = [
  {
    mock, item: 0, rows: 0, shows: 'Type a word',
    then: [
      { type: 'gift', rows: 2, shows: '## English\n\n*Noun*\n\n1. Something given & received.\n\n*Verb*\n\n1. To give.\n\n## Danish\n\n*Noun*\n\n1. poison' },
      { select: 1, shows: 'No definitions yet.' },
      { pick: 0, opens: W + 'wiki/gift' },
    ],
  },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'x', fails: 'Wiktionary is not answering' },
]
