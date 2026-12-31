// Wordy phrase and what to write instead. Nothing after the colon means: leave it out.
const SWAPS =
  'a large number of:many|a large number of the:many of the|a majority of:most|a majority of the:most of the|absolutely essential:essential|added bonus:bonus|advance planning:planning|are able to:can|as a matter of fact:in fact|as of yet:yet|as to whether:whether|at a later date:later|at all times:always|at the present time:now|at this point in time:now|basic fundamentals:fundamentals|by means of:by|close proximity:near|completely eliminate:eliminate|despite the fact that:although|due to the fact that:because|during the course of:during|each and every:each|end result:result|final outcome:outcome|for the purpose of:for|for the reason that:because|free gift:gift|has the ability to:can|have the ability to:can|in a timely manner:promptly|in addition to:besides|in close proximity to:near|in light of the fact that:because|in order to:to|in regard to:about|in regards to:about|in spite of the fact that:although|in the event that:if|in the near future:soon|is able to:can|it is important to note that:|it should be noted that:|make a decision:decide|make use of:use|needless to say:|new innovation:innovation|on a daily basis:daily|on a regular basis:regularly|on the basis of:based on|past history:history|prior to:before|subsequent to:after|take into consideration:consider|the fact that:that|the majority of:most|the majority of the:most of the|until such time as:until|utilize:use|utilizes:uses|utilizing:using|whether or not:whether|with regard to:about|with the exception of:except|with reference to:about|actually:|basically:|essentially:|just:|literally:|quite:|really:|simply:|totally:|very:'
    .split('|')
    .map((s) => s.split(':'))
    // The longest phrase wins.
    .sort((a, b) => b[0].length - a[0].length)
// “Not very good” is not “not good”.
const FIND = new RegExp(`(?<!\\bnot |n[’']t )\\b(${SWAPS.map(([from]) => from.replace(/ /g, '\\s+')).join('|')})\\b(,?\\s*)`, 'gi')

const swap = (text) => SWAPS.find(([from]) => from === text.toLowerCase().replace(/\s+/g, ' '))
const row = ([from, to], id) => ({ id: `${id}`, title: from, subtitle: to ? `→ ${to}` : 'Leave it out', icon: 'edit', copy: to || from })

function list(query) {
  const text = query.trim()
  const found = [...text.matchAll(FIND)]
  if (!found[0]) return /\s\S+\s\S+\s/.test(text) ? [] : SWAPS.map(row).filter((r) => `${r.title} ${r.subtitle}`.toLowerCase().includes(text.toLowerCase())).sort((a, b) => (a.title < b.title ? -1 : 1))
  const better = text
    .replace(FIND, (_, phrase, space) => {
      const to = swap(phrase)[1]
      const big = /^[A-Z]/.test(phrase)
      return to ? (big ? to[0].toUpperCase() + to.slice(1) : to) + space : big ? '\0' : ''
    })
    // A removed word leaves a space before the period, or a small letter where the sentence starts now.
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\0+(.?)/g, (_, c) => c.toUpperCase())
    .trim()
  return [{ id: 'all', title: better.slice(0, 300) || '(nothing left)', hint: `${text.split(/\s+/).length - better.split(/\s+/).filter(Boolean).length} words shorter`, icon: 'sparkles', copy: better }, ...found.map((m, i) => row(swap(m[1]), i))]
}

export default {
  id: 'filler-words',
  title: 'Filler Words',
  about: 'Find wordy phrases in a text and copy a shorter version.',
  icon: 'edit',
  tags: ['Language'],
  items: [
    {
      title: 'Cut Filler Words',
      keywords: ['wordy', 'concise', 'shorten', 'plain english', 'edit', 'style'],
      run: (ctx) => ({ title: 'Filler Words', placeholder: 'Paste a sentence, or type a phrase', empty: 'No filler words found. That is a tight sentence.', query: ctx.selection.slice(0, 2000), wait: 0, list }),
    },
  ],
}

export const demo = 'cut filler words'
export const tests = [
  {
    item: 0,
    type: 'In order to win, we really need to utilize data due to the fact that it is very cheap.',
    first: 'To win, we need to use data because it is cheap.',
    rows: 6,
    shows: ['8 words shorter', '→ because', 'Leave it out'],
    then: { enter: true, copies: 'To win, we need to use data because it is cheap.' },
  },
  { item: 0, type: 'It is important to note that prices rise. Basically, we wait.', first: 'Prices rise. We wait.' },
  { item: 0, type: 'The majority of the votes were not very clear, e.g. in Ohio.', first: 'Most of the votes were not very clear, e.g. in Ohio.' },
  { item: 0, type: 'it isn’t just cheap, it is really good', first: 'it isn’t just cheap, it is good' },
  { item: 0, type: 'prior', rows: 1, first: 'prior to', shows: '→ before' },
  { item: 0, min: 70 },
  { item: 0, type: 'The cat sat on the mat today.', rows: 0, shows: 'No filler words' },
  { selection: 'We make use of tools', item: 0, first: 'We use tools' },
]
