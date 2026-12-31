const money = (cents) => (cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Shares that add up to the total to the cent: those with the largest remainders pay the odd ones. */
function share(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0)
  const exact = weights.map((w) => (total * w) / sum)
  const out = exact.map(Math.floor)
  const order = exact.map((_, i) => i).sort((a, b) => (exact[b] % 1) - (exact[a] % 1))
  for (let i = 0, left = total - out.reduce((a, b) => a + b, 0); i < left; i++) out[order[i]]++
  return out
}

function even(total, people) {
  if (!(total > 0 && total < 1e9)) throw new Error('Enter the total of the bill')
  if (!(Number.isInteger(people) && people >= 2 && people <= 100)) throw new Error('Enter from 2 to 100 people')
  const cents = Math.round(total * 100)
  const less = Math.floor(cents / people)
  const more = cents % people
  const row = (n, v) => ({ title: money(v), subtitle: `${n} ${n > 1 ? 'people pay' : 'person pays'} this`, hint: 'each', icon: 'users', copy: money(v) })
  return more ? [row(people - more, less), row(more, less + 1)] : [row(people, less)]
}

export default {
  id: 'bill-splitter',
  title: 'Bill Splitter',
  about: 'Split a bill evenly, or by what each person had, to the cent.',
  icon: 'users',
  tags: ['Money'],
  items: [
    {
      title: 'Split a Bill',
      keywords: ['share', 'divide', 'restaurant', 'expenses', 'per person', 'evenly'],
      args: [
        { name: 'total', placeholder: 'Total', type: 'number' },
        { name: 'people', placeholder: 'People', type: 'number' },
      ],
      run: ({ args }) => ({ title: `${args.total} for ${args.people}`, list: even(+args.total, +args.people) }),
    },
    {
      title: 'Split a Bill by Order',
      keywords: ['share', 'itemized', 'restaurant', 'fair', 'who had what'],
      run: () => ({
        title: 'Split a Bill by Order',
        button: 'Split',
        form: [
          { name: 'orders', label: 'Who had what', type: 'textarea', placeholder: 'Ann 23.50\nBo 18' },
          { name: 'total', label: 'Total paid', type: 'number', optional: true, help: 'With tax and tip. The extra is shared in proportion.' },
        ],
        submit({ orders, total }) {
          const list = orders.split('\n').filter((l) => l.trim()).map((line) => {
            const [, name, amount] = line.match(/^\s*(.*?)[\s:]+[^\d\s−-]?(\d+(?:\.\d+)?)\s*$/) ?? []
            if (!name || !+amount) throw new Error(`Write “${line.trim().slice(0, 40)}” as a name and an amount: Ann 23.50`)
            return [name, Math.round(amount * 100)]
          })
          const sum = list.reduce((s, [, v]) => s + v, 0)
          const paid = total == null ? sum : Math.round(total * 100)
          if (!(paid > 0 && paid < 1e11)) throw new Error('Enter the total that was paid')
          const parts = share(paid, list.map(([, v]) => v))
          const text = list.map(([name], i) => `${name}: ${money(parts[i])}`)
          return {
            title: `${money(paid)} in All`,
            list: list.map(([name, had], i) => ({ id: `${i}`, title: `${name} pays ${money(parts[i])}`, subtitle: `Had ${money(had)}`, icon: 'user', copy: text[i] })),
            actions: [{ title: 'Copy All', icon: 'copy', run: () => ({ copy: text.join('\n') }) }],
          }
        },
      }),
    },
  ],
  sources: [
    {
      title: 'Bill Splitter',
      match: /^split [^\w\s−-]?\d+(\.\d+)? (by|for|between|among) \d+( people)?$/i,
      top: true,
      search: (query) => even(...query.match(/\d+(\.\d+)?/g).map(Number)),
    },
  ],
}

export const demo = 'split 100 by 3'
export const tests = [
  { query: 'split 100 by 3', rows: 2, first: '33.33', shows: ['2 people pay this', '33.34', '1 person pays this'], then: { pick: 0, copies: '33.33' } },
  { item: 'Split a Bill', args: { total: 90, people: 4 }, rows: 1, first: '22.50', shows: ['90 for 4', '4 people pay this'] },
  {
    item: 'by Order',
    submit: { orders: 'Ann 20\nBo: $10\n\nCy Lee 5.50', total: 42.6 },
    rows: 3,
    shows: ['42.60 in All', 'Ann pays 24.00', 'Bo pays 12.00', 'Cy Lee pays 6.60', 'Had 5.50'],
    then: { action: 'Copy All', copies: 'Ann: 24.00\nBo: 12.00\nCy Lee: 6.60' },
  },
  { item: 'by Order', submit: { orders: 'a 1\nb 1\nc 1', total: 10 }, shows: ['a pays 3.34', 'b pays 3.33', 'c pays 3.33'], then: { pick: 0, copies: 'a: 3.34' } },
  { item: 'by Order', submit: { orders: 'Ann 20\nBo -5' }, fails: 'Write “Bo -5” as' },
  { item: 'by Order', submit: { orders: 'Ann had soup' }, fails: 'Write “Ann had soup” as' },
  { item: 'Split a Bill', args: { total: 90, people: 1 }, fails: 'from 2 to 100 people' },
  { query: 'split 0 by 3', fails: 'total of the bill' },
  { query: 'split screen', rows: 0 },
  { item: 'by Order', submit: { orders: 'Anna 23.50\nBen 18\nCarla 31.20\nDavid 14', total: 104.04 }, rows: 4, shows: ['Anna pays 28.20', 'Carla pays 37.44'], preview: true },
]
