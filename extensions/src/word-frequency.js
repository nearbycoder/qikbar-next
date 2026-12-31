const COMMON = new Set('a an and are as at be but by can do for from had has have he her his i if in is it its my not of on or our she so that the their they this to us was we were what which who will with you your'.split(' '))

function count(text, all) {
  const words = (text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:['’-][\p{L}\p{N}\p{M}]+)*/gu) ?? []).map((w) => w.replaceAll('’', "'"))
  const found = new Map()
  for (const w of words) if (all || !COMMON.has(w)) found.set(w, (found.get(w) ?? 0) + 1)
  return { total: words.length, rows: [...found].sort((a, b) => b[1] - a[1]) }
}

export default {
  id: 'word-frequency',
  title: 'Word Frequency',
  about: 'Count how often each word is used in a text.',
  icon: 'chart',
  tags: ['Text'],
  items: [
    {
      title: 'Count Repeated Words',
      keywords: ['frequency', 'most used words', 'keyword density'],
      run: ({ selection }) => ({
        title: 'Word Frequency',
        button: 'Count Words',
        form: [
          { name: 'text', label: 'Text', type: 'textarea', value: selection },
          { name: 'all', label: 'Include common English words', type: 'checkbox', help: '“The”, “and”, “is”…' },
        ],
        submit({ text, all }) {
          const { total, rows } = count(text, all)
          if (!rows.length) throw new Error(total ? 'There are only common words' : 'There are no words in this text')
          return {
            title: `${total} word${total > 1 ? 's' : ''}`,
            placeholder: 'Find a word',
            empty: 'That word is not in the text',
            list: rows.map(([word, n]) => ({ id: word, title: word.slice(0, 200), subtitle: `${((n / total) * 100).toFixed(1)}%`, hint: `${n}×`, icon: 'text', copy: word })),
            actions: [{ title: 'Copy All as a Table', icon: 'table', run: () => ({ copy: ['Word\tCount', ...rows.map((r) => r.join('\t'))].join('\n') }) }],
          }
        },
      }),
    },
  ],
}

export const demo = 'word frequency'
const text = 'The cat, the CAT and a well-known dog. Don’t! don\'t 2024'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { text }, rows: 5, first: 'cat', shows: ['11 words', '18.2%', '2×', 'well-known', "don't"], hides: 'the', then: [{ type: 'dog', rows: 1 }, { action: 'Copy All', copies: "Word\tCount\ncat\t2\ndon't\t2\nwell-known\t1\ndog\t1\n2024\t1" }] },
  { item: 0, submit: { text, all: true }, rows: 8, first: 'the', then: { type: 'bird', rows: 0, shows: 'not in the text' } },
  { item: 0, submit: { text: 'it is' }, fails: 'only common words' },
  { item: 0, submit: { text: '...' }, fails: 'no words in this text' },
  { selection: 'été été', item: 0, submit: {}, first: 'été' },
  {
    item: 0,
    submit: { text: 'It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness, it was the epoch of belief, it was the epoch of incredulity, it was the season of Light, it was the season of Darkness, it was the spring of hope, it was the winter of despair.' },
    first: 'times', shows: ['age', '2×'], preview: true,
  },
])()
