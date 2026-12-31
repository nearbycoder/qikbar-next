/** Reads 1,234.50 and 10,99. */
const number = (text) => +text.replace(/[$€£\s]|,(?=\d{3}(\D|$))/g, '').replace(',', '.')
const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const all = (ctx) => ctx.store.get('all') ?? []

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
  const list = all(ctx)
  const total = list.reduce((sum, x) => sum + x.amount, 0)
  return {
    title: `Net Worth: ${money(total)}`,
    placeholder: 'Savings 12000 or Car loan -8000',
    empty: 'Type a name and an amount, such as Savings 12000 or Car loan -8000',
    wait: 0,
    list(query) {
      const [, name, minus, digits, k] = query.trim().match(/^(.*\S) +([-−]?)[$€£]?(\d[\d,]*(?:\.\d+)?)(k?)$/i) ?? []
      const amount = name && number(digits) * (k ? 1000 : 1) * (minus ? -1 : 1)
      if (name)
        return [{ id: 'save', title: `Save ${name}: ${money(amount)}`, icon: 'plus', run: (c) => save(c, [...all(c).filter((x) => x.name.toLowerCase() !== name.toLowerCase()), { name, amount }], `${name} saved`) }]
      const rows = list
        .filter((x) => x.name.toLowerCase().includes(query.trim().toLowerCase()))
        .sort((a, b) => b.amount - a.amount)
        .map((x) => ({
          id: `x ${x.name}`,
          title: x.name,
          hint: money(x.amount),
          section: x.amount < 0 ? 'You owe' : 'You own',
          icon: x.amount < 0 ? 'card' : 'wallet',
          actions: [
            { title: 'Change Amount', icon: 'edit', run: (c) => (c.setQuery(`${x.name} ${x.amount}`), false) },
            { title: 'Delete', icon: 'trash', danger: true, run: (c) => save(c, all(c).filter((y) => y.name !== x.name), `${x.name} deleted`) },
          ],
        }))
      return rows.length && !query ? [{ id: 'total', title: money(total), subtitle: 'Net worth', icon: 'scale', copy: total.toFixed(2) }, ...rows] : rows
    },
  }
}

export default {
  id: 'net-worth',
  title: 'Net Worth',
  about: 'Keep a list of what you own and owe, and see the total. It stays in this browser.',
  icon: 'scale',
  tags: ['Money'],
  items: [{ title: 'Net Worth', keywords: ['assets', 'debts', 'accounts', 'wealth', 'balance'], run: view }],
}

export const demo = 'net worth'
const store = { all: [{ name: 'Car loan', amount: -8000 }, { name: 'Savings', amount: 12000 }] }
export const tests = [
  { item: 0, rows: 0, shows: 'Type a name and an amount', then: [{ type: 'Savings 12,000', first: 'Save Savings: 12,000.00' }, { pick: 0, rows: 2, shows: 'Net Worth: 12,000.00', stores: { all: [{ name: 'Savings', amount: 12000 }] } }] },
  { store, item: 0, rows: 3, first: '4,000.00', shows: ['You owe', 'You own'], then: { pick: 0, copies: '4000.00' } },
  { store, item: 0, type: 'car loan -7.5k', pick: 0, first: '4,500.00', then: { undo: true, first: '4,000.00' } },
  { store, item: 0, select: 'Car loan', action: 'Change', shows: 'Save Car loan: -8,000.00' },
  { store, item: 0, select: 'Car loan', action: 'Delete', stores: { all: [{ name: 'Savings' }] }, shows: 'Net Worth: 12,000.00' },
  { store, item: 0, type: 'sav', rows: 1 },
  {
    store: { all: [{ name: 'Savings', amount: 12000 }, { name: 'Index fund', amount: 34500 }, { name: 'Car', amount: 9000 }, { name: 'Student loan', amount: -11800 }, { name: 'Credit card', amount: -640 }] },
    item: 0, rows: 6, first: '43,060.00', preview: true,
  },
]
