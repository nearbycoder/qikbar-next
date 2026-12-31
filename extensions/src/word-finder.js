export default {
  id: 'word-finder',
  title: 'Word Finder',
  about: 'Find English words by pattern for crosswords and word games.',
  icon: 'search',
  tags: ['Language'],
  items: [
    {
      title: 'Find Words by Pattern',
      keywords: ['crossword', 'letters', 'wildcard', 'puzzle', 'starts with', 'ends with'],
      run: () => ({
        title: 'Word Finder',
        placeholder: 'c?t, s??ing or *ology',
        empty: 'Use ? for one unknown letter and * for any number of letters',
        wait: 300,
        async list(query, { signal }) {
          const pattern = query.trim().toLowerCase().replace(/[_.…]/g, '?')
          if (!/[a-z]/.test(pattern)) return []
          if (/[^a-z?*' -]/.test(pattern)) throw new Error('Use letters, ? for one letter and * for several')
          const res = await fetch(`https://api.datamuse.com/words?md=d&max=200&sp=${encodeURIComponent(pattern)}`, { signal })
          if (!res.ok) throw new Error('Datamuse is not answering. Try again in a minute.')
          // The service also offers phrases and corrects spelling: keep single words that fit.
          const fits = new RegExp(`^${pattern.replaceAll('?', '[a-z]').replaceAll('*', pattern.includes(' ') ? '.*' : '[a-z]*')}$`)
          return (await res.json()).filter((w) => fits.test(w.word)).map(({ word, defs }) => ({
            title: word,
            // A definition starts with its part of speech and a tab.
            subtitle: defs?.[0].replace(/^\w+\t/, '').trim(),
            icon: 'text',
            hint: `${word.length} letters`,
            copy: word,
          }))
        },
      }),
    },
  ],
}

export const demo = 'crossword'
export const live = 'https://api.datamuse.com/words?md=d&max=1&sp=c%3Ft'

const mock = {
  'https://api.datamuse.com/words?md=d&max=200&sp=c%3Ft': [{ word: 'cat', defs: ['n\tA small animal. ', 'v\tOther'] }, { word: 'c t' }, { word: 'cut' }, { word: 'cart' }],
  'https://api.datamuse.com/words?md=d&max=200&sp=*ology': [{ word: 'biology' }, { word: 'soil biology' }],
  'https://api.datamuse.com/': [],
}
export const tests = [
  {
    mock: {
      'https://api.datamuse.com/': [
        { word: 'crane', defs: ['n\tA tall machine that lifts heavy things.'] },
        { word: 'crate', defs: ['n\tA large open box for carrying goods.'] },
        { word: 'crave', defs: ['v\tTo want something very much.'] },
        { word: 'craze', defs: ['n\tA fashion that is popular for a short time.'] },
      ],
    },
    item: 0,
    type: 'cra?e',
    rows: 4,
    shows: ['A tall machine', '5 letters'],
    preview: true,
  },
  { mock, item: 0, rows: 0, shows: 'Use ? for one', then: [{ type: 'C_t', rows: 2, first: 'cat', shows: ['A small animal.', '3 letters'], hides: ['Other', 'n\t'] }, { pick: 'cut', copies: 'cut' }] },
  { mock, item: 0, type: '*ology', rows: 1, first: 'biology' },
  { mock, item: 0, type: '???', rows: 0 },
  { item: 0, type: 'c4t', fails: 'Use letters' },
  { mock: { 'https:': 500 }, item: 0, type: 'x*', fails: 'Datamuse is not answering' },
]
