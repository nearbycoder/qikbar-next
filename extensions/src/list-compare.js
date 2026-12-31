const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean)

function compare(a, b, loose) {
  const [A, B] = [a, b].map((text) => {
    const all = new Map()
    for (const l of lines(text)) {
      const key = loose ? l.toLowerCase() : l
      if (!all.has(key)) all.set(key, l)
    }
    return all
  })
  const only = (from, test) => [...from].filter(([k]) => test(k)).map(([, l]) => l)
  const groups = [
    ['Only in A', only(A, (k) => !B.has(k)), 'minus'],
    ['Only in B', only(B, (k) => !A.has(k)), 'plus'],
    ['In both', only(A, (k) => B.has(k)), 'check'],
    ['In A or B', [...only(A, () => true), ...only(B, (k) => !A.has(k))], 'layers'],
  ]
  return {
    title: `A has ${A.size}, B has ${B.size}`,
    split: true,
    list: groups.map(([title, found, icon]) => ({
      title,
      hint: `${found.length}`,
      icon,
      detail: found.length ? `~~~~\n${found.join('\n')}\n~~~~` : 'Nothing',
      // ↵ on an empty group must not wipe the clipboard.
      ...(found.length ? { copy: found.join('\n') } : { run: () => ({ toast: 'Nothing to copy' }) }),
    })),
  }
}

export default {
  id: 'list-compare',
  title: 'List Compare',
  about: 'Compare two lists: what is only in one, only in the other, or in both.',
  icon: 'layers',
  tags: ['Data'],
  items: [
    {
      title: 'Compare Lists',
      keywords: ['difference', 'intersection', 'union', 'missing', 'common', 'sets', 'venn'],
      run: ({ selection }) => ({
        title: 'Compare Lists',
        button: 'Compare',
        form: [
          { name: 'a', label: 'List A', type: 'textarea', value: selection, help: 'One item per line. Repeated lines count once.' },
          { name: 'b', label: 'List B', type: 'textarea' },
          { name: 'loose', label: 'Ignore capitals', type: 'checkbox', value: true },
        ],
        submit: ({ a, b, loose }) => compare(a, b, loose),
      }),
    },
  ],
}

export const demo = 'compare lists'

const order = { item: 0, submit: { a: 'x\ny\nX', b: 'z' }, then: { pick: 'Only in A', copies: 'x\ny' } }
const lists = (loose) => ({ item: 0, submit: { a: 'Ann\nBo\n bo \n\nCy', b: 'ANN\nDi\nBo', loose } })
export const tests = [
  order,
  { ...lists(true), rows: 4, shows: ['A has 3, B has 3', 'Cy'], then: { pick: 'In A or B', copies: 'Ann\nBo\nCy\nDi' } },
  { ...lists(true), then: { pick: 'In both', copies: 'Ann\nBo' } },
  { ...lists(true), then: { pick: 'Only in B', copies: 'Di' } },
  { ...lists(false), shows: 'A has 4, B has 3', then: { pick: 'Only in A', copies: 'Ann\nbo\nCy' } },
  { item: 0, submit: { a: 'x', b: 'x' }, then: { pick: 'Only in A', shows: 'Nothing to copy' } },
  { item: 0, submit: { a: 'Milk\nEggs\nBread\nButter\nCoffee\nRice', b: 'eggs\nbutter\nrice\nTomatoes' }, rows: 4, shows: ['A has 6, B has 4', 'Milk\nBread\nCoffee'], preview: true },
]
