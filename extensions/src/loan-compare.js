const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const between = (min, max) => (v = 0) => (v >= min && v <= max ? '' : `Enter a number from ${min} to ${max}`)

function offer(name, amount, rate, years, fees = 0) {
  const n = Math.round(years * 12)
  const i = rate / 1200
  const payment = i ? (amount * i) / (1 - (1 + i) ** -n) : amount / n
  return { name, payment, n, fees, cost: payment * n + fees - amount }
}

function compare(v) {
  const offers = [offer('Loan A', v.amount, v.rateA, v.yearsA, v.feesA), offer('Loan B', v.amount, v.rateB, v.yearsB, v.feesB)]
  const [best, other] = [...offers].sort((a, b) => a.cost - b.cost)
  const saved = other.cost - best.cost
  const monthly = other.payment - best.payment
  const verdict = saved < 0.005 ? 'Both cost the same' : `${best.name} costs ${money(saved)} less`
  const text = Math.abs(monthly) < 0.005 ? 'The monthly payment is the same' : `Its payment is ${money(Math.abs(monthly))} a month ${monthly > 0 ? 'lower' : 'higher'}`
  return {
    title: `Loan of ${money(v.amount)}`,
    list: [
      { id: 'verdict', title: verdict, subtitle: saved < 0.005 ? undefined : text, icon: 'check', copy: verdict },
      ...offers.map((o) => ({
        id: o.name,
        title: `${o.name}: ${money(o.payment)} a month`,
        subtitle: `${o.n} payments${o.fees ? ` and ${money(o.fees)} in fees` : ''}`,
        hint: `Costs ${money(o.cost)}`,
        icon: 'dollar',
        copy: `${o.name}: ${money(o.payment)} a month for ${o.n} months, ${money(o.cost)} in interest and fees`,
      })),
    ],
  }
}

export default {
  id: 'loan-compare',
  title: 'Compare Loans',
  about: 'Put two loan offers side by side: payment, interest, fees and which is cheaper.',
  icon: 'scale',
  tags: ['Money'],
  items: [
    {
      title: 'Compare Two Loans',
      keywords: ['offers', 'refinance', 'interest', 'cheaper'],
      run: () => ({
        title: 'Compare Loans',
        button: 'Compare',
        form: [
          { name: 'amount', label: 'Loan amount', type: 'number', placeholder: '20000', check: between(1, 1e12) },
          ...['A', 'B'].flatMap((x) => [
            { name: `rate${x}`, label: `Loan ${x}: interest rate (% a year)`, type: 'number', check: between(0, 100) },
            { name: `years${x}`, label: `Loan ${x}: years`, type: 'number', check: between(0.1, 100) },
            { name: `fees${x}`, label: `Loan ${x}: fees`, type: 'number', optional: true, check: between(0, 1e12) },
          ]),
        ],
        submit: compare,
      }),
    },
  ],
}

export const demo = 'compare loans'
const offers = { amount: 20000, rateA: 6, yearsA: 5, rateB: 5, yearsB: 4, feesB: 300 }
export const tests = [
  {
    item: 0,
    then: [
      { submit: offers, preview: true, rows: 3, first: 'Loan B costs 791.24 less', shows: ['payment is 73.93 a month higher', 'Loan A: 386.66 a month', 'Costs 3,199.36', 'Loan B: 460.59 a month', '48 payments and 300.00 in fees', 'Costs 2,408.12'] },
      { pick: 1, copies: 'Loan A: 386.66 a month for 60 months, 3,199.36 in interest and fees' },
    ],
  },
  { item: 0, then: { submit: { ...offers, rateB: 6, yearsB: 5, feesB: 0 }, first: 'Both cost the same' } },
  { item: 0, then: { submit: { ...offers, rateB: 6, yearsB: 5, feesB: 100 }, first: 'Loan A costs 100.00 less', shows: 'payment is the same' } },
  { item: 0, then: { submit: { ...offers, yearsA: 0 }, shows: 'from 0.1 to 100' } },
]
