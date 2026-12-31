const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, title, subtitle, icon = 'dollar') => ({ id: hint, title, hint, subtitle, icon, copy: title })
const between = (min, max) => (v) => (v >= min && v <= max ? '' : `Enter a number from ${min} to ${max}`)

export default {
  id: 'cac-ltv',
  title: 'CAC and LTV',
  about: 'What a customer costs to win, what one is worth, and how soon it pays back.',
  icon: 'users',
  tags: ['Money'],
  items: [
    {
      title: 'CAC and LTV',
      keywords: ['customer acquisition cost', 'lifetime value', 'saas', 'payback'],
      run: () => ({
        title: 'CAC and LTV',
        button: 'Calculate',
        form: [
          { name: 'spend', label: 'Sales and marketing cost', type: 'number', placeholder: '20000', check: between(0, 1e12) },
          { name: 'won', label: 'New customers it brought', type: 'number', placeholder: '100', check: between(1, 1e12) },
          { name: 'revenue', label: 'Revenue per customer a month', type: 'number', placeholder: '30', check: between(0.01, 1e9) },
          { name: 'margin', label: 'Gross margin (%)', type: 'number', value: 80, check: between(1, 100) },
          { name: 'churn', label: 'Customers lost a month (%)', type: 'number', value: 3, check: between(0.01, 100) },
        ],
        submit({ spend, won, revenue, margin, churn }) {
          const cac = spend / won
          const profit = (revenue * margin) / 100
          const ltv = profit / (churn / 100)
          const ratio = ltv / cac
          return {
            list: [
              ...(cac ? [row('LTV to CAC', `${ratio.toFixed(1)} : 1`, ratio < 1 ? 'You lose money on each customer' : 'The usual target is 3 : 1 or more', 'scale')] : []),
              row('Cost to win a customer (CAC)', money(cac)),
              row('Lifetime value (LTV)', money(ltv), `${money(profit)} gross profit a month for ${(100 / churn).toFixed(1)} months`),
              row('CAC payback', `${(cac / profit).toFixed(1)} months`, 'Until the gross profit covers the cost', 'clock'),
            ],
          }
        },
      }),
    },
  ],
}

export const demo = 'cac ltv'
export const tests = [
  { item: 0, then: [{ submit: { spend: 20000, won: 100, revenue: 30 }, rows: 4, first: '4.0 : 1', shows: ['200.00', '800.00', '24.00 gross profit a month for 33.3 months', '8.3 months', 'target is 3 : 1'], preview: true }, { pick: 1, copies: '200.00' }] },
  { item: 0, then: { submit: { spend: 20000, won: 100, revenue: 30, churn: 20 }, first: '0.6 : 1', shows: 'You lose money' } },
  { item: 0, then: { submit: { spend: 0, won: 100, revenue: 30 }, rows: 3, first: '0.00' } },
  { item: 0, then: { submit: { spend: 1, won: 0, revenue: 30 }, shows: 'from 1 to' } },
]
