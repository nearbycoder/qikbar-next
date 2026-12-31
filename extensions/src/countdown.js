const all = (ctx) => (ctx.store.get('all') ?? []).sort((a, b) => a.at - b.at)
const two = (n) => String(Math.floor(n)).padStart(2, '0')

function left(at) {
  const s = Math.ceil((at - Date.now()) / 1000)
  if (s <= 0) return 'It is time'
  const days = Math.floor(s / 86400)
  return `${days ? `${days} day${days > 1 ? 's' : ''} ` : ''}${two((s / 3600) % 24)}:${two((s / 60) % 60)}:${two(s % 60)}`
}

function remove(ctx, at, name) {
  const before = all(ctx)
  const set = (list) => {
    ctx.store.set('all', list)
    ctx.render(view)
  }
  set(before.filter((x) => x.at !== at || x.name !== name))
  ctx.toast({ title: `${name} deleted`, undo: () => set(before) })
  return false
}

const view = {
  title: 'Countdowns',
  empty: 'No countdowns. Run “New Countdown” to add one.',
  filter: true,
  async *list(_, ctx) {
    while (!ctx.signal.aborted) {
      yield all(ctx).map(({ name, at }) => ({
        id: name + at,
        title: name,
        subtitle: new Date(at).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' }),
        hint: left(at),
        icon: 'clock',
        run: () => ({ copy: at > Date.now() ? `${left(at)} until ${name}` : `${name}: it is time` }),
        actions: [{ title: 'Delete', icon: 'trash', danger: true, run: (c) => remove(c, at, name) }],
      }))
      await new Promise((done) => setTimeout(done, 1000 - (Date.now() % 1000)))
    }
  },
}

export default {
  id: 'countdown',
  title: 'Countdown',
  about: 'Watch the time run down to launches, trips and other events you save.',
  icon: 'rocket',
  tags: ['Time'],
  items: [
    { title: 'Countdowns', keywords: ['events', 'time left', 'launch', 'vacation'], run: () => view },
    {
      title: 'New Countdown',
      icon: 'plus',
      keywords: ['event', 'add', 'launch', 'date'],
      args: [
        { name: 'name', placeholder: 'Event' },
        { name: 'date', placeholder: 'Date', type: 'date' },
        { name: 'time', placeholder: 'Time (00:00)', optional: true },
      ],
      run(ctx) {
        const { name, date, time } = ctx.args
        const [, h, m] = (time || '0:00').trim().match(/^([01]?\d|2[0-3])[:.]([0-5]\d)$/) ?? []
        if (!h) throw new Error('Write the time like 18:30')
        const at = new Date(`${date}T${two(h)}:${m}`).getTime()
        if (!(at > Date.now())) throw new Error('Choose a date in the future')
        const event = { name: name.trim() || 'Event', at }
        ctx.store.set('all', [...all(ctx).filter((x) => x.at !== at || x.name !== event.name), event])
        return view
      },
    },
  ],
}

export const demo = 'countdowns'
const store = { all: [{ name: 'Trip', at: Date.parse('2026-01-17T15:30:00Z') }, { name: 'Lunch', at: Date.parse('2026-01-15T12:00:02Z') }] }
export const tests = [
  { item: 'Countdowns', rows: 0, shows: 'No countdowns' },
  { item: 'New', args: { name: 'Launch', date: '2026-01-16', time: '18:30' }, rows: 1, first: 'Launch', shows: ['1 day 06:30:00', 'Friday, January 16, 2026 at 6:30 PM'], stores: { all: [{ name: 'Launch', at: Date.parse('2026-01-16T18:30:00Z') }] } },
  { store, item: 'Countdowns', first: 'Lunch', shows: ['00:00:02', '2 days 03:30:00'], then: [{ wait: 1000, shows: ['00:00:01', '2 days 03:29:59'] }, { wait: 2000, shows: 'It is time' }, { pick: 'Trip', copies: '2 days 03:29:57 until Trip' }] },
  { store, now: '2026-01-15T13:00:00Z', item: 'Countdowns', then: { pick: 'Lunch', copies: 'Lunch: it is time' } },
  { store, item: 'Countdowns', select: 'Trip', action: 'Delete', rows: 1, stores: { all: [{ name: 'Lunch' }] }, then: { undo: true, rows: 2 } },
  { item: 'New', args: { name: 'x', date: '2026-01-15' }, fails: 'in the future' },
  { item: 'New', args: { name: 'x', date: '2026-01-17', time: '6 pm' }, fails: 'like 18:30' },
  {
    store: { all: [['Product launch', '2026-01-16T09:00Z'], ['Weekend in Lisbon', '2026-01-23T17:45Z'], ['Concert', '2026-02-14T19:30Z'], ['Summer vacation', '2026-07-04T08:15Z']].map(([name, at]) => ({ name, at: Date.parse(at) })) },
    item: 'Countdowns', rows: 4, first: 'Product launch', shows: ['21:00:00', '8 days 05:45:00'], preview: true,
  },
]
