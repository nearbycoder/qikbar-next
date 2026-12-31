const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, n, subtitle) => ({ id: hint, title: money(n), hint, subtitle, icon: 'dollar', copy: n.toFixed(2) })

export default {
  id: 'inflation-adjust',
  title: 'Inflation Calculator',
  about: 'What an amount will cost, or be worth, after years of inflation at a rate you enter.',
  icon: 'dollar',
  tags: ['Money'],
  items: [
    {
      title: 'Adjust for Inflation',
      keywords: ['calculator', 'buying power', 'purchasing', 'prices', 'real value', 'cpi'],
      args: [
        { name: 'amount', placeholder: 'Amount', type: 'number' },
        { name: 'rate', placeholder: 'Inflation (% a year)', type: 'number' },
        { name: 'years', placeholder: 'Years', type: 'number' },
      ],
      run({ args }) {
        const [amount, rate, years] = [args.amount, args.rate, args.years].map(Number)
        if (!(amount > 0 && amount < 1e15 && rate > -50 && rate <= 1000 && years > 0 && years <= 100)) throw new Error('Enter an amount, a rate such as 3 and up to 100 years')
        const factor = (1 + rate / 100) ** years
        const time = `${years} year${years === 1 ? '' : 's'}`
        const change = `${Math.abs((1 / factor - 1) * 100).toFixed(1)}%`
        return {
          title: `${money(amount)} at ${rate}% Inflation`,
          list: [
            row('Same things later', amount * factor, `What ${money(amount)} buys now costs this in ${time}`),
            row('Worth in today’s money', amount / factor, `What ${money(amount)} will buy in ${time}`),
            { id: 'change', title: change, hint: factor < 1 ? 'Buying power gained' : 'Buying power lost', icon: 'percent', copy: change },
          ],
        }
      },
    },
  ],
}

export const demo = 'inflation'
export const tests = [
  { item: 0, args: { amount: 1000, rate: 3, years: 10 }, rows: 3, first: '1,343.92', shows: ['744.09', '25.6%', 'Buying power lost'], preview: true, then: { pick: 1, copies: '744.09' } },
  { item: 0, args: { amount: 100, rate: -2, years: 1 }, first: '98.00', shows: ['2.0%', 'gained', 'in 1 year\n'] },
  { item: 0, args: { amount: 100, rate: 3, years: 0 }, fails: 'up to 100 years' },
]
