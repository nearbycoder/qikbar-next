const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, n, subtitle) => ({ id: hint, title: money(n), hint, subtitle, icon: 'dollar', copy: n.toFixed(2) })
const between = (min, max) => (v = 0) => (v >= min && v <= max ? '' : `Enter a number from ${min} to ${max}`)

export default {
  id: 'hourly-rate',
  title: 'Freelance Rate',
  about: 'The hourly and day rate you need for the income you want.',
  icon: 'briefcase',
  tags: ['Money'],
  items: [
    {
      title: 'Freelance Hourly Rate',
      keywords: ['contractor', 'consultant', 'day rate', 'self-employed', 'price', 'calculator'],
      run: () => ({
        title: 'Freelance Rate',
        button: 'Calculate',
        form: [
          { name: 'income', label: 'Income you want a year, before income tax', type: 'number', placeholder: '60000', check: between(1, 1e12) },
          { name: 'costs', label: 'Business costs a year', type: 'number', optional: true, help: 'Software, insurance, equipment, office, pension.', check: between(0, 1e12) },
          { name: 'off', label: 'Weeks off a year', type: 'number', value: 7, help: 'Vacation, public holidays and sick days.', check: between(0, 51) },
          { name: 'hours', label: 'Hours a week you can bill', type: 'number', value: 25, help: 'Sales, email and bookkeeping are not billable.', check: between(1, 100) },
        ],
        submit({ income, costs = 0, off, hours }) {
          const weeks = 52 - off
          const rate = (income + costs) / (weeks * hours)
          return {
            list: [
              row('An hour', rate, `For ${+(weeks * hours).toFixed(1)} billable hours a year`),
              row('A day of 8 hours', rate * 8),
              row('To bill each month', (income + costs) / 12, 'On average'),
              row('An hour with 20% more', rate * 1.2, 'Room for quiet months and discounts'),
            ],
          }
        },
      }),
    },
  ],
}

export const demo = 'freelance rate'
export const tests = [
  { item: 0, then: [{ submit: { income: 60000, costs: 7500 }, rows: 4, first: '60.00', shows: ['1125 billable hours', '480.00', '5,625.00', '72.00'], preview: true }, { pick: 1, copies: '480.00' }] },
  { item: 0, then: { submit: { income: 52000, off: 0, hours: 40 }, first: '25.00' } },
  { item: 0, then: { submit: { income: 52000, off: 52 }, shows: 'from 0 to 51' } },
]
