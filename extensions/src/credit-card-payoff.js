const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const time = (n) => `${n} month${n > 1 ? 's' : ''}`

/** Months to pay off a balance, and the interest paid on the way. The last payment is the rest. */
function payoff(balance, i, payment) {
  let n = 0
  let interest = 0
  for (; balance > 1e-6; n++) {
    if (n > 1200) throw new Error('This takes more than 100 years')
    interest += balance * i
    balance += balance * i - payment
  }
  return { n, interest }
}

export default {
  id: 'credit-card-payoff',
  title: 'Credit Card Payoff',
  about: 'How long a card balance takes to pay off, and how much sooner if you pay more.',
  icon: 'card',
  tags: ['Money'],
  items: [
    {
      title: 'Credit Card Payoff',
      keywords: ['debt', 'apr', 'interest'],
      args: [
        { name: 'balance', placeholder: 'Balance', type: 'number' },
        { name: 'apr', placeholder: 'APR (%)', type: 'number' },
        { name: 'payment', placeholder: 'Monthly payment', type: 'number' },
      ],
      run({ args }) {
        const [balance, apr, payment] = [args.balance, args.apr, args.payment].map(Number)
        if (!(balance > 0 && balance < 1e12 && apr >= 0 && apr <= 200 && payment > 0)) throw new Error('Enter a balance, an APR from 0 to 200 and a payment')
        const i = apr / 1200
        if (payment <= balance * i) throw new Error(`Pay more than the interest, which is ${money(balance * i)} a month`)
        const now = payoff(balance, i, payment)
        return {
          title: `Paying ${money(payment)} a Month`,
          list: [
            { id: 'time', title: time(now.n), hint: 'Until it is paid off', icon: 'calendar', copy: time(now.n) },
            { id: 'interest', title: money(now.interest), hint: 'Interest', subtitle: 'Estimated, without new purchases', icon: 'dollar', copy: now.interest.toFixed(2) },
            ...[1.25, 1.5, 2].map((x) => {
              const more = payoff(balance, i, payment * x)
              const title = `${money(payment * x)} a month: ${time(more.n)}`
              return { title, section: 'If you pay more', subtitle: `Saves ${money(now.interest - more.interest)} in interest`, icon: 'dollar', copy: title }
            }),
          ],
        }
      },
    },
  ],
}

export const demo = 'credit card payoff'
export const tests = [
  { item: 0, args: { balance: 5000, apr: 20, payment: 200 }, rows: 5, first: '33 months', shows: ['1,522.10', '250.00 a month: 25 months', '400.00 a month: 15 months', 'Saves 868.37 in interest'], then: { pick: 0, copies: '33 months' } },
  { item: 0, args: { balance: 1000, apr: 0, payment: 100 }, first: '10 months', shows: '0.00' },
  { item: 0, args: { balance: 100, apr: 12, payment: 500 }, first: '1 month', shows: '1.00' },
  { item: 0, args: { balance: 5000, apr: 24, payment: 100 }, fails: 'which is 100.00 a month' },
  { item: 0, args: { balance: 5000, apr: 0, payment: 1 }, fails: 'more than 100 years' },
  { item: 0, args: { balance: 5000, apr: -1, payment: 100 }, fails: 'an APR from 0 to 200' },
]
