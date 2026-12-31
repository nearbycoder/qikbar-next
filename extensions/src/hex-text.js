const hex = (text) => Array.from(new TextEncoder().encode(text), (b) => b.toString(16).padStart(2, '0'))

/** Reads 48 65, 0x48,0x65, \x48\x65, 48:65 and 4865. */
function decode(text) {
  const code = text.replace(/0x|\\x|[\s,:;-]/gi, '')
  if (!code || code.length % 2 || /[^\da-f]/i.test(code)) return
  return new TextDecoder().decode(Uint8Array.from(code.match(/../g), (h) => parseInt(h, 16)))
}

function rows(text) {
  const all = hex(text)
  const plain = decode(text)
  const list = [
    ['Hex', all.join(' ')],
    ['Hex without spaces', all.join('')],
    ['String escapes', all.map((h) => '\\x' + h).join('')],
    ['Byte array', all.map((h) => '0x' + h).join(', ')],
  ]
  if (plain) list.unshift([plain.includes('\ufffd') ? 'Text, but not all bytes are UTF-8' : 'Text', plain])
  return list.map(([hint, copy]) => ({ id: hint, title: copy.slice(0, 250).trim() || '(spaces)', hint, icon: 'code', copy }))
}

export default {
  id: 'hex-text',
  title: 'Hex and Text',
  about: 'Turn text into its UTF-8 bytes in hex, and hex bytes back into text.',
  icon: 'code',
  tags: ['Data'],
  items: [
    {
      title: 'Convert Text to Hex and Back',
      keywords: ['hexadecimal', 'bytes', 'utf-8', 'decode', 'encode'],
      run: ({ selection }) => ({
        title: 'Hex and Text',
        placeholder: 'Text, or hex such as 48 69',
        empty: 'Type text or paste hex bytes',
        wait: 0,
        list: (query) => ((query ||= selection) ? rows(query) : []),
      }),
    },
  ],
}

export const demo = 'text to hex'
export const tests = [
  { item: 0, rows: 0, shows: 'Type text' },
  { item: 0, type: 'Hi é', rows: 4, first: '48 69 20 c3 a9', shows: ['486920c3a9', '\\x48\\x69\\x20\\xc3\\xa9', '0x48, 0x69, 0x20, 0xc3, 0xa9'], then: { pick: 'x48', copies: '\\x48\\x69\\x20\\xc3\\xa9' } },
  { item: 0, type: '0x48, 0x69', first: 'Hi' },
  { item: 0, type: 'F09F9880', first: '😀', then: { pick: 0, copies: '😀' } },
  { item: 0, type: '48:ff', shows: 'not all bytes are UTF-8' },
  { item: 0, type: '486', rows: 4, first: '34 38 36' },
  { item: 0, type: 'Hello', rows: 4, first: '48 65 6c 6c 6f', preview: true },
]
