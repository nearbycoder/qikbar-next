const gcd = (a, b) => (b ? gcd(b, a % b) : a)

function rows(query) {
  const numbers = (query.match(/\d+/g) ?? []).map(BigInt)
  if (!numbers[1] || numbers.some((n) => !n) || /[-.]\d/.test(query)) return []
  const most = numbers.reduce(gcd)
  const row = (title, hint) => ({ id: hint, title: `${title}`, hint, copy: `${title}` })
  const out = [
    { ...row(most, 'Greatest common divisor'), subtitle: most === 1n ? 'They share no factor' : `${numbers.join(', ')} = ${most} × ${numbers.map((n) => n / most).join(', ')}` },
    row(numbers.reduce((a, b) => (a / gcd(a, b)) * b), 'Least common multiple'),
  ]
  return /^lc/i.test(query) ? out.reverse() : out
}

export default {
  id: 'gcd-lcm',
  title: 'GCD and LCM',
  about: 'Find the greatest common divisor and least common multiple of whole numbers.',
  icon: 'calculator',
  tags: ['Math'],
  items: [
    {
      title: 'GCD and LCM',
      keywords: ['greatest common divisor', 'factor', 'gcf', 'hcf', 'least common multiple', 'lowest', 'denominator', 'lcd'],
      run: () => ({ title: 'GCD and LCM', placeholder: '12 18 30', empty: 'Type two or more whole numbers above 0, separated by spaces', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^(gcd|gcf|hcf|lcm|lcd)( of)?[ (]+\d+[\d\s,and&)]*$/i, top: true, search: rows }],
}

export const demo = 'gcd 12 18'
export const tests = [
  { query: 'gcd 12 18', rows: 2, first: '6', shows: ['36', '12, 18 = 6 × 2, 3'], then: { pick: 0, copies: '6' } },
  { query: 'lcm(4, 6, 10)', first: '60', then: { pick: 0, copies: '60' } },
  { item: 0, rows: 0, shows: 'two or more whole numbers' },
  { item: 0, type: '35 and 64', first: '1', shows: ['share no factor', '2240'] },
  { item: 0, type: '123456789012 987654321098', shows: '60966315568292943087588' },
  { item: 0, type: '12', rows: 0 },
  { item: 0, type: '1.5 3', rows: 0 },
  { item: 0, type: '0 8', rows: 0 },
  { query: 'lcd screens', rows: 0 },
]
