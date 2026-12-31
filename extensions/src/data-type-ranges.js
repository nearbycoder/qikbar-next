// Names in C, Java, Rust and SQL (PostgreSQL); empty where a language has none.
const NAMES = { int8: 'int8_t byte i8', uint8: 'uint8_t – u8', int16: 'int16_t short i16 smallint', uint16: 'uint16_t char u16', int32: 'int32_t int i32 integer', uint32: 'uint32_t – u32', int64: 'int64_t long i64 bigint', uint64: 'uint64_t – u64' }

const INTEGERS = Object.entries(NAMES).map(([title, names]) => {
  const bits = BigInt(title.match(/\d+/)[0])
  const low = title[0] === 'u' ? 0n : -(1n << (bits - 1n))
  const high = (1n << bits) + low - 1n
  const [c, java, rust, sql] = names.split(' ')
  return { title, low, high, bytes: bits / 8n, words: [c && `C ${c}`, java !== '–' && `Java ${java}`, `Rust ${rust}`, sql && `SQL ${sql}`] }
})
const FLOATS = [
  ['float16', 2, 65504, 3, 'Half precision, for graphics and AI'],
  ['float32', 4, (2 - 2 ** -23) * 2 ** 127, 6, 'C float, Rust f32, SQL real'],
  ['float64', 8, Number.MAX_VALUE, 15, 'C and Java double, Rust f64, every number in JavaScript'],
]

const range = ({ title, low, high, bytes, words }) => ({
  id: title,
  // The numbers must never be cut off, so the names only help to find it.
  title,
  subtitle: `${low.toLocaleString()} to ${high.toLocaleString()}`,
  hint: `${bytes} byte${bytes > 1n ? 's' : ''}`,
  keywords: words.filter(Boolean),
  icon: 'cpu',
  copy: `${high}`,
  actions: [{ title: 'Copy Smallest Value', icon: 'copy', run: () => ({ copy: `${low}` }) }],
})
const rows = () => [
  ...INTEGERS.map(range),
  { id: 'safe', title: 'JavaScript integer', subtitle: '±9,007,199,254,740,991, exact up to here', hint: '8 bytes', keywords: ['js safe Number.MAX_SAFE_INTEGER'], icon: 'cpu', copy: '9007199254740991' },
  ...FLOATS.map(([title, bytes, max, digits, words]) => ({ id: title, title, subtitle: `±${max > 1e9 ? max.toPrecision(5).replace('e+', ' × 10^') : max.toLocaleString()}, about ${digits} digits`, hint: `${bytes} bytes`, keywords: [words, 'floating point decimal'], icon: 'cpu', copy: `${max}` })),
]

export default {
  id: 'data-type-ranges',
  title: 'Data Type Ranges',
  about: 'Smallest and largest values of number types, and which type a number needs.',
  icon: 'cpu',
  tags: ['Developer'],
  items: [
    {
      title: 'Data Type Ranges',
      keywords: ['integer', 'int32', 'uint8', 'int64', 'float', 'double', 'max value', 'overflow', 'limits'],
      run: () => ({
        title: 'Data Type Ranges',
        placeholder: 'Type, or a number to find the types it fits',
        empty: 'No such type, or too big for all of them',
        wait: 0,
        list(query) {
          const q = query.trim().toLowerCase()
          if (!/^-?[\d,_]+$/.test(q) || !/\d/.test(q)) return rows().filter((r) => `${r.title} ${r.subtitle} ${r.keywords}`.toLowerCase().includes(q))
          const n = BigInt(q.replace(/[,_]/g, ''))
          return INTEGERS.filter((t) => n >= t.low && n <= t.high).map((t) => ({ ...range(t), section: 'It fits in' }))
        },
      }),
    },
  ],
  sources: [
    {
      title: 'Data Type',
      match: /^(u?int(8|16|32|64)|float(16|32|64))( (max|min|range))?$/i,
      top: true,
      search(query) {
        const [name, part] = query.toLowerCase().split(' ')
        const type = INTEGERS.find((t) => t.title === name)
        if (!type || !/m/.test(part)) return rows().filter((r) => r.id === name)
        const copy = part === 'max' ? type.high : type.low
        return [{ id: name, title: copy.toLocaleString(), subtitle: `${part === 'max' ? 'Largest' : 'Smallest'} ${name}`, icon: 'cpu', copy: `${copy}` }]
      },
    },
  ],
}

export const demo = 'int32 max'
export const tests = [
  { query: 'int32 max', rows: 1, first: '2,147,483,647', shows: 'Largest int32', then: { pick: 0, copies: '2147483647' } },
  { query: 'int8 min', first: '-128', then: { pick: 0, copies: '-128' } },
  { query: 'uint64', first: 'uint64', shows: ['0 to 18,446,744,073,709,551,615', '8 bytes'] },
  { query: 'float32 max', shows: '±3.4028 × 10^38, about 6 digits' },
  { query: 'float64', shows: '±1.7977 × 10^308' },
  { query: 'int33', rows: 0 },
  { query: 'interest', rows: 0 },
  { item: 0, rows: 12, shows: '-128 to 127', preview: true },
  { item: 0, type: '40000', rows: 5, first: 'uint16', shows: 'It fits in' },
  { item: 0, type: '-129', rows: 3 },
  { item: 0, type: 'bigint', rows: 1, then: { action: 'Smallest', copies: '-9223372036854775808' } },
  { item: 0, type: '99999999999999999999', rows: 0, shows: 'too big for all' },
]
