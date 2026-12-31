/** Syllables from the spelling: groups of vowels, less the silent endings. Right for most English words. */
function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '')
  let n = w.match(/[aeiouy]+/g)?.length ?? 1
  if (/[^aeiouyl]e$|[aeiouy]le$|[^aeiouytd]ed$|[^aeiouylszxhcg]es$|[aeiouy]les$/.test(w)) n--
  if (/[^tcgslnx]i[aou]|[aeiouy]ing|[^tcsgfr]ie[nt](?!d)|scie/.test(w)) n++
  return Math.max(1, n)
}

const EASE = [[90, 'Very easy, 5th grade'], [80, 'Easy, 6th grade'], [70, 'Fairly easy, 7th grade'], [60, 'Plain English, 8th to 9th grade'], [50, 'Fairly hard, 10th to 12th grade'], [30, 'Hard, college'], [-Infinity, 'Very hard, college graduates']]

function rows(text) {
  const count = (t) => t.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’-]*/gu) ?? []
  const words = count(text)
  if (!words.length) return []
  const sentences = [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)].map((s) => s.segment.trim()).filter((s) => count(s).length)
  const parts = words.map(syllables)
  const total = parts.reduce((a, b) => a + b)
  const long = parts.filter((n) => n > 2).length
  const letters = words.join('').replace(/[^\p{L}\p{N}]/gu, '').length
  const perSentence = words.length / sentences.length
  const perWord = letters / words.length
  const ease = 206.835 - 1.015 * perSentence - (84.6 * total) / words.length
  const longest = sentences.toSorted((a, b) => count(b).length - count(a).length)[0]
  const facts = [
    ['Flesch reading ease', ease, EASE.find((e) => ease >= e[0])[1]],
    ['Flesch-Kincaid grade', 0.39 * perSentence + (11.8 * total) / words.length - 15.59, 'School grade in the US'],
    ['Gunning fog', 0.4 * (perSentence + (100 * long) / words.length), 'Years of school'],
    ['Automated readability', 4.71 * perWord + 0.5 * perSentence - 21.43, 'School grade, from word length'],
    ['Coleman-Liau', 5.88 * perWord - 29.6 / perSentence - 15.8, 'School grade, from letters'],
    ['Words per sentence', perSentence, 'Under 20 reads well'],
  ]
  return [
    ...facts.map(([hint, n, subtitle]) => ({ id: hint, title: n.toFixed(1), subtitle, hint, icon: 'book', copy: `${hint}: ${n.toFixed(1)}` })),
    { id: 'longest', title: longest.slice(0, 200), hint: `Longest, ${count(longest).length} words`, icon: 'text', copy: longest },
  ]
}

export default {
  id: 'readability',
  title: 'Readability',
  about: 'Score English text with Flesch, fog and other grade level formulas.',
  icon: 'book',
  tags: ['Text'],
  items: [
    {
      title: 'Check Readability',
      keywords: ['flesch', 'kincaid', 'grade level', 'gunning fog', 'reading ease', 'plain english', 'seo', 'writing'],
      run: ({ selection }) => ({
        title: 'Readability',
        placeholder: 'Paste English text',
        empty: 'Paste a few English sentences. Scores of short texts say little.',
        query: selection.replace(/\s+/g, ' ').trim(),
        wait: 0,
        list: rows,
      }),
    },
  ],
}

export const demo = 'check readability'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, type: 'Bees sleep at night. They hold on to a flower or rest inside the hive. A tired bee makes more mistakes when it looks for food the next day.', preview: true, rows: 7, shows: ['Flesch reading ease', 'Very easy'] },
  { item: 0, rows: 0, shows: 'Paste a few' },
  // 6 words, 1 sentence, 6 syllables, 17 letters.
  { item: 0, type: 'The cat sat on the mat.', rows: 7, first: '116.1', shows: ['Very easy', '-1.4', '2.4', '-5.1', '-4.1', '6.0'], then: { pick: 0, copies: 'Flesch reading ease: 116.1' } },
  // 10 words, 2 sentences, 24 syllables, 4 words of three or more.
  { item: 0, type: 'Previous government regulations required approval. Wanted tables make people happy.', shows: ['-1.3', '14.7', '18.0', 'Longest, 5 words'] },
  // 6 words, 1 sentence, 11 syllables: 206.835 - 6.09 - 155.1.
  { name: 'vowels said apart', item: 0, type: 'Quiet clients are doing science, seeing.', first: '45.6' },
  { selection: 'One.\nTwo words.', item: 0, shows: ['1.5', 'Two words.'] },
  { item: 0, type: '...', rows: 0 },
])()
