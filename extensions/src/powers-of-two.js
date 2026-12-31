const UNITS = ['bytes', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB']
const NOTES = { 7: 'ASCII characters', 8: 'values of a byte', 10: 'about a thousand', 16: 'ports, values of 16 bits', 20: 'about a million', 24: 'RGB colors', 30: 'about a billion', 31: 'one more than the largest int32', 32: 'IPv4 addresses', 40: 'about a trillion', 53: 'whole numbers above this lose digits in JavaScript', 63: 'one more than the largest int64', 64: 'values of 64 bits', 128: 'IPv6 addresses' }
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'

const row = (n) => {
  const value = 1n << BigInt(n)
  return {
    id: `${n}`,
    title: value.toLocaleString(),
    subtitle: [n < 90 && `${2 ** (n % 10)} ${n ? UNITS[Math.floor(n / 10)] : 'byte'}`, `0x${value.toString(16)}`, NOTES[n]].filter(Boolean).join(' · '),
    hint: '2' + `${n}`.replace(/\d/g, (d) => SUP[d]),
    copy: `${value}`,
  }
}
const ALL = Array.from({ length: 65 }, (_, n) => n)

export default {
  id: 'powers-of-two',
  title: 'Powers of Two',
  about: 'Look up powers of two, or type a number to find the nearest ones.',
  icon: 'cpu',
  tags: ['Developer'],
  items: [
    {
      title: 'Powers of Two',
      keywords: ['2^n', 'binary', 'log2', 'exponent', 'round up', 'texture size'],
      run: () => ({
        title: 'Powers of Two',
        placeholder: 'A number such as 1000, or 2^12',
        empty: 'Type a whole number, a power such as 2^12, or a word such as million',
        wait: 0,
        list(query) {
          const q = query.toLowerCase().replace(/[\s,_]/g, '')
          const power = q.match(/^2(?:\^|\*\*)(\d{1,4})$/)?.[1]
          if (power) {
            if (power > 512) throw new Error('Use an exponent from 0 to 512')
            return [row(+power)]
          }
          if (!/^\d{1,150}$/.test(q)) return ALL.map(row).filter((r) => r.subtitle.toLowerCase().replaceAll(' ', '').includes(q))
          const value = BigInt(q)
          if (value < 1n) return []
          // The number of binary digits says between which powers it lies.
          const n = value.toString(2).length - 1
          if (value === 1n << BigInt(n)) return [{ ...row(n), section: 'It is a power of two' }]
          return [{ ...row(n), section: 'Below' }, { ...row(n + 1), section: 'Above' }]
        },
      }),
    },
  ],
}

export const demo = 'powers of two'
export const tests = [
  { item: 0, rows: 65, shows: ['1,024', '1 KiB', '18,446,744,073,709,551,616', '2⁶⁴'] },
  { item: 0, type: '1000', rows: 2, first: '512', shows: ['Below', 'Above', '1,024'], then: { pick: 1, copies: '1024' } },
  { item: 0, type: '65,536', rows: 1, shows: ['It is a power of two', '2¹⁶', '0x10000', '64 KiB'] },
  { item: 0, type: '2^100', first: '1,267,650,600,228,229,401,496,703,205,376' },
  { item: 0, type: 'million', rows: 1, first: '1,048,576' },
  { item: 0, type: '2^999', fails: 'from 0 to 512' },
  { item: 0, type: '0', rows: 0, shows: 'Type a whole number' },
]
