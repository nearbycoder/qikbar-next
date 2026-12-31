const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, title, subtitle, icon = 'percent') => ({ id: hint, title, hint, subtitle, icon, copy: title })

export default {
  id: 'roi',
  title: 'ROI Calculator',
  about: 'Return on investment of money spent, as a percentage and a profit.',
  icon: 'percent',
  tags: ['Money'],
  items: [
    {
      title: 'Return on Investment (ROI)',
      keywords: ['profit', 'campaign', 'roas', 'return', 'calculator'],
      args: [
        { name: 'cost', placeholder: 'Cost', type: 'number' },
        { name: 'back', placeholder: 'Money it brought in', type: 'number' },
        { name: 'months', placeholder: 'Months it took', type: 'number', optional: true },
      ],
      run({ args }) {
        const [cost, back, months] = [args.cost, args.back, args.months].map(Number)
        if (!(cost > 0 && back >= 0 && months >= 0)) throw new Error('Enter a cost above 0 and the money it brought in')
        const percent = (n) => `${(n * 100).toLocaleString(undefined, { maximumFractionDigits: 1 })}%`
        const yearly = (back / cost) ** (12 / months) - 1
        return {
          title: 'Return on Investment',
          list: [
            row('ROI', percent(back / cost - 1), 'Profit divided by cost'),
            row(back < cost ? 'Loss' : 'Profit', money(Math.abs(back - cost)), undefined, 'dollar'),
            row('Back for each 1 spent', money(back / cost), 'In advertising: ROAS', 'dollar'),
            ...(months && yearly < 1e4 ? [row('ROI a year', percent(yearly), 'If it went on like this')] : []),
          ],
        }
      },
    },
  ],
}

export const demo = 'roi'
export const tests = [
  { item: 0, args: { cost: 2000, back: 5000 }, rows: 3, first: '150%', shows: ['3,000.00', 'Profit', '2.50'], then: { pick: 0, copies: '150%' } },
  { item: 0, args: { cost: 1000, back: 1100, months: 6 }, rows: 4, shows: ['10%', '21%'] },
  { item: 0, args: { cost: 800, back: 600 }, first: '-25%', shows: ['Loss', '200.00'] },
  { item: 0, args: { cost: 0, back: 600 }, fails: 'a cost above 0' },
]
