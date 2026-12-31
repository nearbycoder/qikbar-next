const UNITS = ['', 'K', 'M', 'G', 'T', 'P', 'E']
const fmt = (v) => v.toLocaleString(undefined, v < 10 ? { maximumSignificantDigits: 4 } : { maximumFractionDigits: 2 })

/** By the standard, a small b after a capital is bits: Mb is megabits. */
const small = (text) => text.match(/[KMGTPE]i?(?=b\s*$)/)?.[0]

/** Bytes in "1.5 GB", "300 Mbit" or "1500000", which is taken as bytes. */
function parse(text) {
  const [, number, prefix, binary, unit] = text.replace(/(?<=\d),(?=\d{3})/g, '').replace(',', '.').match(/^\s*(\d*\.?\d+)\s*([kmgtpe]?)(i?)(b|bytes?|bits?)?\s*$/i) ?? []
  if (number) return (number * (binary ? 1024 : 1000) ** UNITS.indexOf(prefix.toUpperCase())) / (/^bit/i.test(unit) || small(text) ? 8 : 1)
}

function rows(query) {
  const bytes = parse(query)
  if (bytes == null) return []
  const row = (hint, value, unit, subtitle) => ({ id: hint, title: `${fmt(value)} ${unit}`, subtitle, hint, icon: 'database', copy: `${fmt(value)} ${unit}` })
  const scale = (base, i, name) => {
    const v = bytes / base ** i
    return i && v >= 0.001 && v < 1e6 ? [row(name, v, name)] : []
  }
  return [
    row('Bytes', bytes, bytes === 1 ? 'byte' : 'bytes', small(query) && `${small(query)}b means bits. For bytes, type ${small(query)}B`),
    ...UNITS.flatMap((u, i) => scale(1000, i, `${i === 1 ? 'k' : u}B`)),
    ...UNITS.flatMap((u, i) => scale(1024, i, `${u}iB`)),
    row('Bits', bytes * 8, 'bits'),
  ]
}

export default {
  id: 'data-size',
  title: 'Data Size',
  about: 'See a file size in bytes, KB, MB and GB, and in KiB, MiB and GiB.',
  icon: 'database',
  tags: ['Math'],
  items: [
    {
      title: 'Convert Data Size',
      keywords: ['bytes', 'kb', 'mb', 'gb', 'tb', 'kib', 'mib', 'gib', 'megabyte', 'gigabyte', 'mebibyte', 'file size', 'bits'],
      run: () => ({ title: 'Convert Data Size', placeholder: '1.5 GB, 512 MiB or 1500000', empty: 'Type a size, such as 1.5 GB. A plain number is in bytes.', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Data Size', match: /^\d[\d.,]* ?([kmgtpe]i?b|bytes|[kmgt]?bits?)$/i, top: true, search: rows }],
}

export const demo = '1.5 GB'
export const tests = [
  { query: '1.5 GB', first: '1,500,000,000 bytes', shows: ['1,500 MB', '1.397 GiB', '1,430.51 MiB', '0.0015 TB', '12,000,000,000 bits'], preview: true, then: { pick: '1.397 GiB', copies: '1.397 GiB' } },
  { query: '1 KiB', first: '1,024 bytes', shows: ['1.024 kB', '1 KiB', '8,192 bits'] },
  { query: '100 Mbit', shows: '12.5 MB' },
  { query: '100 Mb', first: '12,500,000 bytes', shows: 'Mb means bits. For bytes, type MB' },
  { query: '100 mb', first: '100,000,000 bytes', hides: 'means bits' },
  { query: '1,5 GB', shows: '1,500 MB' },
  { item: 0, type: '1,048,576', shows: ['1 MiB', '1.049 MB'] },
  { item: 0, type: '0', rows: 2, first: '0 bytes' },
  { item: 0, type: 'huge', rows: 0, shows: 'Type a size' },
  { query: '5 MB in KiB', rows: 0 },
  { query: '5 members', rows: 0 },
]
