const money = (n) => Math.round(n).toLocaleString()
const row = (hint, n, subtitle) => ({ id: hint, title: money(n), hint, subtitle, icon: 'dollar', copy: String(Math.round(n)) })
const between = (min, max) => (v = 0) => (v >= min && v <= max ? '' : `Enter a number from ${min} to ${max}`)

function plan({ age, retire, saved = 0, monthly = 0, rate, inflation }) {
  const months = Math.round((retire - age) * 12)
  const i = (1 + rate / 100) ** (1 / 12) - 1
  const pot = saved * (1 + i) ** months + monthly * (i ? ((1 + i) ** months - 1) / i : months)
  const today = pot / (1 + inflation / 100) ** (months / 12)
  return {
    title: `Savings at ${retire}`,
    list: [
      row('In today’s money', today, `After ${inflation}% inflation a year`),
      row('Income a month, today’s money', (today * 0.04) / 12, 'Taking out 4% a year: a rule of thumb, not a promise'),
      row(`On the account at ${retire}`, pot, 'Before tax'),
      row('Paid in', saved + monthly * months),
    ],
  }
}

export default {
  id: 'retirement-savings',
  title: 'Retirement Savings',
  about: 'Estimate your savings at retirement in today’s money, and the income they give.',
  icon: 'sun',
  tags: ['Money'],
  items: [
    {
      title: 'Retirement Savings',
      keywords: ['pension', '401k', 'fire', '4% rule'],
      run: () => ({
        title: 'Retirement Savings',
        button: 'Estimate',
        form: [
          { name: 'age', label: 'Your age', type: 'number', placeholder: '35', check: between(1, 100) },
          { name: 'retire', label: 'Retire at', type: 'number', value: 67, check: (v, { age }) => (v > age && v <= 110 ? '' : 'Enter an age above yours, up to 110') },
          { name: 'saved', label: 'Saved so far', type: 'number', optional: true, check: between(0, 1e12) },
          { name: 'monthly', label: 'Monthly deposit', type: 'number', optional: true, check: between(0, 1e12) },
          { name: 'rate', label: 'Return (% a year)', type: 'number', value: 5, check: between(0, 30), help: 'Real returns go up and down.' },
          { name: 'inflation', label: 'Inflation (% a year)', type: 'number', value: 2.5, check: between(0, 30) },
        ],
        submit: plan,
      }),
    },
  ],
}

export const demo = 'retirement'
export const tests = [
  { item: 0, then: [{ submit: { age: 37, saved: 50000, monthly: 500 }, first: '297,385', shows: ['991', '623,785', '230,000', 'Savings at 67'] }, { pick: 0, copies: '297385' }] },
  { item: 0, then: { submit: { age: 66, retire: 67, saved: 1000, monthly: 100, rate: 0, inflation: 0 }, first: '2,200', shows: 'Paid in' } },
  { item: 0, then: { submit: { age: 70 }, shows: 'an age above yours' } },
]
