// What, in nanoseconds, words. Orders of magnitude for a common server of today.
const NUMBERS = `Read from L1 cache|1|cpu
Wrong branch prediction|3|cpu
Read from L2 cache|4|cpu
Lock and unlock a mutex|17|thread
Read from L3 cache|15|cpu
Read from main memory|100|ram
Compress 1 KB fast|2000|snappy lz4
Read 1 MB from memory|50000|ram sequential
Random read from an NVMe SSD|20000|disk flash
Round trip in the same data center|500000|network ping
Read 1 MB from an NVMe SSD|200000|disk sequential
Disk seek|5000000|hdd hard drive
Read 1 MB from a hard disk|5000000|hdd sequential
Frame at 60 Hz|16666667|render screen ui
Round trip across the Atlantic|80000000|network ping new york london
Blink of an eye|150000000|human
Round trip around the world|250000000|network ping sydney`
  .split('\n')
  .map((line) => line.split('|'))
  .sort((a, b) => a[1] - b[1])

const UNITS = [['year', 31557600], ['day', 86400], ['h', 3600], ['min', 60], ['s', 1], ['ms', 1e-3], ['µs', 1e-6], ['ns', 1e-9]]
function time(seconds) {
  const [unit, size] = UNITS.find(([, s]) => seconds >= s * 0.9999) ?? UNITS[6]
  const n = +(seconds / size).toPrecision(2)
  return `${n.toLocaleString()} ${unit}${/day|year/.test(unit) && n !== 1 ? 's' : ''}`
}

export default {
  id: 'latency-numbers',
  title: 'Latency Numbers',
  about: 'How long memory, disks and networks take, and how it would feel at human speed.',
  icon: 'clock',
  tags: ['Developer'],
  items: [
    {
      title: 'Latency Numbers',
      keywords: ['programmer should know', 'performance', 'cache', 'memory', 'ssd', 'round trip', 'nanoseconds'],
      run: () => ({
        title: 'Latency Numbers',
        placeholder: 'Memory, disk, network',
        empty: 'Not in this list',
        list: NUMBERS.map(([title, ns, words]) => ({ title, hint: time(ns / 1e9), subtitle: `If 1 ns were 1 second: ${time(+ns)}`, keywords: [words], copy: `${title}: about ${time(ns / 1e9)}` })),
        actions: [{ title: 'Copy All', icon: 'copy', run: () => ({ copy: NUMBERS.map(([title, ns]) => `${title}: ${time(ns / 1e9)}`).join('\n') }) }],
      }),
    },
  ],
}

export const demo = 'latency numbers'
export const tests = [
  { item: 0, rows: 17, first: 'Read from L1 cache', shows: ['1 ns', '100 ns', '1.7 min', '500 µs', '5.8 days'] },
  { item: 0, type: 'atlantic', rows: 1, shows: ['80 ms', '2.5 years'], then: { pick: 0, copies: 'Round trip across the Atlantic: about 80 ms' } },
  { item: 0, action: 'Copy All', copies: /^Read from L1 cache: 1 ns\n[^]+around the world: 250 ms$/ },
  { item: 0, type: 'teleport', rows: 0, shows: 'Not in this list' },
]
