const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32))
const TURN = [[7, 12, 17, 22], [5, 9, 14, 20], [4, 11, 16, 23], [6, 10, 15, 21]]

function md5(bytes) {
  const n = bytes.length
  const words = new Uint32Array(((n + 8) >> 6) * 16 + 16)
  for (let i = 0; i < n; i++) words[i >> 2] |= bytes[i] << ((i % 4) * 8)
  words[n >> 2] |= 128 << ((n % 4) * 8)
  words.set([n * 8, n / 2 ** 29], words.length - 2)
  const state = Uint32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476)
  for (let at = 0; at < words.length; at += 16) {
    let [a, b, c, d] = state
    for (let i = 0; i < 64; i++) {
      const round = i >> 4
      const f = round ? (round < 2 ? (d & b) | (~d & c) : round < 3 ? b ^ c ^ d : c ^ (b | ~d)) : (b & c) | (~b & d)
      const from = (round ? (round < 2 ? 5 * i + 1 : round < 3 ? 3 * i + 5 : 7 * i) : i) & 15
      const x = (a + f + K[i] + words[at + from]) | 0
      const turn = TURN[round][i & 3]
      a = d
      d = c
      c = b
      b = (b + ((x << turn) | (x >>> (32 - turn)))) | 0
    }
    state[0] += a
    state[1] += b
    state[2] += c
    state[3] += d
  }
  return Array.from(new Uint8Array(state.buffer), (b) => b.toString(16).padStart(2, '0')).join('')
}

const row = (copy, subtitle) => ({ id: 'md5', title: copy, subtitle, icon: 'hash', copy })

export default {
  id: 'md5',
  title: 'MD5 Hash',
  about: 'Get the MD5 of text or a file. Fine for checksums, not for passwords or security.',
  icon: 'hash',
  tags: ['Developer'],
  items: [
    {
      title: 'MD5 of Text',
      keywords: ['hash', 'digest', 'checksum', 'gravatar'],
      run: ({ selection }) => ({
        title: 'MD5',
        placeholder: 'Text',
        empty: 'Type text to see its MD5',
        wait: 0,
        list: (query) => ((query ||= selection) ? [row(md5(new TextEncoder().encode(query)), 'Broken for security. Use SHA-256 there.')] : []),
      }),
    },
    {
      title: 'MD5 of a File',
      icon: 'file',
      keywords: ['hash', 'checksum', 'verify', 'compare', 'etag'],
      run: () =>
        new Promise((done, fail) => {
          const input = document.createElement('input')
          input.type = 'file'
          input.oncancel = () => done(false)
          input.onchange = async () => {
            const [file] = input.files
            try {
              const hash = md5(new Uint8Array(await file.arrayBuffer()))
              done({
                title: file.name,
                placeholder: 'Paste the expected MD5 to compare',
                empty: 'No match. The file is not the expected one.',
                list(query) {
                  const want = query.trim().toLowerCase()
                  return !want || want === hash ? [row(hash, want ? 'It matches' : `MD5 of ${file.name}`)] : []
                },
              })
            } catch {
              fail(new Error('This file can’t be read'))
            }
          }
          input.click()
        }),
    },
  ],
}

export const demo = 'md5'

const choose = (file) => (page) => {
  page.window.HTMLInputElement.prototype.click = function () {
    Object.defineProperty(this, 'files', { value: [file] })
    this[file ? 'onchange' : 'oncancel']()
  }
}
// RFC 1321, appendix A.5.
export const tests = [
  { item: 0, rows: 0, shows: 'Type text' },
  { item: 0, type: 'a', first: '0cc175b9c0f1b6a831c399e269772661' },
  { item: 0, type: 'message digest', first: 'f96b697d7cb7938d525a2f31aaf161d0', then: { pick: 0, copies: 'f96b697d7cb7938d525a2f31aaf161d0' } },
  { item: 0, type: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', first: 'd174ab98d277d9f5a5611c2c9f419d9f' },
  { item: 0, type: '1234567890'.repeat(8), first: '57edf4a22be3c955ac49da2e2107b67a' },
  { before: choose(new File([''], 'empty')), item: 1, first: 'd41d8cd98f00b204e9800998ecf8427e', then: [{ type: 'D41D8CD98F00B204E9800998ECF8427E', shows: 'It matches' }, { type: 'x', rows: 0, shows: 'No match' }] },
  { before: choose(), item: 1, closed: false },
  { item: 0, type: 'hello world', then: { pick: 0, copies: '5eb63bbbe01eeed093cb22bb8f5acdc3', preview: true } },
]
