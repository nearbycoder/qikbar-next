// Whole characters, so accents and emoji survive.
const flip = (text) => [...new Intl.Segmenter().segment(text)].map((s) => s.segment).reverse().join('')

const WAYS = {
  Letters: flip,
  Words: (text) => text.split(/(\s+)/).reverse().join(''),
  'Letters of each word': (text) => text.replace(/\S+/g, flip),
}

export default {
  id: 'reverse-text',
  title: 'Reverse Text',
  about: 'Turn text back to front, by letter or by word, and spot palindromes.',
  icon: 'refresh',
  tags: ['Text'],
  items: [
    {
      title: 'Reverse Text',
      keywords: ['backwards', 'back to front', 'mirror', 'palindrome', 'flip'],
      run: ({ selection }) => ({
        title: 'Reverse Text',
        placeholder: 'Type or paste text',
        empty: 'Type some text to turn it around',
        query: selection.replace(/\s+/g, ' ').trim(),
        wait: 0,
        list(query) {
          const text = query.trim()
          const letters = text.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '')
          const palindrome = letters.length > 2 && letters === flip(letters)
          return text ? Object.entries(WAYS).map(([hint, reverse], i) => {
            const copy = reverse(text)
            return { id: hint, title: copy.slice(0, 200), subtitle: palindrome && !i ? 'A palindrome' : '', hint, icon: 'refresh', copy }
          }) : []
        },
      }),
    },
  ],
}

export const demo = 'reverse text'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, rows: 0, shows: 'Type some text' },
  { item: 0, type: ' Hello big world ', rows: 3, first: 'dlrow gib olleH', shows: ['world big Hello', 'olleH gib dlrow'], hides: 'palindrome', preview: true, then: { pick: 'world big', copies: 'world big Hello' } },
  { name: 'accents and emoji', item: 0, type: 'cafe\u0301 👨‍👩‍👧!', first: '!👨‍👩‍👧 e\u0301fac' },
  { item: 0, type: 'Never odd or even', shows: 'A palindrome' },
  { item: 0, type: 'A man, a plan, a canal: Panamá', shows: 'A palindrome' },
  { selection: 'abc\ndef', item: 0, first: 'fed cba' },
])()
