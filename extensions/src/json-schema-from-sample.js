const FORMATS = {
  'date-time': /^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/,
  date: /^\d{4}-\d\d-\d\d$/,
  email: /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/,
  uuid: /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i,
  uri: /^https?:\/\/\S+$/,
}

/** The schema that fits all these values. */
function schema(values) {
  const lists = values.filter(Array.isArray)
  const objects = values.filter((v) => v && typeof v === 'object' && !Array.isArray(v))
  const numbers = values.filter((v) => typeof v === 'number')
  const texts = values.filter((v) => typeof v === 'string')
  const types = [
    texts[0] !== undefined && 'string',
    numbers.length && (numbers.every(Number.isInteger) ? 'integer' : 'number'),
    values.some((v) => typeof v === 'boolean') && 'boolean',
    objects[0] && 'object',
    lists[0] && 'array',
    values.includes(null) && 'null',
  ].filter(Boolean)

  const out = { type: types[1] ? types : types[0] }
  // 2026-13-45 only looks like a date.
  const format = Object.keys(FORMATS).find((f) => texts.every((t) => FORMATS[f].test(t) && (f.slice(0, 4) !== 'date' || new Date(t.slice(0, 10) + 'T00:00Z').getUTCDate() === +t.slice(8, 10))))
  if (texts[0] !== undefined && format) out.format = format
  if (objects[0]) {
    const keys = [...new Set(objects.flatMap(Object.keys))]
    out.properties = Object.fromEntries(keys.map((k) => [k, schema(objects.filter((o) => Object.hasOwn(o, k)).map((o) => o[k]))]))
    // A field that some objects lack is optional.
    const required = keys.filter((k) => objects.every((o) => Object.hasOwn(o, k)))
    if (required[0] !== undefined) out.required = required
  }
  if (lists.flat().length) out.items = schema(lists.flat())
  return out
}

export default {
  id: 'json-schema-from-sample',
  title: 'JSON Schema Generator',
  about: 'Make a JSON Schema from sample data, with required fields and formats.',
  icon: 'braces',
  tags: ['Data'],
  items: [
    {
      title: 'Generate JSON Schema',
      keywords: ['validation', 'openapi', 'sample', 'draft 2020-12', 'infer', 'types'],
      run: ({ selection }) => ({
        title: 'JSON Schema',
        button: 'Generate',
        form: [{ name: 'text', label: 'JSON', type: 'textarea', value: selection, help: 'A list with several items shows which fields are optional.' }],
        submit({ text }) {
          let data
          try {
            data = JSON.parse(text)
          } catch (e) {
            throw new Error('This is not valid JSON. ' + e.message)
          }
          const copy = JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', ...schema([data]) }, null, 2)
          return { title: 'Result', detail: '``````json\n' + copy + '\n``````', copy }
        },
      }),
    },
  ],
}

export const demo = 'json schema'
const makes = (json, want) => ({ name: JSON.stringify(json).slice(0, 30), item: 0, submit: { text: JSON.stringify(json) }, then: { enter: true, copies: JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', ...want }, null, 2) } })
export const tests = /* @__PURE__ */ (() => [
  makes([{ id: 1, at: '2026-01-15T12:00:00Z', x: null }, { id: 2.5, mail: 'a@b.example', x: ['', 'b'] }], {
    type: 'array',
    items: {
      type: 'object',
      properties: { id: { type: 'number' }, at: { type: 'string', format: 'date-time' }, x: { type: ['array', 'null'], items: { type: 'string' } }, mail: { type: 'string', format: 'email' } },
      required: ['id', 'x'],
    },
  }),
  makes({ a: {}, b: [], c: false }, { type: 'object', properties: { a: { type: 'object', properties: {} }, b: { type: 'array' }, c: { type: 'boolean' } }, required: ['a', 'b', 'c'] }),
  makes(3, { type: 'integer' }),
  makes(['2026-02-30'], { type: 'array', items: { type: 'string' } }),
  { item: 0, submit: { text: '{' }, fails: 'not valid JSON' },
  { selection: '["2026-01-15"]', item: 0, submit: {}, shows: '"format": "date"' },
  {
    item: 0,
    submit: { text: '{"id":42,"name":"Desk lamp","price":39.5,"added":"2026-01-15","tags":["home","light"]}' },
    then: { enter: true, preview: true, copies: /"name": \{\n      "type": "string"\n    \}.+"format": "date".+"items"/s },
  },
])()
