const words = (text) => text.replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2').replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2').replace(/(?<=\p{L})['’](?=\p{L})/gu, '').match(/[\p{L}\p{N}\p{M}]+/gu)?.map((w) => w.toLowerCase()) ?? []
const capital = (w) => w[0].toUpperCase() + w.slice(1)
const LITTLE = /^(a|an|and|as|at|but|by|for|if|in|nor|of|on|or|so|the|to|up|yet|via)$/

const CASES = {
  'Title Case': (text) => text.toLowerCase().replace(/[\p{L}\p{N}\p{M}’']+/gu, (w, at) => (at && LITTLE.test(w) ? w : capital(w))),
  'Sentence case': (text) =>
    text
      // The word “I” stays large, except in a text of capitals only.
      .replace(/[\p{L}\p{M}]+/gu, (w) => (w === 'I' && text !== text.toUpperCase() ? w : w.toLowerCase()))
      .replace(/(^|[.!?…]["”’)]*\s+)["“‘'(¿¡]*\p{L}/gu, (m) => m.toUpperCase()),
  UPPERCASE: (text) => text.toUpperCase(),
  lowercase: (text) => text.toLowerCase(),
  camelCase: (text) => words(text).map((w, i) => (i ? capital(w) : w)).join(''),
  PascalCase: (text) => words(text).map(capital).join(''),
  snake_case: (text) => words(text).join('_'),
  'kebab-case': (text) => words(text).join('-'),
  CONSTANT_CASE: (text) => words(text).join('_').toUpperCase(),
}

export default {
  id: 'text-case',
  title: 'Change Case',
  about: 'Type or paste text and copy it in title, camel, snake or any other case.',
  icon: 'text',
  tags: ['Text'],
  items: [
    {
      title: 'Change Case',
      keywords: ['uppercase', 'lowercase', 'camel', 'snake', 'kebab', 'title', 'capitalize'],
      run: () => ({
        title: 'Change Case',
        placeholder: 'Type or paste text',
        empty: 'Type some text to see it in nine cases',
        wait: 0,
        list: (query) =>
          Object.entries(CASES)
            .map(([hint, change]) => [hint, change(query.trim())])
            .filter(([, text]) => text)
            .map(([hint, text]) => ({ id: hint, title: text.slice(0, 200), hint, icon: 'text', copy: text })),
      }),
    },
  ],
}

export const demo = 'change case'
export const tests = [
  { item: 0, rows: 0, shows: 'Type some text' },
  {
    item: 0,
    type: ' the lord of the rings ',
    rows: 9,
    shows: ['The Lord of the Rings', 'The lord of the rings', 'theLordOfTheRings', 'TheLordOfTheRings', 'the_lord_of_the_rings', 'the-lord-of-the-rings', 'THE_LORD_OF_THE_RINGS'],
    preview: true,
    then: { pick: 'theLord', copies: 'theLordOfTheRings' },
  },
  { item: 0, type: 'parseHTMLString v2', shows: ['parse_html_string_v2'] },
  { item: 0, type: 'über große Änderung', shows: ['überGroßeÄnderung', 'Über Große Änderung'] },
  { item: 0, type: '!!!', rows: 4 },
  { name: 'apostrophes', item: 0, type: 'don’t stop', shows: ['dontStop', 'dont_stop', 'Don’t Stop'] },
  { name: 'marks apart from their letter', item: 0, type: 're\u0301sume\u0301 x', first: 'Re\u0301sume\u0301 X' },
  { name: 'sentences', item: 0, type: '“WHEN” I go. “HE” said so', shows: '“When” I go. “He” said so' },
]
