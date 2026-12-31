const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const short = (n) => String(+n.toPrecision(10))

function rows(query) {
  const [left, right, extra] = query.replace(/^\s*ratio\s*|,(?=\d{3})/gi, '').split('=').map((side) => side.trim().split(/\s*(?::|\/|\bto\b)\s*/))
  if (extra || left.length < 2 || !left.every((n) => n > 0)) return []
  const row = (title, hint) => ({ id: hint, title, hint, copy: title })

  // 16:9 = 1280:x
  if (right) {
    const at = right.findIndex((n) => n > 0)
    if (at < 0 || right.length !== left.length || right.some((n, i) => i !== at && n > 0)) return []
    const all = left.map((n) => short((n * right[at]) / left[at]))
    const rest = all.filter((_, i) => i !== at)
    return [{ ...row(all.join(':'), `Same as ${left.join(':')}`), copy: rest.join(':') }]
  }

  // Shift the decimals out first, so the divisor is exact.
  const digits = Math.max(...left.map((n) => (n.split('.')[1] ?? '').length))
  const whole = left.map((n) => Math.round(n * 10 ** digits))
  const by = whole.reduce(gcd)
  const sum = whole.reduce((a, b) => a + b)
  return [
    row(whole.map((n) => n / by).join(':'), 'Simplest form'),
    ...[whole[0], whole.at(-1)].map((one, i) => row(whole.map((n) => short(n / one)).join(' : '), i ? 'Last is 1' : 'First is 1')),
    row(whole.map((n) => +((n / sum) * 100).toFixed(2) + '%').join(' : '), 'Shares'),
  ]
}

export default {
  id: 'ratio-simplify',
  title: 'Ratio Calculator',
  about: 'Simplify a ratio, or find the missing number in two equal ones.',
  icon: 'scale',
  tags: ['Math'],
  items: [
    {
      title: 'Simplify Ratio',
      keywords: ['proportion', 'reduce', 'scale', 'solve for x'],
      run: () => ({ title: 'Ratio', placeholder: '1920:1080 or 16:9 = 1280:x', empty: 'Type a ratio. Add = 1280:x to find a missing number.', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^ratio [\d., ]+(:|\/|to ).*\d/i, top: true, search: rows }],
}

export const demo = 'ratio 1920:1080'
export const tests = [
  { query: 'ratio 1920:1080', rows: 4, first: '16:9', shows: ['1 : 0.5625', '1.777777778 : 1', '64% : 36%'], then: { pick: 0, copies: '16:9' } },
  { item: 0, rows: 0, shows: 'Type a ratio' },
  { item: 0, type: '6 : 9 : 12', first: '2:3:4' },
  { query: 'ratio 1,920:1,080', first: '16:9' },
  { item: 0, type: '1.5 to 2.25', first: '2:3' },
  { item: 0, type: '16:9 = 1280:x', rows: 1, first: '1280:720', then: { pick: 0, copies: '720' } },
  { item: 0, type: '2:3:5 = ?:6:?', first: '4:6:10' },
  { item: 0, type: '16:9 = x:y', rows: 0 },
  { item: 0, type: '4:0', rows: 0 },
  { item: 0, type: 'wide', rows: 0 },
  { query: '10:30', rows: 0 },
  { query: 'ratio of users', rows: 0 },
]
