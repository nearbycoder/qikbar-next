// Record is a type of TypeScript, which empty objects use.
const pascal = (key) => key.replace(/(?:^|[^\p{L}\p{N}]+)(\p{L}|\p{N}|$)/gu, (_, c) => c.toUpperCase()).replace(/^(?=\d|$|Record$)/, '_')
/** The name for one item of a list: “categories” gives “category”. */
const one = (key) => (/[^aeiou]ies$/.test(key) ? key.slice(0, -3) + 'y' : /(ss|x|ch|sh)es$/.test(key) ? key.slice(0, -2) : /[^su]s$/.test(key) ? key.slice(0, -1) : key + 'Item')
const field = (key) => (/^[\p{ID_Start}$_][\p{ID_Continue}$]*$/u.test(key) ? key : JSON.stringify(key))

function convert(data, root) {
  const names = new Map() // the fields of each interface, and its name

  /** The type that fits all these values. */
  const type = (values, key) => {
    const found = new Set(values.filter((v) => v !== null && typeof v !== 'object').map((v) => typeof v))
    const lists = values.filter(Array.isArray)
    const objects = values.filter((v) => v && typeof v === 'object' && !Array.isArray(v))
    if (objects.length) found.add(object(objects, key))
    if (lists.length) {
      const items = lists.flat()
      const inner = items.length ? type(items, one(key)) : 'unknown'
      found.add(inner.includes('|') ? `(${inner})[]` : inner + '[]')
    }
    if (values.includes(null)) found.add('null')
    return [...found].join(' | ')
  }

  const object = (objects, key) => {
    const keys = [...new Set(objects.flatMap(Object.keys))]
    if (!keys.length) return 'Record<string, unknown>'
    const at = {} // keeps the place of this interface before the ones inside it
    names.set(at)
    const body = keys.map((k) => {
      const having = objects.filter((o) => Object.hasOwn(o, k))
      return `  ${field(k)}${having.length < objects.length ? '?' : ''}: ${type(having.map((o) => o[k]), k)}\n`
    }).join('')
    const same = [...names.values()].find((x) => x?.body === body)
    if (same) return names.delete(at), same.name
    let name = pascal(key)
    const taken = [...names.values()].map((x) => x?.name)
    for (let n = 2; taken.includes(name); n++) name = pascal(key) + n
    names.set(at, { name, body })
    return name
  }

  const top = type([data], root)
  const all = [...names.values()].map(({ name, body }) => `export interface ${name} {\n${body}}`)
  if (Array.isArray(data) || !all.length || top.includes('<')) all.unshift(`export type ${pascal(root)}${Array.isArray(data) ? 'List' : ''} = ${top}`)
  return all.join('\n\n') + '\n'
}

export default {
  id: 'json-to-typescript',
  title: 'JSON to TypeScript',
  about: 'Turn sample JSON into TypeScript interfaces, with optional fields and unions.',
  icon: 'code',
  tags: ['Data'],
  items: [
    {
      title: 'Convert JSON to TypeScript',
      keywords: ['types', 'interface', 'ts', 'generate', 'quicktype'],
      run: ({ selection }) => ({
        title: 'JSON to TypeScript',
        button: 'Convert',
        form: [
          { name: 'text', label: 'JSON', type: 'textarea', value: selection, help: 'A list with several items shows which fields are optional.' },
          { name: 'name', label: 'Name', value: 'Root' },
        ],
        submit({ text, name }) {
          let data
          try {
            data = JSON.parse(text)
          } catch (e) {
            throw new Error('This is not valid JSON. ' + e.message)
          }
          const copy = convert(data, name)
          return { title: 'TypeScript', detail: '``````ts\n' + copy + '``````', copy }
        },
      }),
    },
  ],
}

export const demo = 'json to typescript'
const makes = (json, copies, name = 'Root', preview) => ({ name: JSON.stringify(json).slice(0, 30), item: 0, submit: { text: JSON.stringify(json), name }, then: { enter: true, copies, preview } })
export const tests = /* @__PURE__ */ (() => [
  makes(
    { id: 1042, paid: true, items: [{ name: 'Coffee beans', price: 14.5 }, { name: 'Filter paper', price: 3.2, note: 'Size 4' }], address: { city: 'Lisbon', zip: '1100-148' } },
    'export interface Order {\n  id: number\n  paid: boolean\n  items: Item[]\n  address: Address\n}\n\nexport interface Item {\n  name: string\n  price: number\n  note?: string\n}\n\nexport interface Address {\n  city: string\n  zip: string\n}\n',
    'Order', true,
  ),
  makes(
    { id: 1, 'first-name': 'A', tags: [], mixed: [1, 'a', null], categories: [{ x: 1, y: null }, { x: 'a' }], home: { zip: 1 }, work: { zip: 2 }, meta: {} },
    'export interface Root {\n  id: number\n  "first-name": string\n  tags: unknown[]\n  mixed: (number | string | null)[]\n  categories: Category[]\n  home: Home\n  work: Home\n  meta: Record<string, unknown>\n}\n\nexport interface Category {\n  x: number | string\n  y?: null\n}\n\nexport interface Home {\n  zip: number\n}\n',
  ),
  makes([{ a: { b: true } }, { a: null }], 'export type UserList = UserItem[]\n\nexport interface UserItem {\n  a: A | null\n}\n\nexport interface A {\n  b: boolean\n}\n', 'user'),
  makes({ item: { a: 1 }, b: { item: { c: 1 } } }, 'export interface Root {\n  item: Item\n  b: B\n}\n\nexport interface Item {\n  a: number\n}\n\nexport interface B {\n  item: Item2\n}\n\nexport interface Item2 {\n  c: number\n}\n'),
  makes({ record: { a: 1 }, meta: {}, status: [{ b: 1 }] }, 'export interface Root {\n  record: _Record\n  meta: Record<string, unknown>\n  status: StatusItem[]\n}\n\nexport interface _Record {\n  a: number\n}\n\nexport interface StatusItem {\n  b: number\n}\n'),
  makes([[1, 2]], 'export type RootList = number[][]\n'),
  makes('x', 'export type Root = string\n'),
  { item: 0, submit: { text: '{a}' }, fails: 'not valid JSON' },
])()
