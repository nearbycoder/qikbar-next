export default {
  id: 'wikipedia',
  title: 'Wikipedia',
  about: 'Search Wikipedia and read the summary next to the results.',
  icon: 'book',
  tags: ['Knowledge'],
  prefs: [{ name: 'lang', label: 'Language code', value: 'en', placeholder: 'en, de, fr, ja', help: 'The part before .wikipedia.org.' }],
  items: [
    {
      title: 'Search Wikipedia',
      keywords: ['wiki', 'encyclopedia', 'article'],
      run({ prefs }) {
        // The code becomes part of a host name.
        const site = `https://${/^[a-z-]{2,12}$/.test(prefs.lang) ? prefs.lang : 'en'}.wikipedia.org`
        return {
          title: 'Wikipedia',
          placeholder: 'Search articles',
          empty: 'Type a topic, a person or a place',
          split: true,
          wait: 200,
          async list(query, { signal }) {
            if (!query.trim()) return []
            const res = await fetch(
              `${site}/w/api.php?action=query&generator=search&gsrlimit=15&prop=description%7Cpageimages%7Cextracts&exintro=1&explaintext=1&exlimit=max&pithumbsize=240&format=json&formatversion=2&origin=*&gsrsearch=${encodeURIComponent(query)}`,
              { signal },
            )
            if (!res.ok) throw new Error('Wikipedia is not answering. Try again in a minute.')
            const pages = (await res.json()).query?.pages ?? []
            return pages
              .sort((a, b) => a.index - b.index)
              .map((p) => {
                const href = `${site}/wiki/${encodeURIComponent(p.title.replaceAll(' ', '_'))}`
                return {
                  id: String(p.pageid),
                  title: p.title,
                  subtitle: p.description,
                  icon: 'book',
                  href,
                  detail: `# ${p.title}\n\n${p.thumbnail ? `![](${p.thumbnail.source})\n\n` : ''}${p.extract || 'No summary.'}`,
                  actions: [
                    { title: 'Copy Link', icon: 'link', run: () => ({ copy: href }) },
                    ...(p.extract ? [{ title: 'Copy Summary', icon: 'copy', run: () => ({ copy: p.extract }) }] : []),
                  ],
                }
              })
          },
        }
      },
    },
  ],
}

export const demo = 'search wikipedia'
export const live = 'https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=ada&srlimit=1&format=json&origin=*'
export const net = ['*.wikipedia.org', 'thumb.wikimedia.org', 'upload.wikimedia.org']

const mock = {
  'https://de.wikipedia.org/w/api.php': { query: { pages: [{ pageid: 9, title: 'Ada', index: 1 }] } },
  'https://en.wikipedia.org/w/api.php': {
    query: {
      pages: [
        { pageid: 2, title: 'Ada', index: 2, description: 'Name' },
        { pageid: 1, title: 'Ada Lovelace', index: 1, description: 'English mathematician', extract: 'Augusta Ada King was a mathematician.', thumbnail: { source: 'https://upload.wikimedia.org/ada.png' } },
      ],
    },
  },
}
const lighthouse = {
  'https://en.wikipedia.org/w/api.php': {
    query: {
      pages: [
        ['Lighthouse', 'Structure designed to emit light to aid navigation', 'A lighthouse is a tower that sends out light from lamps and lenses to guide ships at night and to warn ships of dangerous coasts, reefs and rocks.\n\nOnce widely used, lighthouses have become fewer, because electronic navigation costs less to run.'],
        ['Lighthouse of Alexandria', 'Ancient lighthouse in Egypt'],
        ['The Lighthouse (2019 film)', 'Film by Robert Eggers'],
        ['To the Lighthouse', '1927 novel by Virginia Woolf'],
        ['Bell Rock Lighthouse', 'Lighthouse off the coast of Angus, Scotland'],
      ].map(([title, description, extract], index) => ({ pageid: index + 1, title, index, description, extract })),
    },
  },
}
export const tests = [
  { mock: lighthouse, item: 0, type: 'lighthouse', preview: true, rows: 5, first: 'Lighthouse', shows: ['Ancient lighthouse in Egypt', 'to warn ships of dangerous coasts'] },
  { item: 0, rows: 0, shows: 'Type a topic' },
  { mock, item: 0, type: 'ada', rows: 2, first: 'Ada Lovelace', shows: ['Augusta Ada King', 'ada.png)'], then: { enter: true, opens: 'https://en.wikipedia.org/wiki/Ada_Lovelace' } },
  { mock, item: 0, type: 'ada', action: 'Copy Summary', copies: 'Augusta Ada King was a mathematician.' },
  { mock, item: 0, type: 'ada', select: 'Ada', shows: 'No summary.' },
  { mock, prefs: { lang: 'de' }, item: 0, type: 'ada', pick: 0, opens: 'https://de.wikipedia.org/wiki/Ada' },
  { mock, prefs: { lang: 'evil.example/' }, item: 0, type: 'ada', rows: 2 },
  { mock: { 'https:': 429 }, item: 0, type: 'ada', fails: 'not answering' },
]
