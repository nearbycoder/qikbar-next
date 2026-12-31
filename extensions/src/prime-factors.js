const gcd = (a, b) => (b ? gcd(b, a % b) : a < 0n ? -a : a)

/** Any factor of an odd composite number, by Pollard’s rho method. */
function split(n) {
  for (let c = 1n; ; c++) {
    let slow = 2n
    let fast = 2n
    let d = 1n
    const next = (x) => (x * x + c) % n
    while (d === 1n) {
      slow = next(slow)
      fast = next(next(fast))
      d = gcd(slow - fast, n)
    }
    if (d < n) return d
  }
}

function prime(n) {
  // Fermat tests alone can be fooled, so this is Miller–Rabin. These bases are a proof up to 3 × 10^23.
  return [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n].every((a) => {
    if (n % a === 0n) return n === a
    let e = n - 1n
    while (!(e & 1n)) e >>= 1n
    let x = 1n
    for (let b = a, k = e; k; k >>= 1n, b = (b * b) % n) if (k & 1n) x = (x * b) % n
    if (x === 1n) return true
    for (; e < n - 1n; e *= 2n, x = (x * x) % n) if (x === n - 1n) return true
  })
}

/** Prime factors in order, with repeats. */
function factors(n) {
  const out = []
  for (let p = 2n; p < 1000n && p * p <= n; p++) for (; n % p === 0n; n /= p) out.push(p)
  const rest = (m) => (m < 2n ? [] : prime(m) ? [m] : [split(m)].flatMap((d) => [...rest(d), ...rest(m / d)]))
  return [...out, ...rest(n)].sort((a, b) => (a < b ? -1 : 1))
}

const raise = (n) => `${n}`.replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])

function rows(query) {
  const digits = query.replace(/^\D+|[,\s]/g, '')
  if (!/^\d{1,18}$/.test(digits) || digits < 2) return []
  const all = factors(BigInt(digits))
  const powers = new Map()
  for (const p of all) powers.set(p, (powers.get(p) ?? 0) + 1)
  let divisors = [1n]
  for (const [p, k] of powers) divisors = divisors.flatMap((d) => Array.from({ length: k + 1 }, (_, i) => d * p ** BigInt(i)))
  divisors.sort((a, b) => (a < b ? -1 : 1))
  const list = divisors.join(', ')
  return [
    { id: 'factors', title: all[1] ? [...powers].map(([p, k]) => p + (k > 1 ? raise(k) : '')).join(' × ') : `${digits} is prime`, hint: 'Prime factors', copy: all.join(' × ') },
    { id: 'divisors', title: list.length > 200 ? list.slice(0, 200) + '…' : list, hint: `${divisors.length} divisors`, copy: list },
    { id: 'sum', title: `${divisors.reduce((a, b) => a + b)}`, hint: 'Sum of divisors', copy: `${divisors.reduce((a, b) => a + b)}` },
  ]
}

export default {
  id: 'prime-factors',
  title: 'Prime Factors',
  about: 'Break a number into its prime factors and list everything that divides it.',
  icon: 'hash',
  tags: ['Math'],
  items: [
    {
      title: 'Prime Factors',
      keywords: ['factorize', 'factorization', 'divisors', 'decompose'],
      run: () => ({ title: 'Prime Factors', placeholder: 'Whole number', empty: 'Type a whole number from 2, with up to 18 digits', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^(?:(?:prime )?factors?(?: of)?|factori[sz]e|divisors of) [\d,]+$/i, top: true, search: rows }],
}

export const demo = 'factors of 360'
export const tests = [
  { query: 'factors of 360', rows: 3, first: '2³ × 3² × 5', shows: ['24 divisors', '1, 2, 3, 4, 5, 6, 8, 9, 10, 12', '1170'], then: { pick: 0, copies: '2 × 2 × 2 × 3 × 3 × 5' } },
  { item: 0, rows: 0, shows: 'Type a whole number' },
  { item: 0, type: '97', first: '97 is prime', shows: ['1, 97', '98'] },
  { item: 0, type: '1024', first: '2¹⁰' },
  // 999983² and the product of 1000003 and 1000033
  { item: 0, type: '999966000289', first: '999983²' },
  { item: 0, type: '1000036000099', first: '1000003 × 1000033' },
  { item: 0, type: '999,999,999,999,999,999', first: '3⁴ × 7 × 11 × 13 × 19 × 37 × 52579 × 333667' },
  { item: 0, type: '1', rows: 0 },
  { item: 0, type: '12.5', rows: 0 },
  { query: 'factors to consider', rows: 0 },
]
