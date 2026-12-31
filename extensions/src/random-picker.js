function shuffle(list) {
  const out = [...list]
  for (let i = out.length; i > 1; ) {
    // 32 random bits over at most a few thousand entries: the bias is far below anything noticeable.
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % i--
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** One entry per line, or separated by commas when there is a single line. */
const parse = (text) => text.trim().split(/\n/.test(text.trim()) ? '\n' : ',').map((x) => x.trim()).filter(Boolean)

function view(entries, count) {
  const order = shuffle(entries)
  const picked = order.slice(0, count)
  return {
    title: 'Picked at Random',
    list: order.map((title, i) => ({
      id: `${i}`,
      title: title.slice(0, 200),
      icon: i < count ? 'star' : 'minus',
      section: i < count ? 'Picked' : 'Left over',
      copy: title,
    })),
    actions: [
      { title: 'Pick Again', icon: 'refresh', run: (ctx) => (ctx.render(view(entries, count)), false) },
      { title: 'Copy the Picks', icon: 'copy', run: () => ({ copy: picked.join('\n') }) },
    ],
  }
}

export default {
  id: 'random-picker',
  title: 'Random Picker',
  about: 'Pick one or more winners from a list of names or options.',
  icon: 'star',
  tags: ['Fun'],
  items: [
    {
      title: 'Pick at Random',
      keywords: ['choose', 'decide', 'raffle', 'winner', 'draw', 'names', 'lots', 'shuffle', 'giveaway', 'wheel'],
      run: ({ store }) => ({
        title: 'Pick at Random',
        button: 'Pick',
        form: [
          { name: 'entries', label: 'Pick from', type: 'textarea', placeholder: 'Pizza, sushi, tacos', value: store.get('entries') ?? '', help: 'One per line, or with commas. Kept in this browser.' },
          { name: 'count', label: 'How many', type: 'number', value: 1 },
        ],
        submit({ entries, count }) {
          const list = parse(entries)
          if (list.length < 2) throw new Error('Enter at least two things to pick from')
          if (!(count >= 1 && count <= list.length)) throw new Error(`Pick from 1 to ${list.length} of them`)
          store.set('entries', entries)
          return view(list, Math.floor(count))
        },
      }),
    },
  ],
}

export const demo = 'pick at random'
export const tests = [
  {
    item: 0,
    submit: { entries: 'Pizza, Sushi,  Tacos , Ramen,' },
    rows: 4,
    shows: ['Picked', 'Left over', 'Pizza', 'Sushi', 'Tacos', 'Ramen'],
    check: ({ rows }) => rows.filter((r) => r.section === 'Picked').length === 1,
    stores: { entries: 'Pizza, Sushi,  Tacos , Ramen,' },
    then: [{ action: 'Pick Again', rows: 4 }, { action: 'Copy the Picks', copies: /^(Pizza|Sushi|Tacos|Ramen)$/ }],
  },
  { item: 0, submit: { entries: 'Doe, Jane\nRoe, Rick\nPoe, Ed', count: 2 }, rows: 3, then: { action: 'Copy the Picks', copies: /^\w+, \w+\n\w+, \w+$/ } },
  { store: { entries: 'x\ny' }, item: 0, submit: {}, rows: 2 },
  { item: 0, submit: { entries: 'Ann' }, fails: 'at least two' },
  { item: 0, submit: { entries: 'a,b', count: 3 }, fails: 'from 1 to 2' },
]
