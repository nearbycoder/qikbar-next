export default {
  id: 'wikidata-search',
  title: 'Wikidata',
  about: 'Find anything on Wikidata and open it or copy its Q number.',
  icon: 'database',
  tags: ['Live'],
  items: [
    {
      title: 'Search Wikidata',
      keywords: ['entity', 'qid', 'q number', 'linked data', 'property'],
      args: [{ name: 'type', options: [{ title: 'Items (Q)', value: 'item' }, { title: 'Properties (P)', value: 'property' }], optional: true }],
      run: ({ args }) => ({
        title: 'Wikidata',
        placeholder: 'Name, or an ID such as Q42',
        empty: 'Type a person, a place or a thing',
        wait: 200,
        async list(query, { signal }) {
          if (!query.trim()) return []
          const lang = navigator.language.split('-')[0]
          const res = await fetch(
            `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&limit=20&type=${args.type}&language=${lang}&uselang=${lang}&search=${encodeURIComponent(query)}`,
            { signal },
          )
          if (!res.ok) throw new Error('Wikidata is not answering. Try again in a minute.')
          return ((await res.json()).search ?? []).map(({ id, label, description }) => ({
            id,
            title: label || id,
            subtitle: description,
            icon: 'database',
            hint: id,
            href: `https://www.wikidata.org/entity/${id}`,
            actions: [
              { title: 'Copy ID', icon: 'hash', run: () => ({ copy: id }) },
              { title: 'Copy Data Link (JSON)', icon: 'code', run: () => ({ copy: `https://www.wikidata.org/wiki/Special:EntityData/${id}.json` }) },
            ],
          }))
        },
      }),
    },
  ],
}

export const demo = 'search wikidata'
export const live = 'https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&limit=1&type=item&language=en&uselang=en&search=ada'

const API = 'https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&limit=20&type='
const mock = {
  [API + 'item&language=en&uselang=en&search=ada%20lovelace']: { search: [{ id: 'Q7259', label: 'Ada Lovelace', description: 'English mathematician (1815–1852)' }, { id: 'Q9' }] },
  [API + 'property&language=en&uselang=en&search=born']: { search: [{ id: 'P569', label: 'date of birth' }] },
  [API]: { search: [] },
}
export const tests = [
  {
    mock: {
      'https://www.wikidata.org/': {
        search: [
          { id: 'Q308', label: 'Mercury', description: 'first planet from the Sun in the Solar System' },
          { id: 'Q925', label: 'mercury', description: 'chemical element with symbol Hg and atomic number 80' },
          { id: 'Q1150', label: 'Mercury', description: 'Roman god of trade, merchants and travel' },
          { id: 'Q15869', label: 'Freddie Mercury', description: 'British singer and songwriter (1946–1991)' },
        ],
      },
    },
    item: 0,
    type: 'mercury',
    rows: 4,
    shows: ['first planet', 'Q925'],
    preview: true,
  },
  { mock, item: 0, rows: 0, shows: 'Type a person', then: [{ type: 'ada lovelace', rows: 2, first: 'Ada Lovelace', shows: ['English mathematician', 'Q7259'] }, { pick: 0, opens: 'https://www.wikidata.org/entity/Q7259' }] },
  { mock, item: 0, args: { type: 'property' }, type: 'born', action: 'Copy ID', copies: 'P569' },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'x', fails: 'Wikidata is not answering' },
]
