/** Version 7: the time in milliseconds, then random bits. */
function ordered() {
  const hex = Date.now().toString(16).padStart(12, '0')
  return `${hex.slice(0, 8)}-${hex.slice(8)}-7${crypto.randomUUID().slice(15)}`
}

export default {
  id: 'uuid',
  title: 'UUID Generator',
  about: 'Make random UUIDs, or version 7 ones that sort by time, one or many at a time.',
  icon: 'key',
  tags: ['Developer'],
  items: [
    { title: 'Generate UUID', keywords: ['guid', 'random', 'id'], run: () => ({ copy: crypto.randomUUID(), toast: 'UUID copied' }) },
    { title: 'Generate UUID v7', icon: 'clock', keywords: ['guid', 'uuidv7', 'sortable', 'time', 'ordered', 'database'], quiet: true, run: () => ({ copy: ordered(), toast: 'UUID v7 copied' }) },
    {
      title: 'Generate Many UUIDs',
      icon: 'list',
      keywords: ['guid', 'bulk', 'batch'],
      quiet: true,
      args: [{ name: 'count', placeholder: 'How many (up to 1000)', type: 'number' }],
      run({ args }) {
        const n = Math.floor(args.count)
        if (!(n >= 1 && n <= 1000)) throw new Error('Enter a number from 1 to 1000')
        return { copy: Array.from({ length: n }, () => crypto.randomUUID()).join('\n'), toast: `${n} UUID${n > 1 ? 's' : ''} copied` }
      },
    },
  ],
}

export const demo = 'generate uuid'

export const tests = [
  { item: 'Generate UUID', copies: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/, shows: 'UUID copied' },
  { item: 'Many', args: { count: 3 }, copies: (text) => new Set(text.split('\n')).size === 3, shows: '3 UUIDs copied' },
  { item: 'Many', args: { count: 0 }, fails: 'from 1 to 1000' },
  // The time in RFC 9562, appendix A.6.
  { now: '2022-02-22T19:22:22.000Z', item: 'Generate UUID v7', copies: /^017f22e2-79b0-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/, shows: 'UUID v7 copied' },
]
