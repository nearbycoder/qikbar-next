const n = (v, digits = 2) => v.toLocaleString(undefined, { maximumFractionDigits: digits })

export default {
  id: 'break-even',
  title: 'Break-Even Point',
  about: 'How many units you must sell to cover your costs or reach a profit.',
  icon: 'chart',
  tags: ['Money'],
  items: [
    {
      title: 'Break-Even Point',
      keywords: ['fixed costs', 'profit', 'contribution margin', 'business'],
      args: [
        { name: 'fixed', placeholder: 'Fixed costs', type: 'number' },
        { name: 'price', placeholder: 'Unit price', type: 'number' },
        { name: 'cost', placeholder: 'Unit cost', type: 'number' },
        { name: 'profit', placeholder: 'Profit (0)', type: 'number', optional: true },
      ],
      run({ args }) {
        const [fixed, price, cost, profit] = [args.fixed, args.price, args.cost, args.profit].map(Number)
        if (!(fixed >= 0 && cost >= 0 && profit >= 0)) throw new Error('Costs and profit can’t be negative')
        const each = price - cost
        if (!(each > 0)) throw new Error('Every sale loses money: the price must be above the cost per unit')
        const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'chart', copy: title })
        const at = (hint, sum) => {
          // Tiny errors of binary fractions must not add a whole unit.
          const units = Math.ceil(+(sum / each).toPrecision(12))
          return row(hint, `${n(units)} unit${units === 1 ? '' : 's'}`, `${n(units * price)} in sales`)
        }
        return {
          title: 'Break-Even Point',
          list: [at('To break even', fixed), ...(profit ? [at(`For a profit of ${n(profit)}`, fixed + profit)] : []), row('Each sale adds', n(each), `${n((100 * each) / price, 1)}% of the price`)],
        }
      },
    },
  ],
}

export const demo = 'break-even point'
const at = (fixed, price, cost, profit) => ({ item: 0, args: { fixed, price, cost, ...(profit && { profit }) } })
export const tests = [
  { ...at(5000, 25, 10), rows: 2, first: '334 units', shows: ['8,350 in sales', '15', '60% of the price'], then: { pick: 0, copies: '334 units' } },
  { ...at(5000, 25, 10, 2500), rows: 3, shows: ['500 units', '12,500 in sales', 'For a profit of 2,500'] },
  { ...at(3, 0.4, 0.1), first: '10 units' },
  { ...at(5, 25, 10), first: '1 unit' },
  { ...at(5000, 10, 10), fails: 'Every sale loses money' },
  { ...at(-1, 10, 5), fails: 'negative' },
]
