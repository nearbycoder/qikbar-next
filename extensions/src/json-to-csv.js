// Numbers too long for JavaScript, such as many ids, keep their digits.
const exact = (_, v, from) => (/^-?\d{16,}$/.test(from?.source) ? BigInt(from.source) : v)

/** One level: {"a":{"b":1}} becomes {"a.b":1}. Lists of plain values share a cell. */
function flat(value, path = '', out = Object.create(null)) {
  if (Array.isArray(value) && value.every((v) => !v || typeof v !== 'object')) out[path || 'value'] = value.join('; ')
  else if (value && typeof value === 'object') for (const k in value) flat(value[k], path ? `${path}.${k}` : k, out)
  else out[path || 'value'] = value ?? ''
  return out
}

function convert(text, by) {
  let data
  try {
    data = JSON.parse(text, exact)
  } catch (e) {
    throw new Error('This is not valid JSON. ' + e.message)
  }
  // Answers often wrap the list: { "items": […] }.
  if (!Array.isArray(data)) data = Object.values(data ?? {}).find((v) => Array.isArray(v) && typeof v[0] === 'object') ?? [data]
  const rows = data.map((d) => flat(d))
  const columns = [...new Set(rows.flatMap(Object.keys))]
  if (!columns.length) throw new Error('There are no values in this JSON')
  const cell = (v) => (/["\r\n]|^\s|\s$/.test(v) || String(v).includes(by) ? `"${String(v).replaceAll('"', '""')}"` : v)
  return [columns, ...rows.map((r) => columns.map((c) => r[c] ?? ''))].map((r) => r.map(cell).join(by)).join('\n')
}

function save(csv) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })) // The mark makes Excel read UTF-8.
  a.download = 'data.csv'
  a.click()
  URL.revokeObjectURL(a.href)
  return { toast: 'data.csv saved' }
}

const BY = { Commas: ',', Semicolons: ';', 'Tabs, to paste into a spreadsheet': '\t' }

export default {
  id: 'json-to-csv',
  title: 'JSON to CSV',
  about: 'Turn a list of JSON objects into CSV. Nested values become columns.',
  icon: 'table',
  tags: ['Data'],
  items: [
    {
      title: 'Convert JSON to CSV',
      keywords: ['excel', 'spreadsheet', 'tsv', 'export', 'table', 'download'],
      run: ({ selection }) => ({
        title: 'JSON to CSV',
        button: 'Convert',
        form: [
          { name: 'text', label: 'JSON', type: 'textarea', value: selection, help: 'From an object with a list of objects inside, only the list is used.' },
          { name: 'by', label: 'Separate with', type: 'select', value: 'Commas', options: Object.keys(BY) },
        ],
        submit({ text, by }) {
          const csv = convert(text, BY[by])
          return { title: 'Result', detail: '``````\n' + csv + '\n``````', copy: csv, actions: [{ title: 'Save as File', icon: 'download', run: () => save(csv) }] }
        },
      }),
    },
  ],
}

export const demo = 'json to csv'
const makes = (json, copies, by = 'Commas') => ({ name: JSON.stringify(json).slice(0, 30), item: 0, submit: { text: JSON.stringify(json), by }, then: { enter: true, copies } })
export const tests = /* @__PURE__ */ (() => [
  makes([{ id: 1, name: 'A, "B"', geo: { lat: 1.5 } }, { id: 2, tags: ['x', 'y'], ok: false, no: null }], 'id,name,geo.lat,tags,ok,no\n1,"A, ""B""",1.5,,,\n2,,,x; y,false,'),
  makes({ total: 1, items: [{ a: 'x\ny' }, { a: ' z' }] }, 'a\n"x\ny"\n" z"'),
  makes([1, 'two'], 'value\n1\ntwo'),
  makes({ a: 1, b: 1 }, 'a;b\n1;1', 'Semicolons'),
  makes([{ a: [{ b: 1 }, { b: 2 }] }], 'a.0.b,a.1.b\n1,2'),
  { item: 0, submit: { text: '[{"id":1234567890123456789,"constructor":1},{}]' }, then: { enter: true, copies: 'id,constructor\n1234567890123456789,1\n,' } },
  { item: 0, submit: { text: '[{"a":"é"}]' }, then: { action: 'Save', downloads: { name: 'data.csv', text: /^\ufeff?a\né$/ }, shows: 'data.csv saved' } },
  { item: 0, submit: { text: '[{a}]' }, fails: 'not valid JSON' },
  { item: 0, submit: { text: '[]' }, fails: 'no values' },
  {
    item: 0,
    submit: { text: '[{"product":"Desk lamp","price":39.9,"stock":{"shop":12,"online":80}},{"product":"Bookshelf","price":129,"stock":{"shop":3,"online":25}},{"product":"Chair, oak","price":89,"stock":{"shop":7,"online":0}}]' },
    shows: 'product,price,stock.shop,stock.online\nDesk lamp,39.9,12,80\nBookshelf,129,3,25\n"Chair, oak",89,7,0',
    then: { enter: true, copies: /^product,price,/, preview: true },
  },
])()
