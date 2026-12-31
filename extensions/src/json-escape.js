const ascii = (text) => text.replace(/[^\0-\x7f]/g, (c) => '\\u' + c.charCodeAt().toString(16).padStart(4, '0'))

/** The text behind an escaped string, with or without its quotes. */
function unescape(text) {
  if (!text.includes('\\')) return
  text = text.trim()
  try {
    const value = JSON.parse(/^".*"$/s.test(text) ? text : `"${text}"`)
    return typeof value === 'string' ? value : undefined
  } catch {}
}

export default {
  id: 'json-escape',
  title: 'JSON Escape',
  about: 'Escape text for a JSON string, or turn an escaped string back into text.',
  icon: 'quote',
  tags: ['Data'],
  items: [
    {
      title: 'Escape or Unescape JSON String',
      keywords: ['stringify', 'backslash', 'quotes', 'newline', '\\n', 'unicode', 'encode', 'decode'],
      run: ({ selection }) => ({
        title: 'JSON String',
        button: 'Convert',
        form: [{ name: 'text', label: 'Text or escaped string', type: 'textarea', value: selection }],
        submit({ text }) {
          const string = JSON.stringify(text)
          const rows = { Unescaped: unescape(text), Escaped: string.slice(1, -1), 'Escaped, in quotes': string, 'Escaped, plain ASCII': ascii(string.slice(1, -1)) }
          return {
            title: 'Result',
            split: true,
            list: Object.entries(rows).filter((r) => r[1]).map(([title, copy]) => ({ title, icon: 'quote', detail: '``````\n' + copy + '\n``````', copy })),
          }
        },
      }),
    },
  ],
}

export const demo = 'escape json'
const text = 'Say "hi"\n\tC:\\dir é😀'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { text: 'She said "hello"\nand left.' }, rows: 3, shows: 'She said \\"hello\\"\\nand left.', preview: true },
  { item: 0, submit: { text }, rows: 3, then: { pick: 'Escaped', copies: 'Say \\"hi\\"\\n\\tC:\\\\dir é😀' } },
  { item: 0, submit: { text }, then: { pick: 'in quotes', copies: JSON.stringify(text) } },
  { item: 0, submit: { text }, then: { pick: 'ASCII', copies: 'Say \\"hi\\"\\n\\tC:\\\\dir \\u00e9\\ud83d\\ude00' } },
  { item: 0, submit: { text: ' "a\\n\\"b\\" \\u00e9" ' }, rows: 4, first: 'Unescaped', then: { pick: 0, copies: 'a\n"b" é' } },
  { name: 'without quotes', item: 0, submit: { text: 'a\\tb' }, then: { pick: 'Unescaped', copies: 'a\tb' } },
  { selection: 'x', item: 0, submit: {}, rows: 3 },
  { item: 0, submit: {}, shows: 'Required' },
])()
