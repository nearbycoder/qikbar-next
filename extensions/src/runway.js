const money = (n) => Math.round(n).toLocaleString()
const LIMIT = 120

/** Months until the cash is gone, or the lowest it gets if it never is. */
function simulate(cash, spend, income, growth) {
  let low = cash
  for (let m = 0; m < LIMIT; m++) {
    const burn = spend - income
    if (burn > cash) return { months: m + cash / burn }
    if (burn <= 0) return { even: m, low }
    cash -= burn
    low = cash
    income *= 1 + growth / 100
  }
  return { low }
}

function rows({ cash, spend, income = 0, growth = 0 }) {
  const { months, even, low } = simulate(cash, spend, income, growth)
  const burn = spend - income
  const month = (n) => {
    const d = new Date()
    d.setDate(d.getDate() + Math.floor((n * 365.25) / 12))
    return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  }
  const text = months != null ? `${months.toFixed(1)} months` : even != null ? 'You don’t run out' : 'More than 10 years'
  return [
    {
      id: 'months',
      title: text,
      subtitle: months != null ? `The cash is gone in ${month(months)}` : even ? `Income covers the spending from ${month(even)}, with ${money(low)} left` : even === 0 ? 'Income covers the spending already' : undefined,
      hint: 'Runway',
      icon: 'rocket',
      copy: text,
    },
    ...(burn > 0 ? [{ id: 'burn', title: money(burn), subtitle: 'Spending less income this month', hint: 'Net burn', icon: 'fire', copy: burn.toFixed(2) }] : []),
    ...[12, 18, 24].map((n) => {
      // The cash must last in every month before, too: later income comes too late for those.
      let earned = cash
      let most = Infinity
      for (let m = 0; m < n; m++) most = Math.min(most, (earned += income * (1 + growth / 100) ** m) / (m + 1))
      return { id: `${n}`, title: money(most), section: 'What you can spend', subtitle: `Spend at most this a month to last ${n} months`, icon: 'calendar', copy: most.toFixed(2) }
    }),
  ]
}

const between = (min, max) => (v = 0) => (v >= min && v <= max ? '' : `Enter a number from ${min} to ${max}`)

export default {
  id: 'runway',
  title: 'Startup Runway',
  about: 'How many months the cash lasts at your spending, income and growth.',
  icon: 'rocket',
  tags: ['Money'],
  items: [
    {
      title: 'Calculate Runway',
      keywords: ['burn rate', 'startup', 'cash', 'months', 'funding'],
      run: () => ({
        title: 'Runway',
        button: 'Calculate',
        form: [
          { name: 'cash', label: 'Cash in the bank', type: 'number', placeholder: '500000', check: between(1, 1e12) },
          { name: 'spend', label: 'Spending a month', type: 'number', placeholder: '40000', check: between(1, 1e12) },
          { name: 'income', label: 'Income a month', type: 'number', optional: true, check: between(0, 1e12) },
          { name: 'growth', label: 'Income growth a month (%)', type: 'number', optional: true, check: between(0, 100) },
        ],
        submit: (values) => ({ list: rows(values) }),
      }),
    },
  ],
}

export const demo = 'runway'
export const tests = [
  { item: 0, then: [{ submit: { cash: 500000, spend: 40000 }, rows: 5, first: '12.5 months', shows: ['gone in January 2027', '40,000', '41,667', '27,778', '20,833'] }, { pick: 0, copies: '12.5 months' }] },
  { item: 0, then: { submit: { cash: 100000, spend: 20000, income: 10000 }, first: '10.0 months', shows: ['gone in November 2026', '18,333'] } },
  { item: 0, then: { submit: { cash: 100000, spend: 20000, income: 10000, growth: 10 }, first: 'You don’t run out', shows: ['from September 2026, with 54,359 left', '25,937'], hides: '26,1' } },
  { item: 0, then: { submit: { cash: 1000, spend: 5000, income: 1000, growth: 100 }, first: '0.3 months', shows: '2,000', hides: '341,333' } },
  { item: 0, then: { submit: { cash: 1000, spend: 10, income: 20 }, first: 'You don’t run out', shows: 'already', hides: 'Net burn' } },
  { item: 0, then: { submit: { cash: 1000000, spend: 10 }, first: 'More than 10 years' } },
  { item: 0, then: { submit: { cash: 1000, spend: 0 }, shows: 'from 1 to' } },
]
