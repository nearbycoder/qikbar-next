const special = (text) => text.replace(/\\([nt\\])/g, (_, c) => ({ n: '\n', t: '\t' })[c] ?? c)

function pattern({ find, regex, exact }) {
  const flags = exact ? 'gm' : 'gim'
  if (!regex) return new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags)
  try {
    return new RegExp(find, flags)
  } catch (e) {
    throw new Error('This regular expression does not work. ' + e.message)
  }
}

export default {
  id: 'find-replace',
  title: 'Find and Replace',
  about: 'Replace words or regular expression matches in a text.',
  icon: 'edit',
  tags: ['Text'],
  items: [
    {
      title: 'Find and Replace in Text',
      keywords: ['substitute', 'swap', 'regex', 'change', 'search'],
      run: ({ selection }) => ({
        title: 'Find and Replace',
        button: 'Replace and Copy',
        form: [
          { name: 'text', label: 'Text', type: 'textarea', value: selection },
          { name: 'find', label: 'Find' },
          { name: 'by', label: 'Replace with', optional: true, help: 'Empty removes the matches.' },
          { name: 'exact', label: 'Match case', type: 'checkbox' },
          { name: 'regex', label: 'Regular expression', type: 'checkbox', help: 'Then $1 is the first group, $& the match, \\n a new line and \\t a tab.' },
        ],
        submit(values) {
          const { text, find, by, regex } = values
          const re = pattern(values)
          const count = text.match(re)?.length
          if (!count) throw new Error(`“${find}” is not in the text`)
          return {
            // A function, so that $ in plain text stays a dollar sign.
            copy: text.replace(re, regex ? special(by) : () => by),
            toast: `${count} replaced, text copied`,
          }
        },
      }),
    },
  ],
}

export const demo = 'find and replace'
const text = 'Cat, cat. $1\nJane Doe'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { text, find: 'cat', by: '$&' }, copies: '$&, $&. $1\nJane Doe', shows: '2 replaced' },
  { item: 0, submit: { text, find: 'cat', by: 'dog', exact: true }, copies: 'Cat, dog. $1\nJane Doe', shows: '1 replaced' },
  { name: 'dots are dots', item: 0, submit: { text, find: '. $1' }, copies: 'Cat, cat\nJane Doe' },
  { name: 'groups', item: 0, submit: { text, find: '^(\\w+) (\\w+)$', by: '$2,\\n$1', regex: true }, copies: 'Cat, cat. $1\nDoe,\nJane' },
  { item: 0, submit: { text, find: 'bird' }, fails: '“bird” is not in the text' },
  { item: 0, submit: { text, find: '(', regex: true }, fails: 'This regular expression does not work' },
  { selection: 'abc', item: 0, submit: { find: 'b' }, copies: 'ac' },
  { item: 0, submit: { text: 'See you on Monday. Lunch on Monday is on me.', find: 'monday', by: 'Tuesday' }, copies: 'See you on Tuesday. Lunch on Tuesday is on me.', shows: '2 replaced', preview: true },
])()
