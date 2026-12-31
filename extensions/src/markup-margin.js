const n = (v) => v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default {
  id: 'markup-margin',
  title: 'Markup and Margin',
  about: 'Selling price, profit, margin and markup from a cost and any one of them.',
  icon: 'tag',
  tags: ['Money'],
  items: [
    {
      title: 'Markup and Margin',
      keywords: ['profit', 'selling price', 'gross', 'retail'],
      args: [
        { name: 'cost', placeholder: 'Cost', type: 'number' },
        { name: 'kind', options: [{ title: 'Margin in %', value: 'margin' }, { title: 'Markup in %', value: 'markup' }, { title: 'Selling price', value: 'price' }] },
        { name: 'value', placeholder: 'Value', type: 'number' },
      ],
      run({ args }) {
        const cost = +args.cost
        const v = +args.value
        if (!(cost > 0)) throw new Error('Enter a cost above zero')
        if (args.kind === 'margin' && v >= 100) throw new Error('A margin stays below 100%, because it is part of the price. You may mean markup.')
        const price = { margin: cost / (1 - v / 100), markup: cost * (1 + v / 100), price: v }[args.kind]
        if (!(price > 0)) throw new Error('That gives no selling price above zero')
        const profit = price - cost
        const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'tag', copy: title })
        return {
          title: `Cost ${n(cost)}`,
          list: [
            row('Selling price', n(price)),
            row(profit < 0 ? 'Loss' : 'Profit', n(Math.abs(profit))),
            row('Margin', `${n((100 * profit) / price)}%`, 'Of the price'),
            row('Markup', `${n((100 * profit) / cost)}%`, 'Of the cost'),
          ],
        }
      },
    },
  ],
}

export const demo = 'markup and margin'
const at = (cost, kind, value) => ({ item: 0, args: { cost, kind, value } })
export const tests = [
  { ...at(60, 'margin', 40), first: '100.00', rows: 4, shows: ['Cost 60.00', '40.00%', '66.67%'], then: { pick: 0, copies: '100.00' } },
  { ...at(60, 'markup', 50), first: '90.00', shows: ['30.00', '33.33%'] },
  { ...at(60, 'price', 45), shows: ['Loss', '15.00', '-33.33%', '-25.00%'] },
  { ...at(60, 'margin', 100), fails: 'You may mean markup' },
  { ...at(0, 'margin', 10), fails: 'above zero' },
  { ...at(60, 'markup', -100), fails: 'no selling price' },
]
