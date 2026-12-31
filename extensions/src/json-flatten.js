// Numbers too long for JavaScript, such as many ids, keep their digits.
const exact = (_, v, from) => (/^-?\d{16,}$/.test(from?.source) ? BigInt(from.source) : v)
const raw = (_, v) => (typeof v === 'bigint' ? JSON.rawJSON(`${v}`) : v)

function read(text) {
  let data
  try {
    data = JSON.parse(text, exact)
  } catch (e) {
    throw new Error('This is not valid JSON. ' + e.message)
  }
  if (!data || typeof data !== 'object') throw new Error('Paste a JSON object or list')
  return data
}

// Without a prototype, even __proto__ is a normal key.
const empty = () => Object.create(null)

function flatten(value, path, out = empty()) {
  const keys = value && typeof value === 'object' ? Object.keys(value) : []
  // Empty objects and lists are kept as values.
  if (path === undefined && !keys.length) return out
  if (keys.length) for (const k of keys) flatten(value[k], path === undefined ? k : `${path}.${k}`, out)
  else if (path in out) throw new Error(`Two values would both be called “${path}”`)
  else out[path] = value
  return out
}

function unflatten(data) {
  const root = empty()
  for (const path in data) {
    // a[0].b is the same as a.0.b
    const keys = path.replace(/\[(\d+)\]/g, '.$1').replace(/^\./, '').split('.')
    const last = keys.pop()
    let at = root
    for (const k of keys) {
      if (!(k in at)) at[k] = empty()
      at = at[k]
      if (!at || typeof at !== 'object') throw new Error(`“${path}” goes inside a key that already has a value`)
    }
    if (last in at) throw new Error(`“${path}” already has a value`)
    at[last] = data[path]
  }
  /** Objects with the keys 0, 1, 2… were lists. */
  const lists = (v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return v
    const keys = Object.keys(v)
    for (const k of keys) v[k] = lists(v[k])
    return keys[0] && keys.every((k, i) => k === String(i)) ? Object.values(v) : v
  }
  return lists(root)
}

const form = (title, convert) => ({ selection }) => ({
  title,
  button: 'Convert and Copy',
  form: [{ name: 'text', label: 'JSON', type: 'textarea', value: selection }],
  submit: ({ text }) => ({ copy: JSON.stringify(convert(read(text)), raw, 2), toast: 'JSON copied' }),
})

export default {
  id: 'json-flatten',
  title: 'Flatten JSON',
  about: 'Turn nested JSON into one level with keys such as a.b.0, and back.',
  icon: 'layers',
  tags: ['Data'],
  items: [
    { title: 'Flatten JSON', keywords: ['dot notation', 'nested', 'keys'], run: form('Flatten JSON', (data) => flatten(data)) },
    { title: 'Unflatten JSON', keywords: ['dot notation', 'nested'], quiet: true, run: form('Unflatten JSON', unflatten) },
  ],
}

export const demo = 'flatten json'
const flat = (item, from, to) => ({ name: `${item} ${JSON.stringify(from).slice(0, 25)}`, item, submit: { text: JSON.stringify(from) }, copies: JSON.stringify(to, null, 2) })
export const tests = /* @__PURE__ */ (() => [
  flat('Flatten JSON', { a: { b: [1, { c: null }], d: {} }, e: [], '': 'x' }, { 'a.b.0': 1, 'a.b.1.c': null, 'a.d': {}, e: [], '': 'x' }),
  flat('Unflatten JSON', { 'a.b.0': 1, 'a.b.1.c': null, 'a.d': {}, 'e[0].f': 2 }, { a: { b: [1, { c: null }], d: {} }, e: [{ f: 2 }] }),
  flat('Unflatten JSON', { 'a.1': 'x', 'a.3': 'y' }, { a: { 1: 'x', 3: 'y' } }),
  { name: 'odd key', item: 'Unflatten JSON', submit: { text: '{"__proto__.x":1}' }, copies: (t) => t.includes('__proto__') && {}.x === undefined },
  { item: 'Unflatten JSON', submit: { text: '{"a":1,"a.b":2}' }, fails: '“a.b” goes inside a key' },
  { item: 'Unflatten JSON', submit: { text: '{"a.b":2,"a":1}' }, fails: '“a” already has a value' },
  { item: 'Flatten JSON', submit: { text: '{"a.b":1,"a":{"b":2}}' }, fails: 'Two values would both be called “a.b”' },
  { item: 'Flatten JSON', submit: { text: '{}' }, copies: '{}' },
  { item: 'Flatten JSON', submit: { text: '{"a":{"id":1234567890123456789}}' }, copies: '{\n  "a.id": 1234567890123456789\n}' },
  { item: 'Flatten JSON', submit: { text: '5' }, fails: 'Paste a JSON object' },
  { item: 'Flatten JSON', submit: { text: '{' }, fails: 'not valid JSON' },
  { item: 'Flatten JSON', submit: { text: '{"name":"Ann","address":{"city":"Oslo","zip":"0150"}}' }, copies: '{\n  "name": "Ann",\n  "address.city": "Oslo",\n  "address.zip": "0150"\n}', preview: true },
])()
