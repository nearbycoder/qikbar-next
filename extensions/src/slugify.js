const OTHER = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i', '&': ' and ' }
const GERMAN = { ä: 'ae', ö: 'oe', ü: 'ue' }
const LITTLE = /^(a|an|and|are|as|at|be|by|for|from|how|in|is|it|of|on|or|that|the|this|to|was|with|your)$/

const swap = (text, map) => text.replace(/[^\w\s]/gu, (c) => map[c] ?? c)
const words = (text) => text.replace(/['’]/g, '').match(/[\p{L}\p{N}\p{M}]+/gu) ?? []
/** Letters a to z and digits only. */
const ascii = (text) => words(swap(text, OTHER).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')).join(' ').match(/[a-z\d]+/g) ?? []

export default {
  id: 'slugify',
  title: 'Slugify',
  about: 'Turn a title into a clean slug for a URL or file name.',
  icon: 'link',
  tags: ['Text'],
  items: [
    {
      title: 'Make a Slug',
      keywords: ['slugify', 'url', 'permalink', 'kebab', 'file name', 'title'],
      run: ({ selection }) => ({
        title: 'Slug',
        placeholder: 'Type or paste a title',
        empty: 'Type a title with letters or digits',
        query: selection.replace(/\s+/g, ' ').trim(),
        wait: 0,
        list(query) {
          const text = query.normalize('NFC').toLowerCase()
          const slug = ascii(text)
          const found = {
            Slug: slug.join('-'),
            'Without small words': slug.filter((w) => !LITTLE.test(w)).join('-'),
            'German spelling': ascii(swap(text, GERMAN)).join('-'),
            'Own alphabet': words(swap(text, { '&': ' and ' })).join('-'),
            Underscores: slug.join('_'),
          }
          // Only the ones that make a difference.
          return Object.entries(found)
            .filter(([, title], i, all) => title && all.findIndex((x) => x[1] === title) === i)
            .map(([hint, title]) => ({ title: title.slice(0, 250), hint, icon: 'link', copy: title }))
        },
      }),
    },
  ],
}

export const demo = 'slug'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, rows: 0, shows: 'Type a title' },
  { item: 0, type: ' The Lord’s “Best” of 2024 & more! ', rows: 3, first: 'the-lords-best-of-2024-and-more', shows: ['lords-best-2024-more', 'the_lords_best_of_2024_and_more'], then: { pick: 0, copies: 'the-lords-best-of-2024-and-more' } },
  { item: 0, type: 'Über Straßen', first: 'uber-strassen', shows: ['ueber-strassen', 'über-straßen'] },
  { item: 0, type: 'Crème Brûlée', rows: 3, first: 'creme-brulee' },
  { item: 0, type: 'Łódź, Smørrebrød', first: 'lodz-smorrebrod' },
  { item: 0, type: 'Привет мир', rows: 1, first: 'привет-мир' },
  { item: 0, type: 'one', rows: 1 },
  { item: 0, type: '?!', rows: 0 },
  { item: 0, type: 'How to Make Crème Brûlée in 5 Easy Steps', first: 'how-to-make-creme-brulee-in-5-easy-steps', shows: 'make-creme-brulee-5-easy-steps', preview: true },
])()
