// Testing these bases is a proof for every number below 3.3 × 10^24.
const BASES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n]

function power(base, exponent, m) {
  let out = 1n
  for (; exponent; exponent >>= 1n) {
    if (exponent & 1n) out = (out * base) % m
    base = (base * base) % m
  }
  return out
}

/** The Miller–Rabin test. */
function prime(n) {
  if (n < 2n) return false
  for (const p of BASES) if (n % p === 0n) return n === p
  let d = n - 1n
  while (!(d & 1n)) d >>= 1n
  return BASES.every((a) => {
    let x = power(a, d, n)
    if (x === 1n) return true
    for (let e = d; e < n - 1n; e *= 2n, x = (x * x) % n) if (x === n - 1n) return true
    return false
  })
}

const near = (n, step) => {
  while ((n += step) > 0n) if (prime(n)) return n
}

function rows(query) {
  const digits = query.replace(/[^\d.-]/g, '')
  if (!/^\d{1,24}$/.test(digits)) return []
  const n = BigInt(digits)
  const yes = prime(n)
  const by = !yes && BASES.find((p) => n % p === 0n)
  const row = (value, hint) => value && { id: hint, title: `${value}`, hint, copy: `${value}` }
  return [
    {
      id: 'answer',
      title: `${n} is ${yes ? '' : 'not '}prime`,
      subtitle: yes || n < 2n ? undefined : by ? `It can be divided by ${by}` : 'It has two or more prime factors',
      icon: yes ? 'check' : 'x',
      copy: `${n}`,
    },
    row(near(n, 1n), 'Next prime'),
    row(near(n, -1n), 'Previous prime'),
  ].filter(Boolean)
}

export default {
  id: 'prime-check',
  title: 'Prime Check',
  about: 'Check whether a number is prime, and find the primes next to it.',
  icon: 'hash',
  tags: ['Math'],
  items: [
    {
      title: 'Is It Prime?',
      keywords: ['prime number', 'check', 'next prime', 'math'],
      run: () => ({ title: 'Prime Check', placeholder: 'Whole number', empty: 'Type a whole number of up to 24 digits', wait: 0, list: rows }),
    },
  ],
  sources: [
    {
      match: /^((is )?[\d,]{1,32} (a )?prime( number)?|prime [\d,]{1,32})\??$/i,
      top: true,
      search: rows,
    },
  ],
}

export const demo = 'is 97 prime'
export const tests = [
  { query: 'is 97 prime', rows: 3, first: '97 is prime', shows: ['101', '89'], preview: true, then: { pick: '101', copies: '101' } },
  { query: '91 prime?', first: '91 is not prime', shows: 'divided by 7' },
  { item: 0, rows: 0, shows: 'up to 24 digits' },
  { item: 0, type: '1', first: '1 is not prime', rows: 2, shows: '2' },
  { item: 0, type: '0', first: '0 is not prime', rows: 2, shows: 'Next prime' },
  { item: 0, type: '2', first: '2 is prime', rows: 2 },
  { item: 0, type: '1,000,000', shows: ['1000003', '999983'] },
  { item: 0, type: '561', first: '561 is not prime' },
  // 43 × 47 has no small factor; 2^61 − 1 is prime; 3215031751 fools the bases 2, 3, 5 and 7.
  { item: 0, type: '2021', shows: 'two or more prime factors' },
  { item: 0, type: '2305843009213693951', first: '2305843009213693951 is prime' },
  { item: 0, type: '3215031751', first: '3215031751 is not prime' },
  { item: 0, type: '1.5', rows: 0 },
  { query: 'prime video', rows: 0 },
]
