const READ = {
  Text: (key) => new TextEncoder().encode(key),
  Hex(key) {
    const code = key.replace(/\s/g, '')
    if (!code || code.length % 2 || /[^\da-f]/i.test(code)) throw new Error('This key is not hex: use pairs of 0 to 9 and a to f')
    return Uint8Array.from(code.match(/../g), (h) => parseInt(h, 16))
  },
  Base64(key) {
    try {
      return Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt())
    } catch {
      throw new Error('This key is not Base64')
    }
  },
}

export default {
  id: 'hmac-generator',
  title: 'HMAC Generator',
  about: 'Sign a message with a secret key, to test webhooks and API requests.',
  icon: 'shield',
  tags: ['Developer'],
  items: [
    {
      title: 'Generate HMAC',
      keywords: ['signature', 'webhook', 'sha256', 'sign', 'secret', 'verify'],
      run: ({ selection }) => ({
        title: 'HMAC',
        button: 'Sign',
        form: [
          { name: 'message', label: 'Message', type: 'textarea', value: selection, optional: true, help: 'Every space and line break counts.' },
          { name: 'key', label: 'Secret key', type: 'password' },
          { name: 'format', label: 'The key is', type: 'select', value: 'Text', options: Object.keys(READ) },
          { name: 'hash', label: 'Hash', type: 'select', value: 'SHA-256', options: ['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1'] },
        ],
        async submit({ message, key, format, hash }) {
          if (!crypto.subtle) throw new Error('This only works on https pages')
          const secret = await crypto.subtle.importKey('raw', READ[format](key), { name: 'HMAC', hash }, false, ['sign'])
          const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', secret, new TextEncoder().encode(message)))
          const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
          const base64 = btoa(String.fromCharCode(...bytes))
          const rows = { Hex: hex, Base64: base64, Base64url: base64.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') }
          return {
            title: `HMAC ${hash}`,
            placeholder: 'Paste a signature to compare',
            empty: 'No match. The message, the key or the hash is different.',
            list: (query) => {
              const want = query.trim().replace(/^sha\d+=/, '')
              return Object.entries(rows)
                .filter(([hint, copy]) => !want || copy === (hint === 'Hex' ? want.toLowerCase() : want))
                .map(([hint, copy]) => ({ id: hint, title: copy, hint: want ? `${hint} matches` : hint, icon: 'shield', copy }))
            },
          }
        },
      }),
    },
  ],
}

export const demo = 'hmac'
// RFC 4231, test cases 1 and 2.
const second = { message: 'what do ya want for nothing?', key: 'Jefe' }
const hex = '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843'
export const tests = [
  { item: 0, submit: second, rows: 3, first: hex, then: [{ type: 'sha256=' + hex, rows: 1, shows: 'Hex matches' }, { type: 'nope', rows: 0, shows: 'No match' }, { type: '', pick: 'W9zB', copies: 'W9zBRr9gdU5qBCQmCJV1x1oAPwidJzmDnexYuWTsOEM=' }] },
  { item: 0, submit: { message: 'Hi There', key: '0b'.repeat(20), format: 'Hex' }, first: 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7' },
  { item: 0, submit: { ...second, hash: 'SHA-1' }, first: 'effcdf6ae5eb2fa2d27416d5f184df9c259a7c79' },
  { item: 0, submit: { message: 'x', key: 'xyz', format: 'Hex' }, fails: 'This key is not hex' },
  { item: 0, submit: { message: 'x', key: ' ', format: 'Hex' }, fails: /not hex|Secret key/ },
  { item: 0, submit: { message: 'x' }, shows: 'Secret key: Required' },
]
