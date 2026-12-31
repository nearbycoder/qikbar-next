/** Reads 1,234.50 and 10,99. */
const number = (text) => +text.replace(/[$€£\s]|,(?=\d{3}(\D|$))/g, '').replace(',', '.')
const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, n, extra) => ({ id: hint, title: money(n), hint, icon: 'dollar', copy: n.toFixed(2), ...extra })
const QUERY = /^[$€£]?(\d[\d,]*(?:\.\d+)?) at (\d+(?:\.\d+)?) ?% (?:for|over) (\d{1,2}) ?(?:y|yrs?|years?)$/i

/** Deposits are made at the end of each month. `times` is how often a year interest is added. */
function rows({ amount, rate, years, monthly = 0, times = 12 }) {
  const i = (1 + rate / 100 / times) ** (times / 12) - 1
  const paid = (m) => amount + monthly * m
  const value = (m) => amount * (1 + i) ** m + monthly * (i ? ((1 + i) ** m - 1) / i : m)
  const months = Math.round(years * 12)
  return [
    row('Final value', value(months), { icon: 'chart' }),
    row('Interest earned', value(months) - paid(months)),
    row('Paid in', paid(months)),
    ...Array.from({ length: Math.floor(years) }, (_, y) =>
      row(`Year ${y + 1}`, value(y * 12 + 12), { section: 'Year by year', keywords: [`year ${y + 1}`], subtitle: `${money(value(y * 12 + 12) - paid(y * 12 + 12))} interest so far` }),
    ),
  ]
}

const between = (min, max) => (v) => (v >= min && v <= max ? '' : `Enter a number from ${min} to ${max}`)

export default {
  id: 'compound-interest',
  title: 'Compound Interest',
  about: 'See what savings grow to, with monthly deposits and a year-by-year list.',
  icon: 'chart',
  tags: ['Money'],
  items: [
    {
      title: 'Compound Interest',
      keywords: ['savings', 'investment', 'growth', 'future value', 'calculator'],
      run: () => ({
        title: 'Compound Interest',
        button: 'Calculate',
        form: [
          { name: 'amount', label: 'Starting amount', type: 'number', value: 10000, check: between(0, 1e12) },
          { name: 'rate', label: 'Interest rate (% a year)', type: 'number', value: 5, check: between(0, 100) },
          { name: 'years', label: 'Years', type: 'number', value: 10, check: between(1, 100) },
          { name: 'monthly', label: 'Monthly deposit', type: 'number', optional: true, check: (v) => between(0, 1e12)(v ?? 0) },
          { name: 'times', label: 'Interest is added', type: 'select', value: '12', options: [{ title: 'Monthly', value: '12' }, { title: 'Quarterly', value: '4' }, { title: 'Yearly', value: '1' }, { title: 'Daily', value: '365' }] },
        ],
        submit: (values) => ({ list: rows(values) }),
      }),
    },
  ],
  sources: [
    {
      title: 'Compound interest, added monthly',
      match: QUERY,
      top: true,
      limit: 3,
      search(query) {
        const [amount, rate, years] = query.match(QUERY).slice(1).map(number)
        return years ? rows({ amount, rate, years }) : []
      },
    },
  ],
}

export const demo = '10000 at 5% for 10 years'
export const tests = [
  { query: '$10,000 at 5% for 10 years', rows: 3, first: '16,470.09', shows: ['6,470.09', 'Interest earned'], then: { pick: 0, copies: '16470.09' } },
  { query: '10000 at 5% for 0 years', rows: 0 },
  { query: '10000 at noon for 10 people', rows: 0 },
  { item: 0, then: { submit: { times: '1' }, first: '16,288.95', rows: 13, shows: ['Year 10', '10,500.00'] } },
  { item: 0, then: { submit: { monthly: 100 }, first: '31,998.32', shows: ['22,000.00', '9,998.32'] } },
  { item: 0, then: { submit: { amount: 1200, rate: 0, monthly: 100, years: 1 }, first: '2,400.00', shows: '0.00 interest so far' } },
  { item: 0, then: { submit: { rate: 500 }, shows: 'Enter a number from 0 to 100' } },
]
