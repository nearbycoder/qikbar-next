const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, n, extra) => ({ id: hint, title: money(n), hint, icon: 'dollar', copy: n.toFixed(2), ...extra })
const between = (min, max) => (v = 0) => (v >= min && v <= max ? '' : `Enter a number from ${min} to ${max}`)

function rows({ price, down = 0, rate, years, costs = 0 }) {
  if (down >= price) throw new Error('The down payment covers the whole price')
  const loan = price - down
  const n = Math.round(years * 12)
  const i = rate / 1200
  const payment = i ? (loan * i) / (1 - (1 + i) ** -n) : loan / n
  /** What is still owed after `m` payments. */
  const left = (m) => Math.max(0, i ? loan * (1 + i) ** m - (payment * ((1 + i) ** m - 1)) / i : loan - payment * m)
  return [
    row('Monthly cost', payment + costs / 12, { icon: 'home', subtitle: costs ? 'With tax and insurance' : 'Without tax and insurance' }),
    row('Loan payment', payment, { subtitle: 'Principal and interest' }),
    row('Total interest', payment * n - loan, { subtitle: `Over ${n} payments` }),
    row('Loan', loan, { subtitle: `${((loan / price) * 100).toFixed(1)}% of the price` }),
    ...Array.from({ length: Math.ceil(years) }, (_, y) => {
      const end = Math.min(n, y * 12 + 12)
      const principal = left(y * 12) - left(end)
      return row(`Year ${y + 1}`, left(end), {
        section: 'Still owed after',
        keywords: [`year ${y + 1}`],
        subtitle: `Paid ${money(principal)} off the loan and ${money(payment * (end - y * 12) - principal)} interest`,
      })
    }),
  ]
}

export default {
  id: 'mortgage',
  title: 'Mortgage Calculator',
  about: 'Monthly cost of a home loan, total interest and the balance year by year.',
  icon: 'home',
  tags: ['Money'],
  items: [
    {
      title: 'Mortgage Calculator',
      keywords: ['home loan', 'house', 'amortization', 'payment', 'down payment'],
      run: () => ({
        title: 'Mortgage',
        button: 'Calculate',
        form: [
          { name: 'price', label: 'Home price', type: 'number', placeholder: '400000', check: between(1, 1e12) },
          { name: 'down', label: 'Down payment', type: 'number', optional: true, check: between(0, 1e12) },
          { name: 'rate', label: 'Interest rate (% a year)', type: 'number', placeholder: '6.5', check: between(0, 100) },
          { name: 'years', label: 'Years', type: 'number', value: 30, check: between(1, 50) },
          { name: 'costs', label: 'Property tax and insurance a year', type: 'number', optional: true, check: between(0, 1e12) },
        ],
        submit: (values) => ({ list: rows(values) }),
      }),
    },
  ],
}

export const demo = 'mortgage'
export const tests = [
  {
    item: 0,
    then: [
      { submit: { price: 400000, down: 80000, rate: 6.5, costs: 6000 }, rows: 34, first: '2,522.62', shows: ['2,022.62', '408,142.36', '80.0% of the price', '316,423.28', 'Paid 3,576.72 off the loan and 20,694.69 interest'] },
      { pick: 0, copies: '2522.62' },
    ],
  },
  { item: 0, then: [{ submit: { price: 120000, rate: 0, years: 10 }, first: '1,000.00' }, { type: 'year 10', shows: 'Year 10', hides: 'Year 2' }] },
  { item: 0, then: { submit: { price: 1000, down: 1000, rate: 5 }, fails: 'covers the whole price' } },
  { item: 0, then: { submit: { price: 1000, rate: 5, years: 0 }, shows: 'from 1 to 50' } },
]
