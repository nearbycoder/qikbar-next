const LOWER = 'abcdefghijklmnopqrstuvwxyz'
const DIGITS = '0123456789'
const ALPHABETS = {
  'Standard, A-Z a-z 0-9 _ -': LOWER + LOWER.toUpperCase() + DIGITS + '_-',
  'Letters and digits': LOWER + LOWER.toUpperCase() + DIGITS,
  'Small letters and digits': LOWER + DIGITS,
  'No 0 O 1 I l': '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz',
  'Digits only': DIGITS,
}

function make(alphabet, size) {
  const limit = 256 - (256 % alphabet.length)
  let id = ''
  // Bytes past the limit would make the first characters more likely.
  while (id.length < size) for (const b of crypto.getRandomValues(new Uint8Array(size))) if (b < limit && id.length < size) id += alphabet[b % alphabet.length]
  return id
}

export default {
  id: 'nanoid',
  title: 'Nano ID',
  about: 'Make short random ids that are safe in links, 21 characters or as many as you like.',
  icon: 'key',
  tags: ['Developer'],
  items: [
    { title: 'Generate Nano ID', keywords: ['random', 'unique', 'short'], run: () => ({ copy: make(Object.values(ALPHABETS)[0], 21), toast: 'Nano ID copied' }) },
    {
      title: 'Generate Custom Nano IDs',
      icon: 'list',
      keywords: ['random', 'length', 'bulk'],
      quiet: true,
      args: [
        { name: 'size', placeholder: 'Length (21)', type: 'number', optional: true },
        { name: 'count', placeholder: 'How many (1)', type: 'number', optional: true },
        { name: 'alphabet', options: Object.keys(ALPHABETS), optional: true },
      ],
      run({ args }) {
        const [size, count] = [args.size || 21, args.count || 1].map(Number)
        if (!(size >= 2 && size <= 256 && size % 1 === 0)) throw new Error('Choose a length from 2 to 256')
        if (!(count >= 1 && count <= 1000 && count % 1 === 0)) throw new Error('Choose from 1 to 1000 ids')
        const alphabet = ALPHABETS[args.alphabet] ?? Object.values(ALPHABETS)[0]
        return { copy: Array.from({ length: count }, () => make(alphabet, size)).join('\n'), toast: count > 1 ? `${count} ids copied` : 'Id copied' }
      },
    },
  ],
}

export const demo = 'nano id'
export const tests = [
  { item: 0, copies: /^[\w-]{21}$/, shows: 'Nano ID copied' },
  { item: 1, args: { size: 8, count: 3, alphabet: 'Digits only' }, copies: (t) => /^\d{8}\n\d{8}\n\d{8}$/.test(t) && new Set(t.split('\n')).size === 3, shows: '3 ids copied' },
  { item: 1, args: {}, copies: /^[\w-]{21}$/, shows: 'Id copied' },
  { item: 1, args: { size: 200, alphabet: 'No 0 O 1 I l' }, copies: /^[^0O1Il_-]{200}$/ },
  { item: 1, args: { size: 1 }, fails: 'from 2 to 256' },
  { item: 1, args: { count: 0.5 }, fails: 'from 1 to 1000' },
]
