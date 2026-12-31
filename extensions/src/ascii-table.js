const CONTROL =
  'NUL null,SOH start of heading,STX start of text,ETX end of text (Ctrl+C),EOT end of transmission (Ctrl+D),ENQ enquiry,ACK acknowledge,BEL bell,BS backspace,HT tab,LF line feed (new line),VT vertical tab,FF form feed,CR carriage return,SO shift out,SI shift in,DLE data link escape,DC1 device control 1 (XON),DC2 device control 2,DC3 device control 3 (XOFF),DC4 device control 4,NAK negative acknowledge,SYN synchronous idle,ETB end of block,CAN cancel,EM end of medium,SUB substitute (Ctrl+Z),ESC escape,FS file separator,GS group separator,RS record separator,US unit separator,SP space'.split(',')
const ESCAPES = { 0: '\\0', 7: '\\a', 8: '\\b', 9: '\\t', 10: '\\n', 11: '\\v', 12: '\\f', 13: '\\r', 27: '\\e' }

const rows = Array.from({ length: 128 }, (_, code) => {
  const hex = code.toString(16).toUpperCase().padStart(2, '0')
  const char = String.fromCharCode(code)
  const [, short, about] = (CONTROL[code] ?? (code === 127 ? 'DEL delete' : '')).match(/^(\w+) (.+)$/) ?? []
  return {
    id: `${code}`,
    title: short ?? char,
    subtitle: [`${code}`, `0x${hex}`, `0o${code.toString(8)}`, code.toString(2).padStart(8, '0'), ESCAPES[code], about].filter(Boolean).join(' · '),
    copy: short && code !== 32 ? `\\x${hex}` : char,
    icon: 'hash',
  }
})

/** A single character means itself; "65" is a code, "0x41" too. */
function find(query) {
  const q = query.trim() || query
  if ([...q].length === 1) return rows.filter((r) => r.copy === q || (/\d/.test(q) && r.id === q))
  if (/^[01]{7,8}$/.test(q)) return rows.filter((r) => +r.id === parseInt(q, 2))
  if (/^(0x[\da-f]+|0b[01]+|0o[0-7]+|\d+)$/i.test(q)) return rows.filter((r) => +r.id === Number(q))
  return rows.filter((r) => `${r.title} ${r.subtitle}`.toLowerCase().includes(q.toLowerCase()))
}

export default {
  id: 'ascii-table',
  title: 'ASCII Table',
  about: 'Look up ASCII characters by letter, name, decimal, hex or binary code.',
  icon: 'table',
  tags: ['Developer'],
  items: [
    {
      title: 'ASCII Table',
      keywords: ['character code', 'charcode', 'control characters', 'hex', 'decimal'],
      run: () => ({
        title: 'ASCII Table',
        placeholder: 'Character, code or name',
        empty: 'Not an ASCII character. Codes go from 0 to 127.',
        wait: 0,
        list: (query) => (query ? find(query) : rows),
      }),
    },
  ],
  sources: [{ title: 'ASCII', match: /^ascii (\S|\d{2,3}|0x[\da-f]{2})$/i, top: true, search: (query) => find(query.slice(6)) }],
}

export const demo = 'ascii A'
export const tests = [
  { query: 'ascii A', rows: 1, first: 'A', shows: '65 · 0x41 · 0o101 · 01000001', then: { pick: 0, copies: 'A' } },
  { query: 'ascii 27', first: 'ESC', shows: ['\\e', 'escape'], then: { pick: 0, copies: '\\x1B' } },
  { query: 'ascii 7', rows: 2 },
  { query: 'ascii é', rows: 0 },
  { query: 'ascii art', rows: 0 },
  { item: 0, rows: 128, first: 'NUL', check: ({ rows }) => rows[32].title === 'SP' && rows[126].title === '~' && rows[127].title === 'DEL' },
  { item: 0, type: '0x7f', first: 'DEL', shows: 'delete' },
  { item: 0, type: '01000001', rows: 1, first: 'A' },
  { item: 0, type: 'line feed', rows: 1, shows: '\\n' },
  { item: 0, type: '200', rows: 0, shows: 'Codes go from 0 to 127' },
  { item: 0, select: 'A', shows: '65 · 0x41 · 0o101 · 01000001', preview: true },
]
