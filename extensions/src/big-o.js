// Name|average|worst|extra memory|good to know
const TABLE = `Structures
Array: read by position|1|1||
Array: search|n|n||log n if sorted, with binary search
Array: add at the end|1|n||Slow only when it has to grow
Array: insert or remove in the middle|n|n||Everything after it moves
Linked list: insert at a known place|1|1||
Linked list: search|n|n||
Hash map or set: find, add, remove|1|n||The worst case needs many collisions
Balanced tree: find, add, remove|log n|log n||Red-black, AVL and B-trees; keeps the order
Binary search tree: find, add, remove|log n|n||Slow when filled in sorted order
Heap: smallest item|1|1||Priority queue
Heap: add, or take the smallest|log n|log n||
Stack or queue: add, remove|1|1||
Trie: find a word|m|m||m is the length of the word
Sorting
Quicksort|n log n|n²|log n|Fast in practice, not stable
Merge sort|n log n|n log n|n|Stable
Heapsort|n log n|n log n|1|Not stable
Timsort|n log n|n log n|n|Stable; Python, Java and V8 use it; n if already sorted
Insertion sort|n²|n²|1|Good for short or nearly sorted lists
Bubble sort|n²|n²|1|Only for teaching
Counting sort|n + k|n + k|k|For small whole numbers, k is their range
Searching and graphs
Binary search|log n|log n|1|Only in sorted data
Breadth-first or depth-first search|V + E|V + E|V|V places, E connections
Dijkstra, with a binary heap|(V + E) log V|(V + E) log V|V|Shortest path without negative weights
Floyd-Warshall|V³|V³|V²|Shortest paths between all pairs`
const GROWTH = [
  ['1', () => 1],
  ['log n', (n) => Math.log2(n)],
  ['n', (n) => n],
  ['n log n', (n) => n * Math.log2(n)],
  ['n²', (n) => n ** 2],
  ['n³', (n) => n ** 3],
  ['2ⁿ', (n) => 2 ** n],
  ['n!', (n) => Array.from({ length: Math.min(n, 171) }, (_, i) => i + 1).reduce((a, b) => a * b, 1)],
]

function time(seconds) {
  if (seconds > 4.35e17) return 'longer than the universe exists'
  const [unit, size] = [['years', 31557600], ['days', 86400], ['h', 3600], ['min', 60], ['s', 1], ['ms', 1e-3], ['µs', 1e-6]].find((u) => seconds >= u[1]) ?? ['ns', 1e-9]
  return `${(seconds / size).toLocaleString('en', { maximumSignificantDigits: 3, notation: seconds > 1e12 ? 'compact' : 'standard' })} ${unit}`
}

const steps = (v) => `${v < 1e15 ? Math.ceil(v).toLocaleString() : v < Infinity ? v.toExponential(1).replace('e+', ' × 10^') : 'over 10^308'} step${v === 1 ? '' : 's'}`

export default {
  id: 'big-o',
  title: 'Big O Cheat Sheet',
  about: 'Compare how algorithms and data structures scale, or type a size to see the time.',
  icon: 'chart',
  tags: ['Developer'],
  items: [
    {
      title: 'Big O Cheat Sheet',
      keywords: ['complexity', 'algorithm', 'data structure', 'sorting', 'log n', 'performance'],
      run: () => ({
        title: 'Big O',
        placeholder: 'Algorithm, structure or a number of items',
        empty: 'Not in this list. Try sort, search or 1000000.',
        wait: 0,
        list(query) {
          const n = Number(query.replace(/[\s,_]/g, ''))
          if (query.trim() && n >= 1 && n % 1 === 0)
            return GROWTH.map(([name, count]) => ({ title: `O(${name})`, subtitle: `${steps(count(n))}`, hint: time(count(n) / 1e9), copy: `O(${name}) with ${n.toLocaleString()} items: ${steps(count(n))}, ${time(count(n) / 1e9)}`, section: 'At a billion steps a second' }))
          let section
          return TABLE.split('\n')
            .flatMap((line) => {
              const [title, average, worst, memory, note] = line.split('|')
              if (!average) return (section = title), []
              return [{ title, section, hint: `O(${average})`, subtitle: [average !== worst && `Worst case O(${worst})`, memory && `Memory O(${memory})`, note].filter(Boolean).join(' · '), copy: `${title}: O(${average})` }]
            })
            .filter((r) => query.toLowerCase().split(/\s+/).every((w) => `${r.title} ${r.section} ${r.subtitle} ${r.hint}`.toLowerCase().includes(w)))
        },
      }),
    },
  ],
}

export const demo = 'big o'
export const tests = [
  { item: 0, rows: 24, shows: 'Hash map' },
  { item: 0, type: 'quicksort', rows: 1, shows: ['O(n log n)', 'Worst case O(n²) · Memory O(log n)'], then: { pick: 0, copies: 'Quicksort: O(n log n)' } },
  { item: 0, type: '1,000,000', rows: 8, shows: ['20 steps', '1,000,000,000,000 steps', '16.7 min', '1 ms', '31.7 years', 'over 10^308 steps', 'longer than the universe exists'] },
  { item: 0, type: '20', shows: ['1,048,576 steps', '2.4 × 10^18 steps', '77.1 years'] },
  { item: 0, type: '700000000', shows: ['1 step', '10.9B years'], hides: /^1 steps/m },
  { item: 0, type: 'stable merge', first: 'Merge sort' },
  { item: 0, type: 'blockchain', rows: 0, shows: 'Not in this list' },
]
