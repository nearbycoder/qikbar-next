const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, n) => ({ id: hint, title: money(n), hint, icon: 'dollar', copy: n.toFixed(2) })
const positive = (v) => (v == null || (v > 0 && v < 1e12) ? '' : 'Enter a number above 0')
const count = (n, unit) => (n ? `${n} ${unit}${n > 1 ? 's' : ''}` : '')

/** Deposits are made at the end of each month. */
function plan({ goal, saved = 0, rate = 0, years, monthly }) {
  if (saved >= goal) throw new Error('You have reached this goal already')
  if (!years === !monthly) throw new Error('Fill in the years or the monthly deposit, not both')
  const i = rate / 1200
  let months = Math.max(1, Math.round(years * 12))
  if (years) monthly = Math.max(0, i ? ((goal - saved * (1 + i) ** months) * i) / ((1 + i) ** months - 1) : (goal - saved) / months)
  // A tiny step back, so that rounding errors don't add a month.
  else months = Math.ceil((i ? Math.log((goal * i + monthly) / (saved * i + monthly)) / Math.log1p(i) : (goal - saved) / monthly) - 1e-9)
  const time = [count(Math.floor(months / 12), 'year'), count(months % 12, 'month')].filter(Boolean).join(' ')
  const end = new Date()
  end.setDate(1)
  end.setMonth(end.getMonth() + months)
  const when = { id: 'time', title: time, hint: 'Time needed', icon: 'calendar', copy: time }
  if (!isNaN(end)) when.subtitle = `Reached in ${end.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}`
  const list = [row('Save each month', monthly), when, row('Save each week', (monthly * 12) / 52), row('Paid in from now on', monthly * months)]
  if (!years) list.unshift(list.splice(1, 1)[0])
  return { title: `Goal: ${money(goal)}`, list }
}

export default {
  id: 'savings-goal',
  title: 'Savings Goal',
  about: 'How much to save each month for a goal, or how long it will take.',
  icon: 'flag',
  tags: ['Money'],
  items: [
    {
      title: 'Plan a Savings Goal',
      keywords: ['save', 'target', 'deposit', 'monthly', 'calculator'],
      run: () => ({
        title: 'Savings Goal',
        button: 'Calculate',
        form: [
          { name: 'goal', label: 'Goal', type: 'number', placeholder: '20000', check: positive },
          { name: 'years', label: 'Years', type: 'number', optional: true, help: 'To see what to save each month.', check: (v) => (v == null || (v > 0 && v <= 100) ? '' : 'Enter up to 100 years') },
          { name: 'monthly', label: 'Monthly deposit', type: 'number', optional: true, help: 'Or this one, to see how long it takes.', check: positive },
          { name: 'saved', label: 'Saved so far', type: 'number', optional: true, check: (v) => (v < 0 ? 'Enter 0 or more' : '') },
          { name: 'rate', label: 'Interest rate (% a year)', type: 'number', optional: true, check: (v) => (v < 0 || v > 100 ? 'Enter 0 to 100' : '') },
        ],
        submit: plan,
      }),
    },
  ],
}

export const demo = 'savings goal'
export const tests = [
  { item: 0, then: { submit: { goal: 12000, years: 2 }, first: '500.00', shows: ['2 years', 'Reached in January 2028', '115.38'] } },
  { item: 0, then: [{ submit: { goal: 20000, years: 5, saved: 2000, rate: 4 }, first: '264.83' }, { pick: 0, copies: '264.83' }] },
  { item: 0, then: { submit: { goal: 1200, monthly: 100 }, first: '1 year', shows: '1,200.00' } },
  { item: 0, then: { submit: { goal: 20000, monthly: 300, rate: 4 }, first: '5 years 1 month' } },
  { item: 0, then: { submit: { goal: 1000, years: 10, saved: 990, rate: 5 }, first: '0.00' } },
  { item: 0, then: { submit: { goal: 1000 }, fails: 'Fill in the years or the monthly deposit' } },
  { item: 0, then: { submit: { goal: 1000, saved: 1000, years: 1 }, fails: 'reached this goal already' } },
  { item: 0, then: { submit: { goal: -5, years: 1 }, shows: 'above 0' } },
]
