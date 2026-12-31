const compare = (a, b) => (a < b ? -1 : 1)
const natural = new Intl.Collator('en', { numeric: true }).compare

/** Writes the JSON itself: objects would put keys such as "10" first. Numbers too long for JavaScript keep their digits. */
function write(value, order, line = '\n') {
  if (!value || typeof value !== 'object') return typeof value === 'bigint' ? String(value) : JSON.stringify(value)
  const inner = line + '  '
  const list = Array.isArray(value)
  const items = list ? value.map((v) => write(v, order, inner)) : Object.keys(value).sort(order).map((k) => `${JSON.stringify(k)}: ${write(value[k], order, inner)}`)
  const [open, close] = list ? '[]' : '{}'
  return items.length ? open + inner + items.join(',' + inner) + line + close : open + close
}

function parse(text) {
  try {
    return JSON.parse(text, (_, v, from) => (/^-?\d{16,}$/.test(from?.source) ? BigInt(from.source) : v))
  } catch (e) {
    throw new Error('This is not valid JSON. ' + e.message)
  }
}

export default {
  id: 'json-sort-keys',
  title: 'Sort JSON Keys',
  about: 'Put the keys of JSON objects in alphabetical order, at every level.',
  icon: 'braces',
  tags: ['Data'],
  items: [
    {
      title: 'Sort JSON Keys',
      keywords: ['order', 'alphabetical', 'canonical', 'properties', 'package.json'],
      run: ({ selection }) => ({
        title: 'Sort JSON Keys',
        button: 'Sort and Copy',
        form: [
          { name: 'text', label: 'JSON', type: 'textarea', value: selection, help: 'Lists keep their order.' },
          { name: 'natural', label: 'Ignore case, and sort item2 before item10', type: 'checkbox' },
        ],
        submit: (values) => ({ copy: write(parse(values.text), values.natural ? natural : compare), toast: 'Sorted JSON copied' }),
      }),
    },
  ],
}

export const demo = 'sort json keys'
const text = '{"b":[3,1,{"z":1,"y":[]}],"B":{},"a10":null,"a2":"x","10":true,"9":12345678901234567890}'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { text: '{"version":"2.1.0","name":"tea-shop","license":"MIT"}' }, copies: '{\n  "license": "MIT",\n  "name": "tea-shop",\n  "version": "2.1.0"\n}', preview: true },
  { item: 0, submit: { text }, copies: '{\n  "10": true,\n  "9": 12345678901234567890,\n  "B": {},\n  "a10": null,\n  "a2": "x",\n  "b": [\n    3,\n    1,\n    {\n      "y": [],\n      "z": 1\n    }\n  ]\n}', shows: 'Sorted JSON copied' },
  { item: 0, submit: { text, natural: true }, copies: (t) => t.match(/^ {2}"\w+/gm).join() === '  "9,  "10,  "a2,  "a10,  "b,  "B' || t.match(/^ {2}"\w+/gm).join() },
  { item: 0, submit: { text: '{a:1}' }, fails: 'This is not valid JSON' },
  { selection: '[2,1]', item: 0, submit: {}, copies: '[\n  2,\n  1\n]' },
])()
