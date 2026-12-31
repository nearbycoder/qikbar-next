const SPEEDS = [['Slow mobile, 5 Mbps', 5e6], ['50 Mbps', 5e7], ['100 Mbps', 1e8], ['300 Mbps', 3e8], ['1 Gbps', 1e9], ['10 Gbps', 1e10], ['USB 2.0, about 35 MB/s', 28e7], ['USB 3.0, about 400 MB/s', 32e8]]
const QUERY = /^([\d.,]+)\s*([kmgtp]?)(i?)b(?:ytes?)?(?:\s+(?:at|@|over|with|on)\s+([\d.,]+)\s*([kmgt]?)(i?)(b(?:it|yte)?s?)\s*(?:ps|\/\s*s(?:ec)?|per second)?)?$/i

const number = (text) => Number(text.replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.'))
const scale = (prefix, binary) => (binary ? 1024 : 1000) ** ' kmgtp'.indexOf(prefix.toLowerCase() || ' ')

function time(s) {
  if (s < 1) return s < 0.001 ? 'under 1 ms' : `${Math.round(s * 1000)} ms`
  if (s < 60) return `${+s.toFixed(1)} s`
  s = Math.round(s)
  const parts = [[Math.floor(s / 86400).toLocaleString(), 'd'], [Math.floor(s / 3600) % 24, 'h'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 's']]
  const from = parts.findIndex(([n]) => n != 0)
  return parts.slice(from, from + 2).filter(([n]) => n != 0).map((p) => p.join(' ')).join(' ')
}

/** Bits of the size, and bits per second if the speed is there. */
function parse(text) {
  const [, size, prefix, binary, speed, faster = '', two, unit] = text.trim().match(QUERY) ?? []
  const bits = size && number(size) * scale(prefix, binary) * 8
  // "Mb" is megabits and "MB" megabytes; a lower-case mbps always means bits.
  const rate = speed && number(speed) * scale(faster, two) * (/^B|byte/.test(unit) ? 8 : 1)
  if (!(bits > 0) || (speed && !(rate > 0))) throw new Error('Type a size and a speed, such as 5 GB at 100 Mbps or 700 MB at 12 MB/s')
  return [bits, rate]
}

function rows(text) {
  const [bits, rate] = parse(text)
  if (!rate) return SPEEDS.map(([hint, r]) => ({ id: hint, title: time(bits / r), hint, copy: time(bits / r), icon: 'download' }))
  const both = `${+(rate / 1e6).toPrecision(4)} Mbps is ${+(rate / 8e6).toPrecision(4)} MB/s`
  return [['At full speed', bits / rate, both], ['At 80%, more usual', bits / rate / 0.8]].map(([hint, s, subtitle]) => ({ id: hint, title: time(s), hint, subtitle, copy: time(s), icon: 'download' }))
}

export default {
  id: 'bandwidth-time',
  title: 'Download Time',
  about: 'How long a download, upload or copy takes for a size and a speed.',
  icon: 'download',
  tags: ['Math'],
  items: [
    {
      title: 'Download Time Calculator',
      keywords: ['bandwidth', 'upload', 'transfer', 'mbps', 'speed', 'file size', 'internet'],
      run: () => ({ title: 'Download Time', placeholder: '5 GB at 100 Mbps', empty: 'Type a size, or a size and a speed such as 5 GB at 100 Mbps', wait: 0, list: (query) => (query.trim() ? rows(query) : []) }),
    },
  ],
  sources: [{ title: 'Download Time', match: /^[\d.,]+ ?[kmgtp]i?b (at|@|over) [\d.,]+ ?[kmgt]i?b(it|yte)?s?(ps|\/s|\/sec)?$/i, top: true, search: rows }],
}

export const demo = '5 GB at 100 Mbps'
export const tests = [
  { query: '5 GB at 100 Mbps', rows: 2, first: '6 min 40 s', shows: ['8 min 20 s', '100 Mbps is 12.5 MB/s'], then: { pick: 0, copies: '6 min 40 s' } },
  { query: '700 MB at 14 MB/s', first: '50 s' },
  { query: '700 mb @ 56 mbps', first: '1 min 40 s' },
  { query: '1 TiB over 1 Gbps', first: '2 h 26 min' },
  { query: '5 GB in MB', rows: 0 },
  { query: '5 GB', rows: 0 },
  { item: 0, rows: 0, shows: 'Type a size' },
  { item: 0, type: '1.5 TB', rows: 8, shows: ['27 d 18 h', '3 h 20 min'] },
  { item: 0, type: '1,000 GB at 10 Gbit/s', first: '13 min 20 s' },
  { item: 0, type: '1 KB at 1 Gbps', first: 'under 1 ms' },
  { item: 0, type: '5 GB at 0 Mbps', fails: 'Type a size and a speed' },
  { item: 0, type: 'big file', fails: 'Type a size and a speed' },
]
