// Numbers too long for JavaScript, such as many ids, keep their digits.
const exact = (_, v, from) => (/^-?\d{16,}$/.test(from?.source) ? BigInt(from.source) : v)
const show = (v, space) => JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? JSON.rawJSON(`${x}`) : x), space)

const isContainer = (v) => v && typeof v === 'object'
const join = (path, key, list) => path + (list ? `[${key}]` : /^[a-z_$][\w$]*$/i.test(key) ? '.' + key : `[${JSON.stringify(key)}]`)
const children = ({ path, value }) => (isContainer(value) ? Object.keys(value).map((k) => ({ path: join(path, k, Array.isArray(value)), value: value[k] })) : [])
const everything = (node) => [node, ...children(node).flatMap(everything)]
const QUOTED = `'(?:\\\\[^]|[^'\\\\])*'|"(?:\\\\[^]|[^"\\\\])*"`
/** Splits at commas, but not inside quotes or brackets. */
const split = (text) => text.match(new RegExp(`(?:${QUOTED}|\\[(?:${QUOTED}|[^\\]'"])*\\]|[^,'"[])+`, 'g')) ?? []
const literal = (text) => {
  try {
    return JSON.parse(text.trim().replace(/^'(.*)'$/s, (_, s) => `"${s.replace(/\\'|"/g, (c) => (c === '"' ? '\\"' : "'"))}"`), exact)
  } catch {
    throw new Error(`Put quotes around ${text.trim()}. A key in a filter needs @. before it.`)
  }
}

/** A filter such as @.price < 10 && (@.sale || !@.old), for one value. */
function filter(text, value, root) {
  const tokens = text.match(new RegExp(`${QUOTED}|&&|\\|\\||[=!]=|[<>]=?|[!()]|[@$](?:[^\\s[\\]()&|=!<>]|\\[(?:${QUOTED}|[^\\]'"])*\\])*|[^\\s()&|=!<>'"]+|\\S`, 'g')) ?? []
  const next = (...ops) => ops.includes(tokens[0]) && tokens.shift()
  /** What a path finds, or a plain value. */
  const side = () => {
    const token = tokens.shift() ?? ''
    return /^[@$]/.test(token) ? run(token.slice(1), token[0] === '@' ? value : root, root) : [{ value: literal(token) }]
  }
  const same = (a, b) => a === b || (!!isContainer(a) && show(a) === show(b))
  const one = () => {
    if (next('!')) return !one()
    if (next('(')) {
      const is = any()
      if (!next(')')) throw new Error('A ) is missing')
      return is
    }
    const left = side()
    const op = next('==', '!=', '<', '<=', '>', '>=')
    if (!op) return !!left.length
    const [a, b] = [left[0]?.value, side()[0]?.value]
    if (op === '==' || op === '!=') return same(a, b) === (op === '==')
    const kind = (v) => (typeof v === 'string' ? 1 : /^(n|bi)/.test(typeof v) ? 2 : NaN)
    return (op[1] === '=' && same(a, b)) || (kind(a) === kind(b) && (op[0] === '<' ? a < b : a > b))
  }
  const chain = (op, part) => {
    const found = [part()]
    while (next(op)) found.push(part())
    return op === '||' ? found.includes(true) : !found.includes(false)
  }
  const any = () => chain('||', () => chain('&&', one))
  const is = any()
  if (tokens.length) throw new Error(`The filter stops making sense at ${tokens[0]}`)
  return is
}

function select(node, part, root) {
  const { path, value } = node
  const list = Array.isArray(value)
  part = part.trim()
  if (part === '*') return children(node)
  if (part[0] === '?') return children(node).filter((c) => filter(part.slice(1), c.value, root))
  const slice = part.match(/^(-?\d*)\s*:\s*(-?\d*)\s*(?::\s*(-?\d*))?$/)
  if (slice) {
    const step = Number(slice[3] || 1)
    if (!(step > 0)) throw new Error('Take steps of 1 or more, as in [::2]')
    return list ? children(node).slice(slice[1] || 0, slice[2] || undefined).filter((_, i) => i % step === 0) : []
  }
  const key = literal(part)
  if (typeof key === 'number') return list && value.at(key) !== undefined ? [{ path: join(path, key < 0 ? value.length + key : key, true), value: value.at(key) }] : []
  return isContainer(value) && !list && Object.hasOwn(value, key) ? [{ path: join(path, key), value: value[key] }] : []
}

/** Everything a path such as .items[0].name finds. */
function run(path, value, root = value) {
  let nodes = [{ path: '$', value }]
  let rest = path.trim()
  while (rest) {
    const m = rest.match(new RegExp(`^(\\.\\.)?\\[((?:${QUOTED}|\\[(?:${QUOTED}|\\[[^\\]]*\\]|[^\\]'"[])*\\]|[^\\]'"[])+)\\]|^(\\.\\.?)(\\*|[^\\s.[\\]*'"]+)`))
    if (!m) throw new Error(`The path stops making sense at ${rest}`)
    if (m[1] || m[3] === '..') nodes = nodes.flatMap(everything)
    const parts = m[2] === undefined ? [m[4] === '*' ? '*' : JSON.stringify(m[4])] : split(m[2])
    nodes = nodes.flatMap((n) => parts.flatMap((p) => select(n, p, root)))
    rest = rest.slice(m[0].length)
  }
  return nodes
}

const text = (v) => (typeof v === 'string' ? v : show(v, 2))

/** $.a, .a and a are the same. */
const clean = (query) => query.trim().replace(/^\$/, '').replace(/^(?=[^.[])/, '.')

function rows(data, query) {
  const path = clean(query)
  let found = run(path.replace(/\.$/, ''), data)
  // One object or list: show what is in it. Nothing: complete the last name.
  if (found.length === 1) found.push(...children(found[0]))
  else if (!found.length) {
    const [, before, start] = path.match(/^(.*)\.(.*)$/s) ?? []
    if (start) found = run(before, data).flatMap(children).filter((n) => n.path.toLowerCase().includes('.' + start.toLowerCase(), n.path.lastIndexOf('.')))
  }
  return found.slice(0, 500).map((n) => ({
    id: n.path,
    title: n.path.slice(0, 300),
    subtitle: show(n.value).slice(0, 100),
    icon: isContainer(n.value) ? 'braces' : 'text',
    detail: () => '``````json\n' + text(n.value).slice(0, 20000) + '\n``````',
    copy: text(n.value),
    actions: [{ title: 'Look Inside', icon: 'arrow-right', run: (ctx) => (ctx.setQuery(n.path), false) }, { title: 'Copy Path', icon: 'link', run: () => ({ copy: n.path }) }],
  }))
}

export default {
  id: 'json-path',
  title: 'JSON Path',
  about: 'Explore JSON and pull values out of it with a path such as $.items[*].name.',
  icon: 'filter',
  tags: ['Data'],
  items: [
    {
      title: 'Query JSON',
      keywords: ['jsonpath', 'explore', 'search', 'filter', 'jq', 'extract', 'viewer', 'browse'],
      run: ({ selection }) => ({
        title: 'JSON Path',
        button: 'Explore',
        form: [{ name: 'text', label: 'JSON', type: 'textarea', value: selection }],
        submit({ text }) {
          let data
          try {
            data = JSON.parse(text, exact)
          } catch (e) {
            throw new Error('This is not valid JSON. ' + e.message)
          }
          return {
            title: 'JSON',
            placeholder: '$.items[0].name, $..id, $.items[?@.price < 10]',
            empty: 'Nothing is there',
            query: '$',
            split: true,
            wait: 60,
            list: (query) => rows(data, query),
            actions: [{ title: 'Copy All Results', icon: 'copy', run: (ctx) => ({ copy: show(run(clean(ctx.query), data).map((n) => n.value), 2) }) }],
          }
        },
      }),
    },
  ],
}

export const demo = 'query json'
const data = { shop: { items: [{ name: 'Tea', price: 5, tags: ['hot'] }, { name: 'Mug', price: 12.5 }, { name: 'Pot', price: 30, sale: true }], 'opening hours': null }, name: 'Corner Shop' }
const finds = (query, ...values) => ({ name: query, item: 0, submit: { text: JSON.stringify(data) }, then: [{ type: query, action: 'Copy All', copies: JSON.stringify(values, null, 2) }] })
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { text: JSON.stringify(data) }, rows: 3, shows: ['$.shop', '$.name'], then: [{ type: '$.shop', rows: 3, shows: '$.shop["opening hours"]' }, { type: 'shop.it', rows: 1, first: '$.shop.items' }, { select: 0, action: 'Look Inside', rows: 4, first: '$.shop.items' }] },
  { item: 0, submit: { text: JSON.stringify(data) }, then: [{ type: '$.shop.items[1].name', first: '$.shop.items[1].name', shows: '"Mug"' }, { enter: true, copies: 'Mug' }] },
  finds('$.shop.items[*].name', 'Tea', 'Mug', 'Pot'),
  finds('$..name', 'Corner Shop', 'Tea', 'Mug', 'Pot'),
  finds('$.shop.items[-1].price', 30),
  finds('$.shop.items[1:].name', 'Mug', 'Pot'),
  finds('$.shop.items[0,2].price', 5, 30),
  finds("$['shop']['opening hours']", null),
  finds('$.shop.items[?@.price < 20].name', 'Tea', 'Mug'),
  finds("$.shop.items[?(@.price >= 5 && @.name != 'Tea')].name", 'Mug', 'Pot'),
  finds("$.shop.items[?@.sale || @.tags[0] == 'hot'].name", 'Tea', 'Pot'),
  finds('$.shop.items[?!@.sale].name', 'Tea', 'Mug'),
  finds('$..*[0].name', 'Tea'),
  finds('$.shop.items[::2].name', 'Tea', 'Pot'),
  finds('$.shop.items[?(@.sale) || (@.price < 6)].name', 'Tea', 'Pot'),
  finds('$.shop.items[?@.price > 6 && (@.sale || @.tags)].name', 'Pot'),
  finds('$.shop.items[?@.name == $.name || @.price == $.shop.items[1].price].name', 'Mug'),
  finds("$.shop.items[0,?@.name == 'M\\u0075g'].name", 'Tea', 'Mug'),
  { item: 0, submit: { text: '[{"id":1234567890123456789},{"id":5}]' }, then: [{ type: '$[?@.id > 5].id', rows: 1 }, { type: '$[?@.id == 1234567890123456789].id', rows: 1 }, { enter: true, copies: '1234567890123456789' }] },
  { item: 0, submit: { text: JSON.stringify(data) }, then: { type: '$.shop.nothing', rows: 0, shows: 'Nothing is there' } },
  { item: 0, submit: { text: JSON.stringify(data) }, then: { type: '$.shop[', fails: 'stops making sense at [' } },
  { item: 0, submit: { text: JSON.stringify(data) }, then: { type: '$.shop.items[?price > 1]', fails: 'Put quotes around price. A key in a filter needs @. before it.' } },
  { item: 0, submit: { text: '{' }, fails: 'not valid JSON' },
])()
