// Yes, no, and not now.
const ANSWERS = [
  'Yes, no doubt about it', 'Yes, and sooner than you think', 'The stars nod', 'Everything leans that way', 'Go for it', 'A small yes, but a yes', 'If you do your part, yes',
  'No, and that is good news', 'Not this time', 'The odds look thin', 'Better not', 'Only in a dream', 'A polite no',
  'Too foggy, shake once more', 'Sleep on it', 'Even I can’t tell yet', 'Flip a coin and watch your heart', 'Ask someone wiser', 'It depends on tomorrow',
]

function shake(question) {
  const answer = ANSWERS[Math.floor(Math.random() * ANSWERS.length)]
  return {
    title: 'Magic 8 Ball',
    detail: `# 🎱 ${answer}\n\n${question}`,
    copy: question ? `${question} ${answer}.` : answer,
    actions: [{ title: 'Shake Again', icon: 'refresh', run: (ctx) => (ctx.render(shake(question)), false) }],
  }
}

export default {
  id: 'magic-8-ball',
  title: 'Magic 8 Ball',
  about: 'Ask a yes or no question and let fate decide.',
  icon: '🎱',
  tags: ['Fun'],
  items: [
    {
      title: 'Ask the Magic 8 Ball',
      keywords: ['fortune', 'decide', 'answer', 'fate', 'yes or no'],
      args: [{ name: 'question', placeholder: 'A yes or no question', optional: true }],
      run: ({ args }) => shake(args.question.trim()),
    },
  ],
}

export const demo = 'magic 8 ball'
export const tests = [
  { item: 0, args: { question: 'Will it rain?' }, shows: [/# 🎱 [A-Z]/, 'Will it rain?'], then: { enter: true, copies: /^Will it rain\? [A-Z].+[a-z]\.$/ } },
  { item: 0, shows: '# 🎱', then: { enter: true, copies: /^[A-Z][^?]+[a-z]$/ } },
  { seed: 1, item: 0, args: { question: 'Now?' }, then: { action: 'Shake Again', shows: ['# 🎱', 'Now?'], closed: false } },
]
