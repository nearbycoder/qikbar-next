const bytes = (text) => [...new TextEncoder().encode(text)]

/** Groups of up to 8 bits, or one long run. */
function decode(text) {
  const parts = text.trim().split(/[\s,]+/)
  const groups = parts.length > 1 ? parts : (text.trim().match(/.{1,8}/g) ?? [])
  if (!groups.length || groups.some((g) => !/^[01]{7,8}$/.test(g))) return
  return new TextDecoder().decode(Uint8Array.from(groups, (g) => parseInt(g, 2)))
}

function rows(text) {
  const plain = decode(text)
  const list = [
    ['Binary', bytes(text).map((b) => b.toString(2).padStart(8, '0')).join(' ')],
    ['Decimal bytes', bytes(text).join(' ')],
    ['Unicode code points', [...text].map((c) => c.codePointAt()).join(' ')],
  ]
  if (plain) list.unshift(['Text', plain])
  return list
    .filter((r, i) => list.findIndex((x) => x[1] === r[1]) === i)
    .map(([hint, copy]) => ({ id: hint, title: copy.slice(0, 250).trim() || '(spaces)', hint, icon: 'cpu', copy }))
}

export default {
  id: 'binary-text',
  title: 'Binary and Text',
  about: 'Write text in zeros and ones, or read a message that comes in them.',
  icon: 'cpu',
  tags: ['Data'],
  items: [
    {
      title: 'Convert Text to Binary and Back',
      keywords: ['bits', 'zeros', 'ones', 'ascii', 'decode', 'translate'],
      run: ({ selection }) => ({
        title: 'Binary and Text',
        placeholder: 'Text, or bits such as 01001000 01101001',
        empty: 'Type text or paste zeros and ones',
        wait: 0,
        list: (query) => ((query ||= selection) ? rows(query) : []),
      }),
    },
  ],
  sources: [{ title: 'Binary', match: /^[01]{7,8}( [01]{7,8})+$/, search: (query) => rows(query).slice(0, 1).filter((r) => r.hint === 'Text' && !/[\0-\x1f\ufffd]/.test(r.copy)) }],
}

export const demo = '01001000 01101001'
export const tests = [
  { item: 0, rows: 0, shows: 'Type text' },
  { item: 0, type: 'Hi', rows: 2, first: '01001000 01101001', shows: '72 105', then: { pick: 0, copies: '01001000 01101001' } },
  { item: 0, type: 'é', shows: ['11000011 10101001', '195 169', '233'] },
  { item: 0, type: '0100100001101001', first: 'Hi' },
  { item: 0, type: '1001000 1101001', first: 'Hi' },
  { item: 0, type: '101', first: '00110001 00110000 00110001' },
  { query: '01001000 01101001', rows: 1, first: 'Hi', then: { pick: 0, copies: 'Hi' } },
  { query: '10101010', rows: 0 },
  { query: '00000000 00000001', rows: 0 },
  { item: 0, type: 'Hello', rows: 2, first: '01001000 01100101 01101100 01101100 01101111', preview: true },
]
