// Loosest first, as in C and JavaScript.
const LEVELS = ['|', '^', '&', '<< >>', '+ -', '*']
const WORDS = { and: '&', or: '|', xor: '^', not: '~' }

function evaluate(text) {
  const tokens = text.toLowerCase().match(/0x[\da-f]+|0b[01]+|0o[0-7]+|\d+|<<|>>|and|x?or|not|\S/g).map((t) => WORDS[t] ?? t)
  const fail = () => {
    throw new Error('Enter something like 0xff & 0b1010, 1 << 8 or 12 xor 7')
  }
  const level = (n) => {
    if (n === 6) {
      const t = tokens.shift()
      if (t === '~') return ~level(6)
      if (t === '-') return -level(6)
      if (t === '(') {
        const v = level(0)
        return tokens.shift() === ')' ? v : fail()
      }
      return /^\d/.test(t) ? BigInt(t) : fail()
    }
    let a = level(n + 1)
    while (tokens[0] && LEVELS[n].split(' ').includes(tokens[0])) {
      const op = tokens.shift()
      const b = level(n + 1)
      if (n === 3 && (b < 0n || b > 1024n)) throw new Error('Shift by 0 to 1024 bits')
      a = { '|': () => a | b, '^': () => a ^ b, '&': () => a & b, '<<': () => a << b, '>>': () => a >> b, '+': () => a + b, '-': () => a - b, '*': () => a * b }[op]()
    }
    return a
  }
  const value = level(0)
  return tokens[0] ? fail() : value
}

function rows(value) {
  // Negative numbers are shown the way memory holds them.
  const width = value < 0n && [32, 64].find((w) => value >= -(1n << BigInt(w - 1)))
  const bits = width ? BigInt.asUintN(width, value) : value
  const write = (radix) => bits.toString(radix).replace(/^-?/, `$&0${{ 2: 'b', 8: 'o', 16: 'x' }[radix]}`)
  const ones = bits.toString(2).replace(/[^1]/g, '').length
  return [['Decimal', String(value)], ['Hex', write(16)], ['Binary', write(2), bits < 0n ? undefined : ones === 1 ? '1 bit is 1' : `${ones} bits are 1`], ['Octal', write(8)]].map(([hint, copy, subtitle], i) => ({
    id: hint,
    title: copy.slice(0, 200),
    subtitle,
    hint: i && width ? `${hint}, ${width} bits` : hint,
    copy,
  }))
}

export default {
  id: 'bitwise-calculator',
  title: 'Bitwise Calculator',
  about: 'Work out AND, OR, XOR, NOT and shifts, in decimal, hex and binary.',
  icon: 'cpu',
  tags: ['Developer'],
  items: [
    {
      title: 'Bitwise Calculator',
      keywords: ['binary', 'hex', 'and', 'or', 'xor', 'shift', 'mask', 'flags'],
      run: () => ({
        title: 'Bitwise Calculator',
        placeholder: '0xff & 0b1010',
        empty: 'Use & | ^ ~ << >> or and, or, xor, not. Numbers can be decimal, 0x, 0b or 0o.',
        wait: 0,
        list: (query) => (query.trim() ? rows(evaluate(query)) : []),
      }),
    },
  ],
  sources: [
    {
      title: 'Bitwise',
      match: /^(?=.*\d)(?=.*([&|~]|<<|>>|xor))[\s\da-fxor&|^~<>()+*-]+$/i,
      top: true,
      search(query) {
        try {
          return rows(evaluate(query))
        } catch {
          return []
        }
      },
    },
  ],
}

export const demo = '0xff & 0b1010'
export const tests = [
  { query: '0xff & 0b1010', rows: 4, shows: ['10', '0xa', '0b1010', '0o12', '2 bits are 1'], preview: true, then: { pick: 1, copies: '0xa' } },
  { query: '12 xor 7', first: '11' },
  { query: '1 << 40', shows: ['1099511627776', '0x10000000000', '1 bit is 1'] },
  { query: '~5', shows: ['-6', '0xfffffffa', 'Hex, 32 bits'] },
  { query: '1 | 2 ^ 3 & 4 << 1 + 1', first: '3' },
  { query: '(1 | 2) & 2', first: '2' },
  { query: '~(1 << 70)', shows: ['-1180591620717411303425', '-0x400000000000000001'], hides: 'bits are 1' },
  { query: '1 << 1000', rows: 4 },
  { query: 'R&D 2026', rows: 0 },
  { query: '5 + 3', rows: 0 },
  { query: '1 <<', rows: 0 },
  { item: 0, rows: 0, shows: 'Use & | ^' },
  { item: 0, type: '5 ^ 3', first: '6' },
  { item: 0, type: '6 and not 2', first: '4' },
  { item: 0, type: '1 << 9999', fails: 'Shift by 0 to 1024' },
  { item: 0, type: '5 @ 3', fails: 'Enter something like' },
]
