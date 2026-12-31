/** Consonants at the start, with the u after q, move to the end. A y counts as one only in front. */
const word = (w) => {
  const [, start, rest] = w.match(/^((?:qu|[^aeiouyqà-ÿ]|(?<!.)y|q)*)(.*)$/i)
  if (!rest) return w + 'ay'
  const out = rest + (start ? start.toLowerCase() + 'ay' : 'way')
  if (w.length > 1 && w === w.toUpperCase()) return out.toUpperCase()
  return /^\p{Lu}/u.test(w) ? out[0].toUpperCase() + out.slice(1) : out
}

export default {
  id: 'pig-latin',
  title: 'Pig Latin',
  about: 'Turn English into pig Latin as you type.',
  icon: '🐷',
  tags: ['Fun'],
  items: [
    {
      title: 'Pig Latin',
      keywords: ['igpay atinlay', 'translate', 'secret', 'language', 'game'],
      run: (ctx) => ({
        title: 'Pig Latin',
        placeholder: 'Type some English',
        empty: 'Type a few words, such as “hello world”',
        query: ctx.selection.slice(0, 500),
        wait: 0,
        list(query) {
          const text = query.replace(/\p{L}+(['’]\p{L}+)*/gu, word)
          return text.trim() ? [{ id: 'all', title: text.slice(0, 300), icon: '🐷', copy: text }] : []
        },
      }),
    },
  ],
}

export const demo = 'pig latin'
export const tests = [
  { item: 0, rows: 0, shows: 'Type a few words' },
  { item: 0, type: 'Hello, quiet world!', first: 'Ellohay, ietquay orldway!', then: { enter: true, copies: 'Ellohay, ietquay orldway!' } },
  { item: 0, type: 'I eat square yellow rhythm', first: 'Iway eatway aresquay ellowyay ythmrhay' },
  { item: 0, type: 'NASA my string', first: 'ASANAY ymay ingstray' },
  { selection: 'pig latin', item: 0, first: 'igpay atinlay' },
]
