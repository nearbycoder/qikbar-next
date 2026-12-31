const BASE = 'a an the and as at but by for in nor of off on or per to up via vs'
const SHORT = BASE + ' if so yet'
// Prepositions that are mostly adverbs in titles, such as “down” and “out”, are left out on purpose.
const CHICAGO = BASE + ' from into like near onto over upon with'
const MLA = CHICAGO + ' so yet about above across after against along among around before behind below beneath beside between beyond despite during except inside outside since through throughout toward towards under until within without'

/** The words that stay lowercase, and whether the last word is always capitalized. */
const STYLES = {
  AP: [SHORT, true],
  APA: [SHORT, false],
  Chicago: [CHICAGO, true],
  MLA: [MLA, true],
  'Every Word': ['', true],
}

const LETTER = /[\p{L}\p{N}]/u

function convert(text, [little, last]) {
  if (text === text.toUpperCase()) text = text.toLowerCase()
  little = new Set(little.split(' '))
  return text.replace(/[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}]|['’.](?=[\p{L}\p{N}]))*/gu, (word, at) => {
    const before = text.slice(0, at)
    // The first word, also of a subtitle, and usually the last one.
    const edge = !LETTER.test(before) || /[:!?—]\W*$/.test(before.slice(-9)) || (last && !LETTER.test(text.slice(at + word.length)))
    if (!edge && little.has(word.toLowerCase())) return word.toLowerCase()
    // Names such as iPhone and NASA stay as they are.
    return /.\p{Lu}/u.test(word) ? word : word[0].toUpperCase() + word.slice(1)
  })
}

export default {
  id: 'title-case',
  title: 'Title Case',
  about: 'Capitalize headlines the AP, APA, Chicago or MLA way.',
  icon: 'text',
  tags: ['Text'],
  items: [
    {
      title: 'Capitalize a Title',
      keywords: ['headline', 'heading', 'title case', 'ap', 'apa', 'chicago', 'mla', 'style'],
      run: ({ selection }) => ({
        title: 'Title Case',
        placeholder: 'Type or paste a headline',
        empty: 'Type a headline to see it in five styles',
        query: selection.replace(/\s+/g, ' ').trim(),
        wait: 0,
        list: (query) =>
          query.trim() ? Object.entries(STYLES).map(([hint, style]) => {
            const title = convert(query.trim(), style)
            return { id: hint, title: title.slice(0, 200), icon: 'text', hint, copy: title }
          }) : [],
      }),
    },
  ],
}

export const demo = 'title case headline'
const titles = (...want) => ({ rows }) => want.every((w, i) => rows[i].title === w) || rows.map((r) => r.title).join('\n')
export const tests = /* @__PURE__ */ (() => [
  { item: 0, rows: 0, shows: 'Type a headline' },
  {
    item: 0,
    type: ' a walk through the woods with my iPhone: the end of it ',
    preview: true,
    check: titles(
      'A Walk Through the Woods With My iPhone: The End of It',
      'A Walk Through the Woods With My iPhone: The End of It',
      'A Walk Through the Woods with My iPhone: The End of It',
      'A Walk through the Woods with My iPhone: The End of It',
      'A Walk Through The Woods With My iPhone: The End Of It',
    ),
    then: { pick: 3, copies: 'A Walk through the Woods with My iPhone: The End of It' },
  },
  { name: 'last word', item: 0, type: 'what are you made of', check: titles('What Are You Made Of', 'What Are You Made of', 'What Are You Made Of') },
  { name: 'capitals only', item: 0, type: 'STATE-OF-THE-ART NODE.JS TIPS', first: 'State-of-the-Art Node.js Tips' },
  { name: 'accents and quotes', item: 0, type: '“élan” and the bird’s nest', first: '“Élan” and the Bird’s Nest' },
  { name: 'no letters', item: 0, type: '123 !', first: '123 !', rows: 5 },
])()
