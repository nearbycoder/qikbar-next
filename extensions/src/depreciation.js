const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** What to write off in year `y` (from 1), when `value` is left on the books. */
const METHODS = {
  'Straight line': ({ cost, rest, years }) => (cost - rest) / years,
  // Never below the final value; the last year takes what is left.
  'Double declining balance': ({ rest, years }, y, value) => (y === years ? value - rest : Math.min((value * 2) / years, value - rest)),
  'Sum of the years’ digits': ({ cost, rest, years }, y) => ((cost - rest) * (years - y + 1)) / ((years * (years + 1)) / 2),
}

function schedule(input) {
  const { cost, years, method } = input
  let value = cost
  let table = 'Year\tDepreciation\tValue'
  const list = Array.from({ length: years }, (_, i) => {
    const amount = METHODS[method](input, i + 1, value)
    // The sum may miss 0 by a rounding error.
    value = Math.max(0, value - amount)
    table += `\n${i + 1}\t${amount.toFixed(2)}\t${value.toFixed(2)}`
    return { title: `Year ${i + 1}: ${money(amount)}`, subtitle: `${money(value)} left`, icon: 'chart', copy: amount.toFixed(2) }
  })
  return { title: method, list, actions: [{ title: 'Copy Table', icon: 'table', run: () => ({ copy: table }) }] }
}

export default {
  id: 'depreciation',
  title: 'Depreciation',
  about: 'Write off an asset over its life by three methods, year by year.',
  icon: 'chart',
  tags: ['Money'],
  items: [
    {
      title: 'Depreciation Schedule',
      keywords: ['asset', 'write off', 'book value'],
      run: () => ({
        title: 'Depreciation',
        button: 'Calculate',
        form: [
          { name: 'cost', label: 'Cost', type: 'number', placeholder: '10000', check: (v) => (v > 0 ? '' : 'Enter a cost above 0') },
          { name: 'rest', label: 'Value at the end', type: 'number', value: 0, check: (v, { cost }) => (v >= 0 && v < cost ? '' : 'Enter a value below the cost') },
          { name: 'years', label: 'Years of use', type: 'number', value: 5, check: (v) => (v >= 1 && v <= 50 && v % 1 === 0 ? '' : 'Enter whole years from 1 to 50') },
          { name: 'method', label: 'Method', type: 'select', value: 'Straight line', options: Object.keys(METHODS) },
        ],
        submit: schedule,
      }),
    },
  ],
}

export const demo = 'depreciation'
export const tests = [
  { item: 0, then: [{ submit: { cost: 10000, rest: 1000 }, rows: 5, first: 'Year 1: 1,800.00', shows: ['8,200.00 left', '1,000.00 left'], preview: true }, { pick: 4, copies: '1800.00' }] },
  { item: 0, then: [{ submit: { cost: 10000, rest: 1000, method: 'Double declining balance' }, first: 'Year 1: 4,000.00', shows: ['Year 2: 2,400.00', 'Year 3: 1,440.00', 'Year 4: 864.00', 'Year 5: 296.00', '1,000.00 left'] }, { action: 'Table', copies: /^Year\tDepreciation\tValue\n1\t4000\.00\t6000\.00\n/ }] },
  { item: 0, then: { submit: { cost: 10000, rest: 1000, method: 'Sum of the years’ digits' }, first: 'Year 1: 3,000.00', shows: ['Year 2: 2,400.00', 'Year 5: 600.00'] } },
  { item: 0, then: { submit: { cost: 100, rest: 100 }, shows: 'below the cost' } },
  { item: 0, then: { submit: { cost: 100, years: 2.5 }, shows: 'whole years' } },
]
