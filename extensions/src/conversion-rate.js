const percent = (n) => `${(n * 100).toFixed(2)}%`
const row = (hint, title, subtitle, icon = 'percent') => ({ id: hint, title, hint, subtitle, icon, copy: title })

/** Wilson score interval at 95%: honest for small numbers, too. */
function range(p, n) {
  const z = 1.959964
  const middle = p + z ** 2 / (2 * n)
  const spread = z * Math.sqrt((p * (1 - p)) / n + (z / (2 * n)) ** 2)
  return [middle - spread, middle + spread].map((x) => percent(Math.max(0, x) / (1 + z ** 2 / n)))
}

export default {
  id: 'conversion-rate',
  title: 'Conversion Rate',
  about: 'The share of visitors who buy or sign up, and how sure that number is.',
  icon: 'filter',
  tags: ['Money'],
  items: [
    {
      title: 'Conversion Rate',
      keywords: ['funnel', 'visitors', 'sales', 'signup'],
      args: [
        { name: 'visitors', placeholder: 'Visitors', type: 'number' },
        { name: 'sales', placeholder: 'Conversions', type: 'number' },
        { name: 'value', placeholder: 'Value of one', type: 'number', optional: true },
      ],
      run({ args }) {
        const [visitors, sales, value] = [args.visitors, args.sales, args.value].map(Number)
        if (!(visitors >= 1 && sales >= 0 && sales <= visitors && value >= 0)) throw new Error('Enter the visitors, and conversions that are not more than them')
        const rate = sales / visitors
        const count = (n) => Math.ceil(n - 1e-9).toLocaleString()
        return {
          title: 'Conversion Rate',
          list: [
            row('Conversion rate', percent(rate), sales ? `1 in ${(1 / rate).toLocaleString(undefined, { maximumFractionDigits: 1 })} visitors` : undefined),
            row('Likely range', range(rate, visitors).join(' to '), 'The true rate is in it 95% of the time', 'chart'),
            ...(sales ? [row('For 100 conversions', `${count(100 / rate)} visitors`, undefined, 'users')] : []),
            ...(value ? [row('Value of a visitor', (value * rate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 }), 'Pay less than this for a click', 'dollar')] : []),
          ],
        }
      },
    },
  ],
}

export const demo = 'conversion rate'
export const tests = [
  { item: 0, args: { visitors: 2000, sales: 50, value: 40 }, rows: 4, first: '2.50%', shows: ['1 in 40 visitors', '1.90% to 3.28%', '4,000 visitors', '1.00'], then: { pick: 0, copies: '2.50%' } },
  { item: 0, args: { visitors: 10, sales: 0 }, rows: 2, first: '0.00%', shows: '0.00% to 27.75%' },
  { item: 0, args: { visitors: 10, sales: 11 }, fails: 'not more than them' },
]
