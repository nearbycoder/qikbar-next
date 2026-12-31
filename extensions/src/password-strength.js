const COMMON = /pass(word)?|qwert[yz]|admin|welcome|letmein|login|master|dragon|monkey|shadow|sunshine|princess|football|baseball|superman|batman|iloveyou|love|hello|freedom|whatever|trustno|secret|summer|winter|spring|autumn|killer|flower|cheese|soccer|hunter|test|user|root|abc|changeme|google|computer|internet|michael|jordan|charlie|daniel|jessica|ashley/
const ROWS = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', 'qwertzuiop', 'azertyuiop', '1qaz2wsx3edc4rfv']
const LEET = { '@': 'a', 4: 'a', 0: 'o', 1: 'i', 3: 'e', $: 's', 5: 's', 7: 't', '!': 'i' }

/** Bits of guessing work, and what makes it easier. Parts that people choose often count little. */
function measure(password) {
  const pool = [[/[a-z]/, 26], [/[A-Z]/, 26], [/\d/, 10], [/[^a-zA-Z\d]/, 33]].reduce((n, [re, size]) => n + (re.test(password) && size), 0)
  const each = Math.log2(pool)
  const why = new Set()
  const low = password.toLowerCase()
  const swap = (text) => text.replace(/[@4013$57!]/g, (c) => LEET[c])
  const leet = swap(low)
  let bits = 0
  for (let at = 0; at < low.length; ) {
    const rest = low.slice(at)
    const take = (length, cost, reason) => {
      if (reason) why.add(reason)
      bits += Math.min(cost, length * each)
      at += length
    }
    const word = [rest, leet.slice(at)].map((t) => t.match(COMMON)).find((m) => m?.index === 0)?.[0]
    const same = rest.match(/^(.)\1{2,}|^(.{2,8})\2+/)
    let run = 0
    for (const row of ROWS.flatMap((r) => [r, [...r].reverse().join('')])) {
      let n = 3
      while (n <= rest.length && row.includes(rest.slice(0, n))) run = Math.max(run, n++)
    }
    const year = /^(19|20)\d\d/.test(rest)
    // Words have a capital first or everywhere. Random letters mix them.
    let letters = password.slice(at).match(/^([a-zA-Z][a-zà-ÿ]{3,}|[A-Z]{4,})/)?.[0]
    // "tr0ub4dour" is a word too, with two letters swapped. More swaps are probably chance.
    const swapped = swap(password).slice(at).match(/^([a-zA-Z][a-z]{5,}|[A-Z]{6,})/)?.[0]
    const swaps = swapped ? [...swapped].filter((c, i) => c !== password[at + i]).length : 0
    if (swaps && swaps * 3 < swapped.length && /[a-z]/.test(rest[0])) letters = swapped
    const vowels = letters?.match(/[aeiouyà-ÿ]/gi)?.length / letters?.length
    if (word && word.length >= run) take(word.length, 8, 'a common word')
    else if (same) take(same[0].length, same[1] ? each + 2 : same[2].length * each + 2, 'repeats')
    else if (run) take(run, 7, 'keys or letters in a row')
    else if (year) take(4, 7, 'a year')
    // Something that reads like a word is probably in a dictionary of about 60,000.
    else if (vowels >= 0.25) take(letters.length, 16 * Math.max(1, Math.floor(letters.length / 7)), 'words')
    else take(1, each)
  }
  return { bits, why: [...why] }
}

function time(seconds) {
  if (seconds < 1) return 'Less than a second'
  const [size, unit] = [[31557600, 'year'], [86400, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']].find((u) => seconds >= u[0])
  const n = Math.floor(seconds / size)
  if (n >= 1e9) return 'Billions of years'
  return `${n.toLocaleString(undefined, { maximumSignificantDigits: 2 })} ${unit}${n > 1 ? 's' : ''}`
}

/** Have I Been Pwned gets the first 5 of 40 characters of a hash, never the password. */
async function leaks(password, signal) {
  if (!crypto.subtle) throw new Error('This only works on https pages')
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(password)))
  const hash = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()
  const res = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, { signal })
  if (!res.ok) throw new Error('Have I Been Pwned is not answering. Try again in a minute.')
  return Number((await res.text()).match(new RegExp(`${hash.slice(5)}:(\\d+)`))?.[1] ?? 0)
}

export default {
  id: 'password-strength',
  title: 'Password Strength',
  about: 'Estimate how long a password takes to guess, and check it against known leaks.',
  icon: 'lock',
  tags: ['Developer'],
  items: [
    {
      title: 'Check Password Strength',
      keywords: ['secure', 'entropy', 'crack', 'leak', 'pwned', 'breach'],
      args: [{ name: 'password', placeholder: 'Password (not saved)', type: 'password' }],
      run({ args: { password } }) {
        const { bits, why } = measure(password)
        const level = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'][[30, 45, 60, 75].filter((n) => bits >= n).length]
        const summary = `${level}: about ${Math.round(bits)} bits`
        // On average half of all guesses are needed.
        const rate = (title, n) => ({ title: time(2 ** (bits - 1) / n), subtitle: title, id: title, icon: 'clock', copy: summary })
        return {
          title: 'Password Strength',
          list: [
            { title: summary, subtitle: why.length ? `Has ${why.join(', ')}` : 'An estimate, no obvious pattern', icon: bits < 60 ? 'alert' : 'check', copy: summary },
            rate('to guess with fast hashes, 10 billion a second', 1e10),
            rate('to guess with slow hashes, 10,000 a second', 1e4),
            {
              title: 'Check Known Leaks',
              subtitle: 'Sends 5 characters of its hash to Have I Been Pwned',
              icon: 'search',
              async run(ctx) {
                const n = await leaks(password, ctx.signal)
                ctx.toast(n ? { title: `Leaked: seen ${n.toLocaleString()} times. Don’t use it.`, kind: 'error', time: 9000 } : { title: 'Not in any known leak', time: 6000 })
                return false
              },
            },
          ],
        }
      },
    },
  ],
}

export const demo = 'password strength'
export const live = 'https://api.pwnedpasswords.com/range/5BAA6'

const check = (password, ...shows) => ({ item: 0, args: { password }, rows: 4, shows })
// SHA-1 of "password": 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8.
const mock = { 'https://api.pwnedpasswords.com/range/5BAA6': '1D2DA4053E34E76F6576ED1DA63134B5E2A:2\r\n1E4C9B93F3F0682250B6CF8331B7EE68FD8:9545824\r\n' }
export const tests = [
  check('P@ssw0rd1999', 'Very weak: about 15 bits', 'a common word, a year', 'Less than a second'),
  check('aaaaaaaaaaaa', 'Very weak: about 7 bits', 'repeats'),
  check('qwertyuiop', 'Very weak', 'about 7 bits', 'in a row'),
  // 16 random characters of 95: 16 × 6.57 = 105 bits.
  check('k#9Tz&2Lw!8Rv@5X', 'Strong: about 105 bits', 'no obvious pattern', 'Billions of years'),
  // Four words of 16 bits and three separators of log2(26 + 33) = 5.88.
  check('correct-horse-battery-staple', 'Strong: about 82 bits', 'Has words'),
  // One word with two swapped letters, then two other characters.
  check('Tr0ub4dour&3', 'Very weak: about 29 bits', 'Has words'),
  // Four words without separators count as three, not as 25 random letters.
  check('correcthorsebatterystaple', 'Fair: about 48 bits'),
  { mock, item: 0, args: { password: 'password' }, then: { pick: 'Known Leaks', shows: 'Leaked: seen 9,545,824 times', closed: false } },
  { mock: { 'https://api.pwnedpasswords.com/': 'ABC:1' }, item: 0, args: { password: 'x' }, then: { pick: 'Known Leaks', shows: 'Not in any known leak' } },
  { mock: { 'https:': 503 }, item: 0, args: { password: 'x' }, then: { pick: 'Known Leaks', fails: 'not answering' } },
]
