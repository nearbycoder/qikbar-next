const compare = new Intl.Collator(undefined, { numeric: true }).compare
/** The first number in a line. Lines without one go last. */
const number = (line) => Number(line.replace(/(\d),(?=\d{3}\b)/g, '$1').match(/((?<!\w)-)?\d+(\.\d+)?/)?.[0] ?? Infinity)
const by = (key, way = 1) => (a, b) => (key(a) === key(b) ? 0 : key(a) < key(b) ? -way : way)

function shuffle(lines) {
  for (let i = lines.length; i > 1; ) {
    const j = Math.floor(Math.random() * i--)
    ;[lines[i], lines[j]] = [lines[j], lines[i]]
  }
  return lines
}

const ORDERS = {
  'A to Z': (l) => l.sort(compare),
  'Z to A': (l) => l.sort((a, b) => compare(b, a)),
  'Lowest number first': (l) => l.sort(by(number)),
  'Highest number first': (l) => l.sort(by((x) => (number(x) === Infinity ? -Infinity : number(x)), -1)),
  'Shortest first': (l) => l.sort(by((x) => x.length)),
  'Longest first': (l) => l.sort(by((x) => x.length, -1)),
  'Last line first': (l) => l.reverse(),
  'Random order': shuffle,
}

export default {
  id: 'line-sorter',
  title: 'Sort Lines',
  about: 'Sort lines by alphabet, number or length, reverse or shuffle them.',
  icon: 'list',
  tags: ['Text'],
  items: [
    {
      title: 'Sort Lines',
      keywords: ['order', 'alphabetical', 'alphabetize', 'numeric', 'reverse', 'shuffle', 'random', 'list'],
      run: ({ selection }) => ({
        title: 'Sort Lines',
        button: 'Sort',
        form: [{ name: 'text', label: 'Lines', type: 'textarea', value: selection, help: 'Empty lines are dropped.' }],
        submit({ text }) {
          const lines = text.split(/\r?\n/).filter((l) => l.trim())
          return {
            title: 'Sorted Lines',
            placeholder: 'Choose an order',
            split: true,
            list: Object.entries(ORDERS).map(([title, sort]) => {
              const copy = sort([...lines]).join('\n')
              return { title, icon: 'list', detail: '``````\n' + copy + '\n``````', copy }
            }),
          }
        },
      }),
    },
  ],
}

export const demo = 'sort lines'
const text = 'item-10\n\nItem 9\nzebra -2.5\nábc 1,200\nb'
const sorts = (pick, copies) => ({ name: pick, item: 0, submit: { text }, then: { pick, copies } })
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { text }, rows: 8, shows: 'ábc 1,200\nb\nItem 9\nitem-10\nzebra -2.5' },
  sorts('A to Z', 'ábc 1,200\nb\nItem 9\nitem-10\nzebra -2.5'),
  sorts('Z to A', 'zebra -2.5\nitem-10\nItem 9\nb\nábc 1,200'),
  sorts('Lowest', 'zebra -2.5\nItem 9\nitem-10\nábc 1,200\nb'),
  sorts('Highest', 'ábc 1,200\nitem-10\nItem 9\nzebra -2.5\nb'),
  sorts('Shortest', 'b\nItem 9\nitem-10\nábc 1,200\nzebra -2.5'),
  sorts('Longest', 'zebra -2.5\nábc 1,200\nitem-10\nItem 9\nb'),
  sorts('Last line', 'b\nábc 1,200\nzebra -2.5\nItem 9\nitem-10'),
  sorts('Random', (t) => t.split('\n').sort().join() === text.split('\n').filter(Boolean).sort().join()),
  { selection: 'b\na', item: 0, submit: {}, shows: 'a\nb' },
  { item: 0, submit: {}, shows: 'Required' },
  { item: 0, submit: { text: 'Tomatoes\nBread\nOlive oil\nEggs\nCoffee\nApples' }, preview: true, shows: 'Apples\nBread\nCoffee\nEggs\nOlive oil\nTomatoes' },
])()
