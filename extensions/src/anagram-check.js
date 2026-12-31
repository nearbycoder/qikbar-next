const QUERY = /^is (.{2,60}) an anagram of (.{2,60}?)\??$/i
const letters = (text) => text.normalize('NFKD').toLowerCase().match(/[\p{L}\p{N}]/gu) ?? []

/** What is left of `a` when the letters of `b` are taken away. */
function rest(a, b) {
  const left = letters(a)
  for (const c of letters(b)) if (left.includes(c)) left.splice(left.indexOf(c), 1)
  return left.sort().join(' ')
}

function compare(a, b) {
  const [more, less] = [rest(a, b), rest(b, a)]
  const same = letters(a).join('') === letters(b).join('')
  const title = more || less ? 'No, not an anagram' : same ? 'No, these are the same letters in the same order' : 'Yes, an anagram'
  const subtitle = [more && `Only in “${a}”: ${more}`, less && `Only in “${b}”: ${less}`].filter(Boolean).join('. ') || `Both use ${letters(a).sort().join(' ')}`
  return [{ id: 'answer', title, subtitle, icon: title[0] === 'Y' ? 'check' : 'x', copy: `${title}. ${subtitle}` }]
}

export default {
  id: 'anagram-check',
  title: 'Anagram Checker',
  about: 'Check whether two words or phrases use the same letters.',
  icon: 'puzzle',
  tags: ['Language'],
  items: [
    {
      title: 'Check Anagram',
      keywords: ['letters', 'scramble', 'word game', 'compare'],
      args: [{ name: 'a', placeholder: 'Listen' }, { name: 'b', placeholder: 'Silent' }],
      run({ args: { a, b } }) {
        if (!letters(a).length || !letters(b).length) throw new Error('Enter two words with letters in them')
        return { title: 'Anagram', list: compare(a.trim(), b.trim()) }
      },
    },
  ],
  sources: [{ title: 'Anagram', match: QUERY, top: true, search: (query) => compare(...query.match(QUERY).slice(1)) }],
}

export const demo = 'is listen an anagram of silent'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, args: { a: 'Dormitory', b: 'Dirty room!' }, first: 'Yes, an anagram', shows: 'Both use d i m o o r r t y' },
  { item: 0, args: { a: 'hello', b: 'hole x' }, first: 'No, not an anagram', shows: 'Only in “hello”: l. Only in “hole x”: x', then: { pick: 0, copies: 'No, not an anagram. Only in “hello”: l. Only in “hole x”: x' } },
  { item: 0, args: { a: 'Été', b: 'tee' }, first: 'Yes, an anagram' },
  { item: 0, args: { a: 'cat', b: 'C at' }, first: /same order/ },
  { item: 0, args: { a: '!', b: 'a' }, fails: 'Enter two words' },
  { query: 'is listen an anagram of silent?', first: 'Yes, an anagram' },
  { query: 'is an anagram', rows: 0 },
])()
