// Numbers too long for JavaScript, such as many ids, keep their digits.
const exact = (_, v, from) => (/^-?\d{16,}$/.test(from?.source) ? BigInt(from.source) : v)
const raw = (_, v) => (typeof v === 'bigint' ? JSON.rawJSON(`${v}`) : v)

const isContainer = (v) => v && typeof v === 'object'

/** Changes as JSON Patch operations, with the old value added. Lists are compared by position. */
function compare(a, b, path = '') {
  if (!isContainer(a) || !isContainer(b) || Array.isArray(a) !== Array.isArray(b)) return a === b ? [] : [{ op: 'replace', path, old: a, value: b }]
  const list = Array.isArray(a)
  const at = (k) => `${path}/${k.replaceAll('~', '~0').replaceAll('/', '~1')}`
  const gone = Object.keys(a).filter((k) => !Object.hasOwn(b, k)).map((k) => ({ op: 'remove', path: at(k), old: a[k] }))
  return [
    ...Object.keys(a).filter((k) => Object.hasOwn(b, k)).flatMap((k) => compare(a[k], b[k], at(k))),
    // From the end of a list, so that the places before stay right.
    ...(list ? gone.reverse() : gone),
    ...Object.keys(b).filter((k) => !Object.hasOwn(a, k)).map((k) => ({ op: 'add', path: at(k), value: b[k] })),
  ]
}

const read = (text, name) => {
  try {
    return JSON.parse(text, exact)
  } catch (e) {
    throw new Error(`“${name}” is not valid JSON. ${e.message}`)
  }
}

const NAMES = { replace: ['Changed', 'edit'], remove: ['Removed', 'minus'], add: ['Added', 'plus'] }
const short = (v) => (v === undefined ? '' : JSON.stringify(v, raw).slice(0, 80))
const block = (title, v) => (v === undefined ? '' : `**${title}**\n\n\`\`\`\`\`\`json\n${JSON.stringify(v, raw, 2)}\n\`\`\`\`\`\`\n\n`)

function results({ before, after }) {
  const changes = compare(read(before, 'Before'), read(after, 'After'))
  if (!changes.length) return { toast: 'Both hold the same data' }
  const patch = JSON.stringify(changes.map(({ old, ...change }) => change), raw, 2)
  return {
    title: `${changes.length} ${changes.length > 1 ? 'Differences' : 'Difference'}`,
    placeholder: 'Find a path',
    split: true,
    list: changes.map(({ op, path, old, value }) => ({
      id: op + path,
      title: path || 'Everything',
      subtitle: [short(old), short(value)].filter(Boolean).join(' → '),
      icon: NAMES[op][1],
      hint: NAMES[op][0],
      detail: block('Before', old) + block('After', value),
      copy: path || JSON.stringify(value, raw),
    })),
    actions: [{ title: 'Copy as JSON Patch', icon: 'copy', run: () => ({ copy: patch }) }],
  }
}

export default {
  id: 'json-diff',
  title: 'JSON Diff',
  about: 'Compare two JSON texts by their data, whatever the order and spacing.',
  icon: 'layers',
  tags: ['Data'],
  items: [
    {
      title: 'Compare JSON',
      keywords: ['diff', 'difference', 'changes', 'json patch', 'rfc 6902'],
      run: ({ selection }) => ({
        title: 'Compare JSON',
        button: 'Compare',
        form: [
          { name: 'before', label: 'Before', type: 'textarea', value: selection },
          { name: 'after', label: 'After', type: 'textarea' },
        ],
        submit: results,
      }),
    },
  ],
}

export const demo = 'compare json'
const pair = (before, after) => ({ before: JSON.stringify(before), after: JSON.stringify(after) })
export const tests = /* @__PURE__ */ (() => [
  {
    item: 0,
    submit: pair({ a: 1, b: { 'x/y': [1, 2, 3] }, c: null, d: 'same' }, { d: 'same', b: { 'x/y': [1] }, a: '1', c: null, e: { f: 0 } }),
    rows: 4,
    shows: ['4 Differences', '/a', '1 → "1"', '/b/x~1y/2', 'Removed', '/e', '{"f":0}', 'Added'],
    then: { action: 'JSON Patch', copies: JSON.stringify([{ op: 'replace', path: '/a', value: '1' }, { op: 'remove', path: '/b/x~1y/2' }, { op: 'remove', path: '/b/x~1y/1' }, { op: 'add', path: '/e', value: { f: 0 } }], null, 2) },
  },
  { item: 0, submit: { before: '{"a":1,"b":[2]}', after: '{ "b": [ 2 ], "a": 1 }' }, shows: 'Both hold the same data', closed: true },
  { item: 0, submit: { before: '[1234567890123456788]', after: '[1234567890123456789]' }, rows: 1, shows: '1234567890123456788 → 1234567890123456789', then: { action: 'JSON Patch', copies: /"value": 1234567890123456789\n/ } },
  { item: 0, submit: pair([], {}), rows: 1, first: 'Everything', shows: '1 Difference' },
  { item: 0, submit: pair({ a: 1 }, { a: 2 }), then: { pick: 0, copies: '/a' } },
  { item: 0, submit: { before: '{}', after: '{' }, fails: '“After” is not valid JSON' },
  { item: 0, submit: {}, shows: 'Before: Required' },
  {
    item: 0,
    submit: pair({ name: 'Desk lamp', price: 49, colors: ['black', 'white'], stock: 12, sale: false }, { name: 'Desk lamp', price: 39.5, colors: ['black', 'white', 'green'], stock: 8, sale: true }),
    preview: true, rows: 4, shows: ['4 Differences', '49 → 39.5', 'false → true', '/colors/2'],
  },
])()
