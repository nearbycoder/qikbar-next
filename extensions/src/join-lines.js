const quote = (q, by) => (l) => l.map((x) => q + x.replaceAll(q, q + q) + q).join(by)

const WAYS = {
  Commas: (l) => l.join(', '),
  Spaces: (l) => l.join(' '),
  Semicolons: (l) => l.join('; '),
  'Vertical bars': (l) => l.join(' | '),
  'Nothing between': (l) => l.join(''),
  'As a sentence': (l) => new Intl.ListFormat('en').format(l),
  'Single quotes, for SQL': quote("'", ', '),
  // A space after the comma would break the quotes in CSV.
  'Double quotes, for CSV': quote('"', ','),
  'JSON array': (l) => JSON.stringify(l),
}

function results({ text, by }) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const between = by.replace(/\\([nt])/g, (_, c) => (c === 'n' ? '\n' : '\t'))
  return {
    title: 'Result',
    placeholder: 'Choose a separator',
    split: true,
    list: Object.entries({ ...(by && { 'Your separator': (l) => l.join(between) }), ...WAYS }).map(([title, join]) => {
      const copy = join(lines)
      return { title, icon: 'link', subtitle: copy.slice(0, 60), detail: '``````\n' + copy + '\n``````', copy }
    }),
  }
}

export default {
  id: 'join-lines',
  title: 'Join Lines',
  about: 'Turn lines into one line with commas, quotes or any separator.',
  icon: 'link',
  tags: ['Text'],
  items: [
    {
      title: 'Join Lines',
      keywords: ['merge', 'combine', 'comma separated', 'list', 'concatenate', 'one line', 'sql in', 'array'],
      run: ({ selection }) => ({
        title: 'Join Lines',
        button: 'Join',
        form: [
          { name: 'text', label: 'Lines', type: 'textarea', value: selection },
          { name: 'by', label: 'Your own separator', optional: true, help: 'Commas, spaces, quotes and more come without this. \\n is a new line, \\t a tab.' },
        ],
        submit: results,
      }),
    },
  ],
}

export const demo = 'join lines'
const text = 'red\n  O’Neil\n\nit\'s "x"\r\n'
const joins = (pick, copies) => ({ name: pick, item: 0, submit: { text }, then: { pick, copies } })
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { text }, rows: 9, shows: ['red, O’Neil, it\'s "x"'] },
  joins('Commas', 'red, O’Neil, it\'s "x"'),
  joins('sentence', 'red, O’Neil, and it\'s "x"'),
  joins('SQL', "'red', 'O’Neil', 'it''s \"x\"'"),
  joins('CSV', '"red","O’Neil","it\'s ""x"""'),
  joins('JSON', '["red","O’Neil","it\'s \\"x\\""]'),
  { selection: 'a\nb', item: 0, submit: { by: ' ->\\n' }, rows: 10, then: { pick: 0, copies: 'a ->\nb' } },
  { item: 0, submit: {}, shows: 'Required' },
  { item: 0, submit: { text: 'apples\nbananas\ncherries\noranges' }, rows: 9, shows: 'apples, bananas, cherries, and oranges', then: { pick: 'Commas', copies: 'apples, bananas, cherries, oranges', preview: true } },
])()
