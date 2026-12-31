const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

const bits = (n, size) => n.toString(2).padStart(size, '0')

function encode(text) {
  const all = Array.from(new TextEncoder().encode(text), (b) => bits(b, 8)).join('')
  const code = all.replace(/.{1,5}/g, (b) => ALPHABET[parseInt(b.padEnd(5, '0'), 2)])
  return code.padEnd(Math.ceil(code.length / 8) * 8, '=')
}

/** Base32 has no lower case, but people type it. Two-factor secrets come in groups with spaces. */
function decode(text) {
  const code = text.toUpperCase().replace(/[\s-]|=+$/g, '')
  if ([1, 3, 6].includes(code.length % 8) || [...code].some((c) => !ALPHABET.includes(c))) return
  const all = [...code].map((c) => bits(ALPHABET.indexOf(c), 5)).join('')
  const bytes = Uint8Array.from(all.match(/.{8}/g) ?? [], (b) => parseInt(b, 2))
  try {
    const plain = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    if (!/[\0-\x08\x0e-\x1f]/.test(plain)) return ['Decoded', plain]
  } catch {}
  return ['Decoded bytes, in hex', Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(' ')]
}

function rows(text) {
  const plain = text.length > 1 && decode(text)
  const list = [['Encoded', encode(text)]]
  if (plain?.[1]) list[plain[0] === 'Decoded' ? 'unshift' : 'push'](plain)
  return list.map(([hint, copy]) => ({ id: hint, title: copy.slice(0, 250).trim() || '(spaces)', hint, icon: 'code', copy }))
}

export default {
  id: 'base32',
  title: 'Base32',
  about: 'Encode text as Base32 or decode it, as used in two-factor secrets and onion addresses.',
  icon: 'code',
  tags: ['Developer'],
  items: [
    {
      title: 'Encode or Decode Base32',
      keywords: ['rfc 4648', 'secret', 'convert'],
      run: ({ selection }) => ({
        title: 'Base32',
        placeholder: 'Text or Base32',
        empty: 'Type or paste text to encode or decode',
        wait: 0,
        list: (query) => ((query ||= selection) ? rows(query) : []),
      }),
    },
  ],
}

export const demo = 'base32'
// The examples of RFC 4648, section 10.
export const tests = [
  { item: 0, rows: 0, shows: 'Type or paste' },
  { item: 0, type: 'foobar', first: 'MZXW6YTBOI======', then: { pick: 0, copies: 'MZXW6YTBOI======' } },
  { item: 0, type: 'fooba', first: 'MZXW6YTB' },
  { item: 0, type: 'f', first: 'MY======', rows: 1 },
  { item: 0, type: 'mzxw 6ytb oi', first: 'foobar' },
  { item: 0, type: 'MZXW6===', first: 'foo' },
  { item: 0, type: '7777', shows: ['Decoded bytes, in hex', 'ff ff'] },
  { item: 0, type: 'M1', rows: 1 },
  { item: 0, type: 'Hello, world!', first: 'JBSWY3DPFQQHO33SNRSCC===', preview: true },
]
