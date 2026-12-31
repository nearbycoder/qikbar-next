// No l, I, O, 0 or 1: they are easy to confuse.
const SETS = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!@#$%^&*-_=+?']

function make(length, sets) {
  const chars = sets.join('')
  const limit = 256 - (256 % chars.length)
  for (;;) {
    let out = ''
    // Bytes past the limit would make the first characters more likely.
    while (out.length < length) for (const b of crypto.getRandomValues(new Uint8Array(64))) if (b < limit && out.length < length) out += chars[b % chars.length]
    if (sets.every((set) => [...out].some((c) => set.includes(c)))) return out
  }
}

export default {
  id: 'password',
  title: 'Password Generator',
  about: 'Make strong random passwords. Nothing is stored or sent.',
  icon: 'lock',
  tags: ['Developer'],
  items: [
    {
      title: 'Generate Password',
      keywords: ['secret', 'random', 'secure', 'credentials'],
      args: [
        { name: 'length', placeholder: 'Length (20)', type: 'number', optional: true },
        { name: 'symbols', options: ['With symbols', 'Letters and digits'], optional: true },
      ],
      run({ args }) {
        const length = Number(args.length || 20)
        if (!(length >= 8 && length <= 256 && length % 1 === 0)) throw new Error('Choose a length from 8 to 256')
        return { copy: make(length, args.symbols === 'Letters and digits' ? SETS.slice(0, 3) : SETS), toast: 'Password copied' }
      },
    },
  ],
}

export const demo = 'password'
export const tests = [
  { item: 0, copies: (p) => p.length === 20 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) && /[^\w]|_/.test(p) },
  { item: 0, args: { length: 64, symbols: 'Letters and digits' }, copies: /^[a-zA-Z2-9]{64}$/, shows: 'Password copied', hides: /[a-zA-Z2-9]{20}/ },
  { item: 0, args: { length: 12.5 }, fails: 'from 8 to 256' },
  { item: 0, args: { length: 3 }, fails: 'from 8 to 256' },
]
