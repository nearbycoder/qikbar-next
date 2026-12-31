const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
const base64 = (bytes) => btoa(String.fromCharCode(...bytes))
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

function letters(bytes) {
  // One of 62 holds 5.95 bits.
  const length = Math.ceil((bytes * 8) / Math.log2(62))
  let out = ''
  // 248 is 4 × 62: higher bytes would make some letters more likely.
  while (out.length < length) for (const b of crypto.getRandomValues(new Uint8Array(length))) if (b < 248 && out.length < length) out += ALPHABET[b % 62]
  return out
}

function rows(size) {
  const bytes = () => crypto.getRandomValues(new Uint8Array(size))
  const all = {
    ['Hex']: hex(bytes()),
    ['Base64']: base64(bytes()),
    'Base64url, for JWT': base64(bytes()).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''),
    'Letters and digits': letters(size),
    'API key': 'sk_' + letters(size),
  }
  return Object.entries(all).map(([hint, copy]) => ({ id: hint, title: copy.slice(0, 200), hint, icon: 'key', copy }))
}

export default {
  id: 'secret-key',
  title: 'Secret Keys',
  about: 'Make random keys for JWT, sessions, webhooks and API tokens, in the usual formats.',
  icon: 'key',
  tags: ['Developer'],
  items: [
    {
      title: 'Generate Secret Key',
      keywords: ['token', 'random', 'openssl', 'jwt', 'api key', 'session', 'password'],
      run: () => ({
        title: 'Secret Keys',
        placeholder: 'Bytes (32)',
        empty: 'No keys',
        wait: 0,
        list(query) {
          const size = Number(query.trim() || 32)
          if (!(size % 1 === 0 && size >= 16 && size <= 512)) throw new Error('Type a number of bytes from 16 to 512. 32 suits almost everything.')
          return rows(size)
        },
      }),
    },
  ],
}

export const demo = 'secret key'
export const tests = [
  { item: 0, rows: 5, first: /^[\da-f]{64}$/, preview: true, then: { pick: 1, copies: (k) => atob(k).length === 32 } },
  { item: 0, pick: 2, copies: /^[\w-]{43}$/ },
  // 256 bits / log2(62) = 42.99
  { item: 0, pick: 'sk_', copies: /^sk_[A-Za-z\d]{43}$/ },
  { item: 0, type: '64', first: /^[\da-f]{128}$/, then: { pick: 3, copies: /^[A-Za-z\d]{86}$/ } },
  { item: 0, type: '8', fails: 'from 16 to 512' },
  { item: 0, type: 'x', fails: 'from 16 to 512' },
]
