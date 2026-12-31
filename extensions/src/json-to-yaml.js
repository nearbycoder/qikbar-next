// Words that some YAML readers take for true, false or null.
const RESERVED = /^(true|false|null|yes|no|on|off|y|n)$/i
const PLAIN = /^[\p{L}_/](?:[^\s:#\p{C}]|:(?=\S)|(?<=\S)#| (?=\S))*$/u

const quote = (s) => (PLAIN.test(s) && !RESERVED.test(s) ? s : JSON.stringify(s))
const indent = (lines) => lines.map((l) => l && '  ' + l)
const isFull = (v) => v && typeof v === 'object' && Object.keys(v).length

/** The lines of a value, without the indent of what it is in. */
function lines(value) {
  if (typeof value === 'string') {
    // Text with several lines reads best as a block, where each line stands as it is.
    if (!/\n/.test(value) || /^\s|[^\P{C}\n]/u.test(value)) return [quote(value)]
    const end = value.match(/\n*$/)[0].length
    return ['|' + (['-', ''][end] ?? '+'), ...indent(value.replace(/\n$/, '').split('\n'))]
  }
  // Numbers, true, false, null, [] and {} look the same in both.
  if (!isFull(value)) return [typeof value === 'object' ? JSON.stringify(value) : String(value)]
  if (Array.isArray(value)) return value.flatMap((v) => indent(lines(v)).map((l, i) => (i ? l : '- ' + l.slice(2))))
  return Object.entries(value).flatMap(([k, v]) => {
    const [first, ...rest] = lines(v)
    return isFull(v) ? [quote(k) + ':', ...indent([first, ...rest])] : [`${quote(k)}: ${first}`, ...rest]
  })
}

function convert(text) {
  let data
  try {
    // Numbers too long for JavaScript keep their digits.
    data = JSON.parse(text, (_, v, from) => (/^-?\d{16,}$/.test(from?.source) ? BigInt(from.source) : v))
  } catch (e) {
    throw new Error('This is not valid JSON. ' + e.message)
  }
  return lines(data).join('\n') + '\n'
}

export default {
  id: 'json-to-yaml',
  title: 'JSON to YAML',
  about: 'Turn JSON into YAML.',
  icon: 'convert',
  tags: ['Data'],
  items: [
    {
      title: 'Convert JSON to YAML',
      keywords: ['yml', 'config'],
      run: ({ selection }) => ({
        title: 'JSON to YAML',
        button: 'Convert',
        form: [{ name: 'text', label: 'JSON', type: 'textarea', value: selection }],
        submit({ text }) {
          const copy = convert(text)
          return { title: 'YAML', detail: '``````yaml\n' + copy + '``````', copy }
        },
      }),
    },
  ],
}

export const demo = 'json to yaml'
const makes = (json, copies) => ({ name: JSON.stringify(json).slice(0, 30), item: 0, submit: { text: JSON.stringify(json) }, then: { enter: true, copies } })
export const tests = /* @__PURE__ */ (() => [
  makes({ name: 'My app', on: true, list: [1, 'two', { a: 1, b: [[2], []] }], none: null, empty: {} }, 'name: My app\n"on": true\nlist:\n  - 1\n  - two\n  - a: 1\n    b:\n      - - 2\n      - []\nnone: null\nempty: {}\n'),
  makes(['yes', '12', '', ' a', 'a: b', 'a:b', 'c #d', 'c#', '- x', '2024-01-01', '*', 'tab\t', 'http://a.example/#x', 'end:'], '- "yes"\n- "12"\n- ""\n- " a"\n- "a: b"\n- a:b\n- "c #d"\n- c#\n- "- x"\n- "2024-01-01"\n- "*"\n- "tab\\t"\n- http://a.example/#x\n- "end:"\n'),
  makes({ a: 'one\n\n  two', b: 'x\ny\n', c: 'x\n\n\n', d: ' x\ny', e: 1 }, 'a: |-\n  one\n\n    two\nb: |\n  x\n  y\nc: |+\n  x\n\n\nd: " x\\ny"\ne: 1\n'),
  makes(['a\nb'], '- |-\n    a\n    b\n'),
  makes('text', 'text\n'),
  { item: 0, submit: { text: '{"id":12345678901234567890}' }, shows: 'id: 12345678901234567890' },
  { selection: '{', item: 0, submit: {}, fails: 'not valid JSON' },
  {
    item: 0,
    submit: { text: '{"services":{"web":{"image":"nginx:1.27","ports":["80:80"],"depends_on":["api"]},"api":{"image":"node:24","environment":{"NODE_ENV":"production"}}}}' },
    then: { enter: true, copies: 'services:\n  web:\n    image: nginx:1.27\n    ports:\n      - "80:80"\n    depends_on:\n      - api\n  api:\n    image: node:24\n    environment:\n      NODE_ENV: production\n', preview: true },
  },
])()
