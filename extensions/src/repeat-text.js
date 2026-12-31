const BETWEEN = { 'On new lines': '\n', 'With spaces': ' ', 'With commas': ', ', 'With nothing between': '' }

export default {
  id: 'repeat-text',
  title: 'Repeat Text',
  about: 'Copy a text many times over, with numbers if you like.',
  icon: 'layers',
  tags: ['Text'],
  items: [
    {
      title: 'Repeat Text',
      keywords: ['duplicate', 'multiply', 'times', 'copies', 'sequence', 'numbered', 'fill'],
      args: [
        { name: 'text', placeholder: 'Text, {n} is its number' },
        { name: 'times', placeholder: 'How many times', type: 'number' },
        { name: 'between', options: Object.keys(BETWEEN), optional: true },
      ],
      run({ args: { text, times, between } }) {
        if (!(times >= 1 && times <= 1e5 && times % 1 === 0)) throw new Error('Enter a whole number from 1 to 100000')
        if (times * text.length > 5e6) throw new Error('That is over 5 million characters. Repeat it fewer times.')
        const copy = Array.from({ length: times }, (_, i) => text.replaceAll('{n}', i + 1)).join(BETWEEN[between] ?? '\n')
        return { copy, toast: `Copied ${Number(times).toLocaleString()} times` }
      },
    },
  ],
}

export const demo = 'repeat text'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, args: { text: 'ab ', times: 3 }, copies: 'ab \nab \nab ', shows: 'Copied 3 times' },
  { item: 0, args: { text: 'item-{n}', times: 3, between: 'With commas' }, copies: 'item-1, item-2, item-3', preview: true },
  { item: 0, args: { text: '=', times: 40, between: 'With nothing between' }, copies: '='.repeat(40) },
  { item: 0, args: { text: 'a', times: 0 }, fails: 'from 1 to 100000' },
  { item: 0, args: { text: 'a', times: 2.5 }, fails: 'whole number' },
  { item: 0, args: { text: 'a'.repeat(1000), times: 9999 }, fails: 'over 5 million' },
])()
