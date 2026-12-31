const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, n, subtitle) => ({ id: hint, title: money(n), hint, subtitle, icon: 'dollar', copy: n.toFixed(2) })

export default {
  id: 'commission',
  title: 'Commission',
  about: 'The commission on a sale, what is left, and the price to ask to keep an amount.',
  icon: 'percent',
  tags: ['Money'],
  items: [
    {
      title: 'Calculate Commission',
      keywords: ['sales', 'agent', 'fee', 'broker', 'marketplace', 'percentage'],
      args: [
        { name: 'sale', placeholder: 'Sale amount', type: 'number' },
        { name: 'rate', placeholder: 'Commission (%)', type: 'number' },
        { name: 'base', placeholder: 'Fixed fee', type: 'number', optional: true },
      ],
      run({ args }) {
        const [sale, rate, base] = [args.sale, args.rate, args.base].map(Number)
        if (!(sale > 0 && sale < 1e15 && rate >= 0 && rate < 100 && base >= 0)) throw new Error('Enter a sale amount above 0 and a commission from 0 to 99%')
        const fee = (sale * rate) / 100 + base
        return {
          title: `${rate}% of ${money(sale)}`,
          list: [
            row('Commission', fee, base ? `With the fixed ${money(base)}` : undefined),
            row('Left for the seller', sale - fee),
            row(`Ask this to keep ${money(sale)}`, (sale + base) / (1 - rate / 100), 'The price that covers the commission'),
          ],
        }
      },
    },
  ],
}

export const demo = 'commission'
export const tests = [
  { item: 0, args: { sale: 2500, rate: 6 }, rows: 3, first: '150.00', shows: ['2,350.00', '2,659.57'], then: { pick: 0, copies: '150.00' } },
  { item: 0, args: { sale: 100, rate: 10, base: 0.5 }, first: '10.50', shows: ['89.50', '111.67', 'fixed 0.50'] },
  { item: 0, args: { sale: 100, rate: 100 }, fails: 'from 0 to 99%' },
]
