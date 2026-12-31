const KINDS = ['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1']

async function rows(data) {
  if (!crypto.subtle) throw new Error('This only works on https pages')
  return Promise.all(
    KINDS.map(async (hint) => {
      const bytes = new Uint8Array(await crypto.subtle.digest(hint, data))
      const copy = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
      return {
        id: hint,
        title: copy,
        hint: hint === 'SHA-1' ? 'SHA-1, not secure' : hint,
        icon: 'hash',
        copy,
        actions: [{ title: 'Copy as Base64', icon: 'code', run: () => ({ copy: btoa(String.fromCharCode(...bytes)) }) }],
      }
    }),
  )
}

const pick = () =>
  new Promise((done) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.onchange = () => done(input.files[0])
    input.oncancel = () => done()
    input.click()
  })

export default {
  id: 'hash-generator',
  title: 'SHA Hashes',
  about: 'Get SHA-256, SHA-512, SHA-384 and SHA-1 of text or a file, and compare checksums.',
  icon: 'hash',
  tags: ['Developer'],
  items: [
    {
      title: 'Hash Text',
      keywords: ['sha256', 'sha-512', 'sha1', 'digest', 'checksum'],
      run: ({ selection }) => ({
        title: 'Hash Text',
        placeholder: 'Text',
        empty: 'Type text to see its hashes',
        wait: 0,
        list: (query) => ((query ||= selection) ? rows(new TextEncoder().encode(query)) : []),
      }),
    },
    {
      title: 'Hash a File',
      icon: 'file',
      keywords: ['sha256', 'checksum', 'verify', 'compare'],
      async run() {
        const file = await pick()
        if (!file) return false
        const all = await rows(await file.arrayBuffer())
        return {
          title: file.name,
          placeholder: 'Paste the expected checksum to compare',
          empty: 'No match. The file is not the expected one.',
          async *list(query) {
            if (!query.trim()) return yield all
            // A line of a checksum file has the file name behind the hash.
            const sums = query.toLowerCase().match(/\b([\da-f]{40}|[\da-f]{64}|[\da-f]{96}|[\da-f]{128})\b/g)
            // The rows shown before would hide the message.
            if (!sums) yield []
            if (!sums) throw new Error('This is not a SHA checksum. It has 40, 64, 96 or 128 digits, 0 to 9 and a to f.')
            yield all.filter((r) => sums.includes(r.copy)).map((r) => ({ ...r, hint: `${r.hint} matches` }))
          },
        }
      },
    },
  ],
}

export const demo = 'hash text'

const choose = (file) => (page) => {
  page.window.HTMLInputElement.prototype.click = function () {
    Object.defineProperty(this, 'files', { value: [file] })
    this[file ? 'onchange' : 'oncancel']()
  }
}
// FIPS 180 examples for "abc".
const sha256 = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
export const tests = [
  { item: 0, rows: 0, shows: 'Type text' },
  { item: 0, type: 'abc', rows: 4, first: sha256, shows: ['a9993e364706816aba3e25717850c26c9cd0d89d', 'ddaf35a193617abacc417349ae204131'], then: { pick: 0, copies: sha256 } },
  { item: 0, type: 'abc', action: 'Base64', copies: 'ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=' },
  { before: choose(new File(['abc'], 'a.bin')), item: 1, rows: 4, shows: 'a.bin', then: [{ type: ' ' + sha256.toUpperCase(), rows: 1, shows: 'SHA-256 matches' }, { type: sha256 + '  a.bin', rows: 1 }, { type: 'f' + sha256.slice(1), rows: 0, shows: 'No match' }, { type: '900150983cd24fb0d6963f7d28e17f72', fails: 'not a SHA checksum' }] },
  { before: choose(), item: 1, closed: false },
  { item: 0, type: 'hello world', then: { pick: 0, copies: 'b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9', preview: true } },
]
