// Crockford's Base32: no I, L, O or U.
const DIGITS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

/** 48 bits of time, then 80 random bits, 5 bits per character. */
function make(now) {
  let time = ''
  for (let n = now, i = 0; i < 10; i++, n = Math.floor(n / 32)) time = DIGITS[n % 32] + time
  return time + Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => DIGITS[b % 32]).join('')
}

function decode(text) {
  const ulid = text.trim().toUpperCase()
  if (!/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/.test(ulid)) throw new Error('A ULID has 26 characters, such as 01ARZ3NDEKTSV4RRFFQ69G5FAV')
  const date = new Date([...ulid.slice(0, 10)].reduce((n, c) => n * 32 + DIGITS.indexOf(c), 0))
  const hex = [...ulid].reduce((n, c) => n * 32n + BigInt(DIGITS.indexOf(c)), 0n).toString(16).padStart(32, '0')
  return Object.entries({
    Created: date.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'long' }),
    'Created, ISO': date.toISOString(),
    'As a UUID': hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-'),
    'Random part': ulid.slice(10),
  }).map(([hint, copy]) => ({ id: hint, title: copy, hint, icon: 'key', copy }))
}

export default {
  id: 'ulid',
  title: 'ULID',
  about: 'Make ULIDs, ids that sort by time, and read when one was made.',
  icon: 'key',
  tags: ['Developer'],
  items: [
    { title: 'Generate ULID', keywords: ['unique', 'random'], run: () => ({ copy: make(Date.now()), toast: 'ULID copied' }) },
    {
      title: 'Decode ULID',
      icon: 'clock',
      keywords: ['timestamp', 'inspect', 'created', 'uuid'],
      quiet: true,
      args: [{ name: 'ulid', placeholder: '01ARZ3NDEKTSV4RRFFQ69G5FAV' }],
      run: ({ args }) => ({ title: args.ulid.trim(), list: decode(args.ulid) }),
    },
  ],
  sources: [{ title: 'ULID', match: /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i, top: true, search: decode }],
}

// The example of the ULID specification.
export const demo = '01ARZ3NDEKTSV4RRFFQ69G5FAV'
export const tests = [
  // 1768478400000 in Base32 is 01KF0RDQG0.
  { item: 0, copies: /^01KF0RDQG0[0-9A-HJKMNP-TV-Z]{16}$/, shows: 'ULID copied' },
  { query: demo, rows: 4, shows: ['2016-07-30T23:54:10.259Z', '01563e3a-b5d3-d676-4c61-efb99302bd5b', 'TSV4RRFFQ69G5FAV'], preview: true, then: { pick: '2016-07', copies: '2016-07-30T23:54:10.259Z' } },
  { item: 1, args: { ulid: '7ZZZZZZZZZZZZZZZZZZZZZZZZZ' }, rows: 4, shows: ['ffffffff-ffff-ffff-ffff-ffffffffffff', '+010889-08-02T05:31:50.655Z'] },
  { item: 1, args: { ulid: 'hello' }, fails: 'A ULID has 26 characters' },
  { query: '81ARZ3NDEKTSV4RRFFQ69G5FAV', rows: 0 },
]
