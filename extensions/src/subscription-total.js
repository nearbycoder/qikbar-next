const QUERY = /^(.*\S) +[$€£]?(\d[\d,]*(?:\.\d+)?) *[$€£]? *(?:\/|an? |per )? *(w|week|weekly|m|mo|month|monthly|q|quarter|quarterly|y|yr|year|yearly)?$/i
/** Payments a year. */
const TIMES = { week: 52, month: 12, quarter: 4, year: 1 }
/** Reads 1,234.50 and 10,99. */
const number = (text) => +text.replace(/[$€£\s]|,(?=\d{3}(\D|$))/g, '').replace(',', '.')
const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const all = (ctx) => ctx.store.get('all') ?? []
const yearly = (x) => x.price * TIMES[x.per]

/** Save the list, show it again and clear what was typed. */
function save(ctx, list, toast) {
  const before = all(ctx)
  const set = (value) => {
    ctx.store.set('all', value)
    ctx.render(view(ctx))
  }
  set(list)
  ctx.setQuery('')
  ctx.toast({ title: toast, undo: () => set(before) })
  return false
}

function view(ctx) {
  const list = all(ctx).sort((a, b) => yearly(b) - yearly(a))
  const total = list.reduce((sum, x) => sum + yearly(x), 0)
  return {
    title: 'Subscriptions',
    placeholder: 'Music 10.99 or Storage 99 a year',
    empty: 'Type a name and a price, such as Music 10.99 or Storage 99 a year',
    wait: 0,
    list(query) {
      const [, name, digits, unit = 'm'] = query.trim().match(QUERY) ?? []
      if (name) {
        const x = { name, price: number(digits), per: Object.keys(TIMES).find((t) => t[0] === unit[0].toLowerCase()) }
        const rest = (c) => all(c).filter((y) => y.name.toLowerCase() !== name.toLowerCase())
        return [{ id: 'save', title: `Save ${name}: ${money(x.price)} a ${x.per}`, icon: 'plus', run: (c) => save(c, [...rest(c), x], `${name} saved`) }]
      }
      const rows = list
        .filter((x) => x.name.toLowerCase().includes(query.trim().toLowerCase()))
        .map((x) => ({
          id: `x ${x.name}`,
          title: x.name,
          subtitle: `${money(x.price)} a ${x.per}`,
          hint: `${money(yearly(x) / 12)} a month`,
          icon: 'refresh',
          actions: [
            { title: 'Change Price', icon: 'edit', run: (c) => (c.setQuery(`${x.name} ${x.price} a ${x.per}`), false) },
            { title: 'Delete', icon: 'trash', danger: true, run: (c) => save(c, all(c).filter((y) => y.name !== x.name), `${x.name} deleted`) },
          ],
        }))
      return rows.length && !query ? [{ id: 'total', title: `${money(total / 12)} a month`, subtitle: `${money(total)} a year for ${rows.length}`, icon: 'wallet', copy: (total / 12).toFixed(2) }, ...rows] : rows
    },
  }
}

export default {
  id: 'subscription-total',
  title: 'Subscriptions',
  about: 'List your subscriptions and see what they cost a month and a year.',
  icon: 'refresh',
  tags: ['Productivity', 'Money'],
  items: [{ title: 'My Subscriptions', keywords: ['recurring', 'cost', 'streaming', 'monthly', 'total'], run: view }],
}

export const demo = 'subscriptions'
const store = { all: [{ name: 'Music', price: 10.99, per: 'month' }, { name: 'Storage', price: 120, per: 'year' }] }
export const tests = [
  {
    store: { all: [['Music', 10.99, 'month'], ['Films and series', 15.49, 'month'], ['Cloud storage', 99, 'year'], ['Gym', 34, 'month'], ['Newspaper', 60, 'quarter']].map(([name, price, per]) => ({ name, price, per })) },
    item: 0, preview: true, rows: 6, first: '88.73 a month', shows: ['1,064.76 a year for 5', '20.00 a month'],
  },
  {
    item: 0,
    rows: 0,
    shows: 'Type a name and a price',
    then: [
      { type: 'Cloud Storage $99/year', first: 'Save Cloud Storage: 99.00 a year' },
      { pick: 0, rows: 2, first: '8.25 a month', shows: '99.00 a year for 1', stores: { all: [{ name: 'Cloud Storage', price: 99, per: 'year' }] } },
      { type: 'gym 8,00 weekly', pick: 0, rows: 3, first: '42.92 a month', shows: '34.67 a month' },
    ],
  },
  { store, item: 0, first: '20.99 a month', shows: '251.88 a year for 2', then: { pick: 0, copies: '20.99' } },
  { store, item: 0, type: 'music 12', pick: 0, first: '22.00 a month', then: { undo: true, first: '20.99 a month' } },
  { store, item: 0, select: 'Storage', action: 'Change', shows: 'Save Storage: 120.00 a year' },
  { store, item: 0, select: 'Storage', action: 'Delete', rows: 2, first: '10.99 a month', stores: { all: [{ name: 'Music' }] } },
  { item: 0, type: 'Film 12,99 € a month', first: 'Save Film: 12.99 a month' },
  { store, item: 0, type: 'stor', rows: 1, shows: '10.00 a month' },
]
