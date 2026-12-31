const NUMBER = /^\s*([-−+]?)([\d,]*)(?:(\.)(\d*))?(?:\s*(?:e|[x×*]\s*10\s*\^)\s*([-−+]?\d{1,3}))?\s*$/i

/** Digits and the power of ten of the first one, as a plain number. */
const plain = (digits, power) => (power < 0 ? '0.' + '0'.repeat(-power - 1) + digits : digits.slice(0, power + 1).padEnd(power + 1, '0') + (digits.length > power + 1 ? '.' + digits.slice(power + 1) : ''))
const science = (digits, power) => `${digits[0]}${digits[1] ? '.' + digits.slice(1) : ''} × 10^${power}`

function rows(query) {
  const [, sign, left, point, right = '', power = '0'] = query.match(NUMBER) ?? []
  const int = left?.replaceAll(',', '')
  const zeros = `${int}${right}`.search(/[1-9]/)
  if (int === undefined || zeros < 0) return []
  const digits = (int + right).slice(zeros)
  const exponent = int.length - 1 - zeros + +power.replace('−', '-')
  const minus = /[-−]/.test(sign) ? '-' : ''
  const sure = point ? digits : digits.replace(/0+$/, '')
  const count = (n) => `${n} significant figure${n > 1 ? 's' : ''}`
  const out = [
    {
      id: 'count',
      title: count(sure.length),
      subtitle: sure === digits ? `The digits that count are ${digits}` : `Up to ${digits.length} if the zeros at the end were measured. Write a point after them to say so.`,
      copy: String(sure.length),
    },
  ]
  for (let n = Math.min(sure.length - 1, 12); n > 0; n--) {
    // Half goes up. The digits are text, so 1.005 stays exact.
    let kept = String(BigInt(digits.slice(0, n)) + (digits[n] >= '5' ? 1n : 0n))
    const more = kept.length - n
    kept = kept.slice(0, n)
    const text = minus + plain(kept, exponent + more)
    out.push({ id: String(n), title: text, subtitle: minus + science(kept, exponent + more), hint: `Rounded to ${n}`, copy: text })
  }
  return out
}

export default {
  id: 'significant-figures',
  title: 'Significant Figures',
  about: 'Count the significant figures of a number and round it to fewer.',
  icon: '🔬',
  tags: ['Math'],
  items: [
    {
      title: 'Significant Figures',
      keywords: ['sig figs', 'digits', 'round', 'precision', 'rounding'],
      run: () => ({ title: 'Significant Figures', placeholder: '0.004560', empty: 'Type a number above or below zero, such as 0.004560 or 1.20e3', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^(sig ?figs?|significant (figures|digits)) (of |in )?[-−\d.].*$/i, top: true, search: (query) => rows(query.replace(/^[a-z ]+/i, '')) }],
}

export const demo = 'sig figs 0.004560'
export const tests = [
  { query: 'sig figs 0.004560', rows: 4, first: '4 significant figures', shows: ['4560', '0.00456', '0.0046', '0.005', '4.56 × 10^-3'], preview: true, then: { pick: 2, copies: '0.0046' } },
  { item: 0, rows: 0, shows: 'Type a number' },
  { item: 0, type: '1500', first: '2 significant figures', shows: ['Up to 4', '2000', '2 × 10^3'], rows: 2 },
  { item: 0, type: '1500.', first: '4 significant figures' },
  { item: 0, type: '1.005', shows: ['1.01', '1.0'] },
  { item: 0, type: '-9.996', shows: ['-10.0', '-1.00 × 10^1'] },
  { item: 0, type: '6.02e23', first: '3 significant figures', shows: '6.0 × 10^23' },
  { item: 0, type: '7', first: '1 significant figure', rows: 1 },
  { item: 0, type: '0.0', rows: 0 },
  { item: 0, type: 'about 5', rows: 0 },
  { query: 'sig figs', rows: 0 },
]
