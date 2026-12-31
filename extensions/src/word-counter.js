// Each Chinese or Japanese character counts as a word, as in word processors.
const WORD = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]|[^\s\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]+/gu
const REAL = /[\p{L}\p{N}]/u

const pieces = (text, granularity) => [...new Intl.Segmenter(undefined, { granularity }).segment(text)].map((s) => s.segment)

const time = (minutes) => {
  const s = Math.round(minutes * 60)
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`
}

function rows(text) {
  const words = text.match(WORD)?.filter((w) => REAL.test(w)).length ?? 0
  const letters = pieces(text, 'grapheme')
  const facts = {
    Words: words,
    Characters: letters.length,
    'Characters without spaces': letters.filter((c) => c.trim()).length,
    Sentences: pieces(text, 'sentence').filter((s) => REAL.test(s)).length,
    'To read, at 238 words a minute': time(words / 238),
    'To say aloud, at 150 words a minute': time(words / 150),
  }
  return Object.entries(facts).map(([hint, v]) => ({ id: hint, title: v.toLocaleString(), hint, icon: typeof v === 'string' ? 'clock' : 'hash', copy: String(v) }))
}

export default {
  id: 'word-counter',
  title: 'Word Counter',
  about: 'Count words, characters and sentences, and estimate the reading time.',
  icon: 'text',
  tags: ['Text'],
  items: [
    {
      title: 'Count Words',
      keywords: ['word count', 'characters', 'letters', 'length', 'sentences', 'reading time', 'speaking time'],
      run: ({ selection }) => ({
        title: 'Word Counter',
        placeholder: 'Type or paste text',
        empty: 'Type or paste text, or select some on the page first',
        query: selection.replace(/\s+/g, ' '),
        wait: 0,
        list: (query) => (query.trim() ? rows(query) : []),
      }),
    },
  ],
}

export const demo = 'count words'
const values = (...want) => ({ rows }) => String(rows.map((r) => r.title)) === String(want) || rows.map((r) => r.title).join(' | ')
export const tests = /* @__PURE__ */ (() => [
  { item: 0, rows: 0, shows: 'Type or paste text' },
  { item: 0, type: 'Well-known facts don’t lie. Do they?', check: values(6, 36, 31, 2, '2 s', '2 s'), then: { pick: 1, copies: '36' } },
  { name: 'dashes are not words', item: 0, type: 'yes – no', check: values(2, 8, 6, 1, '1 s', '1 s') },
  { name: 'Japanese and emoji', item: 0, type: '日本語 👨‍👩‍👧', check: values(3, 5, 4, 1, '1 s', '1 s') },
  { selection: 'word\n'.repeat(1190), item: 0, first: '1,190', shows: ['5 min 0 s', '7 min 56 s'], then: { pick: 0, copies: '1190' } },
  { item: 0, type: '?!', first: '0', shows: '0 s' },
  { item: 0, type: 'Four score and seven years ago our fathers brought forth on this continent, a new nation, conceived in Liberty, and dedicated to the proposition that all men are created equal.', preview: true, rows: 6, first: '30' },
])()
