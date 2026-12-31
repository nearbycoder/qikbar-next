const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, title, subtitle, icon = 'percent') => ({ id: hint, title, hint, subtitle, icon, copy: title })

export default {
  id: 'investment-return',
  title: 'Investment Return',
  about: 'Yearly growth rate (CAGR) and total return between two values.',
  icon: 'chart',
  tags: ['Money'],
  items: [
    {
      title: 'Investment Return (CAGR)',
      keywords: ['compound annual growth rate', 'annualized', 'gain', 'performance', 'stock'],
      args: [
        { name: 'start', placeholder: 'Start value', type: 'number' },
        { name: 'end', placeholder: 'End value', type: 'number' },
        { name: 'years', placeholder: 'Years, such as 2.5', type: 'number' },
      ],
      run({ args }) {
        const [start, end, years] = [args.start, args.end, args.years].map(Number)
        if (!(start > 0 && end >= 0 && years > 0 && years <= 200)) throw new Error('Enter a start value above 0, an end value and the years between them')
        const total = end / start
        const yearly = (total ** (1 / years) - 1) * 100
        if (!Number.isFinite(yearly)) throw new Error('This growth is too large to express per year. Enter a longer time.')
        return {
          title: 'Investment Return',
          list: [
            row('Growth a year (CAGR)', `${yearly.toFixed(2)}%`, years < 1 ? 'Less than a year, so take it with care' : 'The steady rate that gives the same result'),
            row('Total return', `${((total - 1) * 100).toFixed(2)}%`, `${total.toFixed(2)} times the start value`),
            row(end < start ? 'Loss' : 'Gain', money(Math.abs(end - start)), undefined, 'dollar'),
            row('In 10 more years', money(end * (1 + yearly / 100) ** 10), 'If the growth went on like this, which nobody can promise', 'chart'),
          ],
        }
      },
    },
  ],
}

export const demo = 'cagr'
export const tests = [
  { item: 0, args: { start: 10000, end: 18000, years: 5 }, preview: true, rows: 4, first: '12.47%', shows: ['80.00%', '1.80 times', '8,000.00', '58,320.00'], then: { pick: 2, copies: '8,000.00' } },
  { item: 0, args: { start: 100, end: 81, years: 2 }, first: '-10.00%', shows: ['-19.00%', 'Loss', '19.00'] },
  { item: 0, args: { start: 100, end: 0, years: 2 }, first: '-100.00%' },
  { item: 0, args: { start: 0, end: 5, years: 2 }, fails: 'a start value above 0' },
]
