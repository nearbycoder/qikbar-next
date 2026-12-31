const WORDS =
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ')
const QUERY = /^lorem(?: ipsum)?(?: (\d{1,4}))?(?: (word|sentence|paragraph)s?)?$/i

const pick = (min, max) => min + Math.floor(Math.random() * (max - min + 1))
const many = (n, make, join) => Array.from({ length: n }, (_, i) => make(i)).join(join)
const word = (i) => WORDS[i < 8 ? i : pick(0, WORDS.length - 1)]
const capital = (s) => s[0].toUpperCase() + s.slice(1)
// Only the first sentence starts with “Lorem ipsum dolor sit amet”.
const sentence = (first) => capital(many(first ? 8 : pick(6, 14), (i) => word(first ? i : 99), ' ')) + '.'
const paragraph = (first) => many(pick(4, 6), (i) => sentence(first && !i), ' ')

function make(count, unit) {
  if (!(count >= 1 && count <= 1000)) throw new Error('Choose a number from 1 to 1000')
  if (unit === 'word') return capital(many(count, word, ' '))
  return unit === 'sentence' ? many(count, (i) => sentence(!i), ' ') : many(count, (i) => paragraph(!i), '\n\n')
}

export default {
  id: 'lorem',
  title: 'Lorem Ipsum',
  about: 'Copy placeholder text by the word, sentence or paragraph.',
  icon: 'text',
  tags: ['Text'],
  items: [
    {
      title: 'Copy Lorem Ipsum',
      keywords: ['placeholder', 'dummy', 'filler', 'text'],
      args: [
        { name: 'count', placeholder: 'How many (1)', type: 'number', optional: true },
        { name: 'unit', options: ['paragraph', 'sentence', 'word'], optional: true },
      ],
      run: ({ args }) => ({ copy: make(Math.floor(args.count || 1), args.unit || 'paragraph') }),
    },
  ],
  sources: [
    {
      match: QUERY,
      top: true,
      search(query) {
        const [, count = 1, unit = 'paragraph'] = query.toLowerCase().match(QUERY)
        if (count < 1 || count > 1000) return []
        const text = make(+count, unit)
        return [{ id: 'text', title: `${count} ${unit}${count > 1 ? 's' : ''} of lorem ipsum`, subtitle: text.slice(0, 80) + '…', icon: 'text', copy: text }]
      },
    },
  ],
}

export const demo = 'lorem 50 words'
export const tests = [
  { item: 0, copies: /^Lorem ipsum dolor sit amet consectetur adipiscing elit\. [A-Z][^\n]+\.$/ },
  { item: 0, args: { count: 3 }, copies: (t) => t.split('\n\n').length === 3 },
  { item: 0, args: { count: 2, unit: 'sentence' }, copies: /^Lorem [^.]+\. [^.]+\.$/ },
  { item: 0, args: { count: 5000 }, fails: 'from 1 to 1000' },
  { query: 'lorem 50 words', first: '50 words of lorem ipsum', then: { pick: 0, copies: (t) => t.split(' ').length === 50 } },
  { query: 'lorem', first: '1 paragraph of lorem ipsum' },
  { query: 'lorem 0 words', rows: 0 },
  { query: 'lorem picsum', rows: 0 },
]
