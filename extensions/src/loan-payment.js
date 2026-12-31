/** Reads 1,234.50 and 10,99. */
const number = (text) => +text.replace(/[$€£\s]|,(?=\d{3}(\D|$))/g, '').replace(',', '.')
const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, n, subtitle) => ({ id: hint, title: money(n), hint, subtitle, icon: 'dollar', copy: n.toFixed(2) })
const QUERY = /^loan (?:of )?[$€£]?([\d.,]+)(k?) (?:at )?([\d.]+) ?% (?:for )?(\d+ ?[my][a-z]*)$/i

/** "5", "5 years" or "60 months" in months. */
const months = (text) => {
  const [, n, m] = text.match(/^ *(\d+(?:\.\d+)?) *(m?)/i) ?? []
  return Math.round(n * (m ? 1 : 12))
}

function rows(amount, rate, n) {
  if (!(amount > 0 && amount < 1e15 && rate >= 0 && rate <= 200 && n >= 1 && n <= 1200)) throw new Error('Enter an amount, a rate such as 6.5 and a term such as 5 years')
  const i = rate / 1200
  const payment = i ? (amount * i) / (1 - (1 + i) ** -n) : amount / n
  return [
    row('Monthly payment', payment, `${n} payments`),
    row('Total interest', payment * n - amount),
    row('Total to pay back', payment * n),
  ]
}

export default {
  id: 'loan-payment',
  title: 'Loan Payment',
  about: 'Monthly payment and total interest of a loan with a fixed rate.',
  icon: 'dollar',
  tags: ['Money'],
  items: [
    {
      title: 'Loan Payment',
      keywords: ['car', 'auto', 'interest'],
      args: [
        { name: 'amount', placeholder: 'Loan amount', type: 'number' },
        { name: 'rate', placeholder: 'Rate (% a year)', type: 'number' },
        { name: 'term', placeholder: '5 years or 60 months' },
      ],
      run: ({ args }) => ({ title: `Loan of ${money(+args.amount)}`, list: rows(+args.amount, +args.rate, months(args.term)) }),
    },
  ],
  sources: [
    {
      title: 'Loan',
      match: QUERY,
      top: true,
      search(query) {
        const [, amount, k, rate, term] = query.match(QUERY)
        return rows(number(amount) * (k ? 1000 : 1), +rate, months(term))
      },
    },
  ],
}

export const demo = 'loan 20000 at 6% for 5 years'
export const tests = [
  { query: 'loan 20000 at 6% for 5 years', rows: 3, first: '386.66', shows: ['60 payments', '3,199.36', '23,199.36'], then: { pick: 0, copies: '386.66' } },
  { query: 'loan $20k 6% 60 months', first: '386.66' },
  { query: 'loan 1200 at 0% for 1 year', first: '100.00' },
  { query: 'loan 20000 at 6% for 5 people', rows: 0 },
  { query: 'loan agreement', rows: 0 },
  { item: 0, args: { amount: 20000, rate: 6, term: '60 months' }, first: '386.66' },
  { item: 0, args: { amount: 20000, rate: 6, term: 'long' }, fails: 'a term such as 5 years' },
]
