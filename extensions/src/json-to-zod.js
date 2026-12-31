/** The schema that fits all these values. */
function schema(values, line = '\n') {
  const found = []
  const kinds = Object.groupBy(values, (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v))
  const some = (kind, make) => kinds[kind] && found.push(make(kinds[kind]))
  some('string', () => 'z.string()')
  some('number', (all) => 'z.number()' + (all.every(Number.isSafeInteger) ? '.int()' : ''))
  some('boolean', () => 'z.boolean()')
  some('array', (all) => `z.array(${all.flat().length ? schema(all.flat(), line) : 'z.unknown()'})`)
  some('object', (all) => {
    const keys = [...new Set(all.flatMap(Object.keys))]
    const fields = keys.map((k) => {
      const having = all.filter((o) => Object.hasOwn(o, k))
      return `${line}  ${/^[a-z_$][\w$]*$/i.test(k) ? k : JSON.stringify(k)}: ${schema(having.map((o) => o[k]), line + '  ')}${having.length < all.length ? '.optional()' : ''},`
    })
    return `z.object({${fields.join('')}${keys.length ? line : ''}})`
  })
  if (!found.length) return 'z.null()'
  return (found[1] ? `z.union([${found.join(', ')}])` : found[0]) + (kinds.null ? '.nullable()' : '')
}

export default {
  id: 'json-to-zod',
  title: 'JSON to Zod',
  about: 'Turn JSON into a Zod schema.',
  icon: 'check',
  tags: ['Data'],
  items: [
    {
      title: 'Convert JSON to Zod',
      keywords: ['schema', 'typescript'],
      run: ({ selection }) => ({
        title: 'JSON to Zod',
        button: 'Convert',
        form: [{ name: 'text', label: 'JSON', type: 'textarea', value: selection, help: 'Several items show which fields are optional.' }],
        submit({ text }) {
          let data
          try {
            data = JSON.parse(text)
          } catch (e) {
            throw new Error('This is not valid JSON. ' + e.message)
          }
          const copy = `import { z } from 'zod'\n\nexport const schema = ${schema([data])}\n\nexport type Data = z.infer<typeof schema>\n`
          return { title: 'Zod', detail: '``````ts\n' + copy + '``````', copy }
        },
      }),
    },
  ],
}

export const demo = 'json to zod'
const makes = (json, want, preview) => ({ name: JSON.stringify(json).slice(0, 30), item: 0, submit: { text: JSON.stringify(json) }, then: { enter: true, copies: `import { z } from 'zod'\n\nexport const schema = ${want}\n\nexport type Data = z.infer<typeof schema>\n`, preview } })
export const tests = /* @__PURE__ */ (() => [
  makes({ id: 1, 'a-b': 1.5, ok: true, none: null, tags: [], o: {} }, 'z.object({\n  id: z.number().int(),\n  "a-b": z.number(),\n  ok: z.boolean(),\n  none: z.null(),\n  tags: z.array(z.unknown()),\n  o: z.object({}),\n})'),
  makes([{ a: 'x', b: { c: 1 } }, { a: null }, { a: 2.5 }], 'z.array(z.object({\n  a: z.union([z.string(), z.number()]).nullable(),\n  b: z.object({\n    c: z.number().int(),\n  }).optional(),\n}))'),
  makes(null, 'z.null()'),
  // Zod’s int() takes no more than 2^53.
  makes(1e20, 'z.number()'),
  { item: 0, submit: { text: 'x' }, fails: 'not valid JSON' },
  { selection: '[1]', item: 0, submit: {}, shows: 'z.array(z.number().int())' },
  makes(
    { id: 42, name: 'Maya', email: 'maya@site.example', admin: false, tags: ['design', 'web'], address: { city: 'Lisbon', zip: '1100-148' }, orders: [{ total: 19.5, paid: true }, { total: 8 }] },
    'z.object({\n  id: z.number().int(),\n  name: z.string(),\n  email: z.string(),\n  admin: z.boolean(),\n  tags: z.array(z.string()),\n  address: z.object({\n    city: z.string(),\n    zip: z.string(),\n  }),\n  orders: z.array(z.object({\n    total: z.number(),\n    paid: z.boolean().optional(),\n  })),\n})',
    true,
  ),
])()
