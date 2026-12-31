const BASES = [['Decimal', 10, ''], ['Hexadecimal', 16, '0x'], ['Binary', 2, '0b'], ['Octal', 8, '0o'], ['Base 36', 36, '']]
const DIGITS = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^\d+$/, 16: /^[\da-f]+$/i }

/** BigInt reads 0x, 0b and 0o itself, at any length. */
function read(text) {
  // 1,234 but not 12,5
  let digits = text.replace(/[\s_]|,(?=\d{3}(?!\d))/g, '')
  const sign = digits[0] === '-' ? -1n : 1n
  digits = digits.replace(/^[-+]/, '').toLowerCase().replace(/^#/, '0x').replace(/^(?=.*[a-f])(?!0[xb])([\da-f]+)h?$/, '0x$1')
  try {
    return digits && sign * BigInt(digits)
  } catch {}
}

const group = (text, size) => text.replace(new RegExp(`\\B(?=(.{${size}})+$)`, 'g'), ' ')

function rows(text) {
  const n = read(text)
  if (typeof n !== 'bigint') return []
  const size = n < 0n ? -n : n
  const out = BASES.map(([title, base, prefix]) => {
    const digits = size.toString(base)
    const value = (n < 0n ? '-' : '') + prefix + digits
    return {
      id: title,
      title: (base === 10 ? n.toLocaleString() : base === 2 ? (n < 0n ? '-' : '') + group(digits, 4) : value).slice(0, 280),
      hint: title,
      icon: 'hash',
      copy: value,
      actions: prefix ? [{ title: 'Copy Digits Only', icon: 'copy', run: () => ({ copy: digits }) }] : [],
    }
  })
  // 1010 may also be binary, and 777 octal.
  const plain = text.replace(/[\s_]/g, '')
  if (DIGITS[10].test(plain) && plain.length > 1)
    for (const [title, base, prefix] of BASES.slice(1, 4))
      if (DIGITS[base].test(plain)) {
        const value = BigInt(base === 16 ? '0x' + plain : prefix + plain)
        out.push({ id: 'as ' + title, title: value.toLocaleString(), hint: `Decimal, if ${plain.slice(0, 40)} is ${title.toLowerCase()}`, icon: 'convert', copy: `${value}` })
      }
  return out
}

export default {
  id: 'number-base',
  title: 'Number Bases',
  about: 'See a number in decimal, hex, binary, octal and base 36 at once, at any size.',
  icon: 'hash',
  tags: ['Data'],
  items: [
    {
      title: 'Convert Number Base',
      keywords: ['binary', 'octal', 'decimal', 'hexadecimal', 'radix'],
      run: () => ({
        title: 'Number Bases',
        placeholder: '255, 0xff, 0b1111 or ff',
        empty: 'Type a whole number: 255, 0xff, 0b1111, 0o17 or ff',
        wait: 0,
        list: rows,
      }),
    },
  ],
  sources: [{ title: 'Number Bases', match: /^0(x[\da-f_]+|b[01_]+|o[0-7_]+)$/i, search: rows }],
}

export const demo = '0xff'
export const tests = [
  { item: 0, rows: 0, shows: 'Type a whole number' },
  { item: 0, type: '1010', rows: 8, shows: ['1,010', '0x3f2', '11 1111 0010', '0o1762', 's2', '4,112', '520', '10\n'], then: { pick: '11 1111', copies: '0b1111110010' } },
  { item: 0, type: '-255', shows: ['-255', '-0xff', '-1111 1111', '-0o377', '-73'], rows: 5 },
  { item: 0, type: 'ff', first: '255', then: { action: 'Digits', select: '0xff', copies: 'ff' } },
  { item: 0, type: '18446744073709551615', shows: ['0xffffffffffffffff', '18,446,744,073,709,551,615'] },
  { item: 0, type: '12.5', rows: 0 },
  { item: 0, type: '12,5', rows: 0 },
  { item: 0, type: '1,234,567', first: '1,234,567', shows: '0x12d687' },
  { query: '0xff', rows: 5, first: '255', then: { pick: 0, copies: '255' } },
  { query: '0b102', rows: 0 },
  { query: '255', rows: 0 },
]
