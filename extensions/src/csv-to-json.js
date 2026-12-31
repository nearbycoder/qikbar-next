/** Rows of cells. Quoted cells may hold separators, quotes and new lines. */
function parse(text) {
  text = text.replace(/\r\n?/g, '\n')
  const head = text.replace(/(^|[,;\t|])"(?:[^"]|"")*"/g, '$1').split('\n')[0]
  // The separator is whichever is most common in the first row.
  const by = [',', ';', '\t', '|'].sort((a, b) => head.split(b).length - head.split(a).length)[0]
  const rows = []
  for (const [, start, quoted, plain] of `\n${text}`.matchAll(new RegExp(`([${by}]|\\n)(?:"((?:[^"]|"")*)"(?=[${by}\\n]|$)|([^${by}\\n]*))`, 'g'))) {
    if (start === '\n') rows.push([])
    rows.at(-1).push(quoted?.replaceAll('""', '"') ?? plain.trim())
  }
  return rows.filter((r) => r.some(Boolean))
}

/** Codes with leading zeros and very long numbers stay text. */
const typed = (cell) =>
  /^-?(0|[1-9]\d*)(\.\d+)?$/.test(cell) && cell.replace(/\D/g, '').length < 16 ? Number(cell) : /^(true|false)$/i.test(cell) ? cell.toLowerCase() === 'true' : cell || null

function convert({ text, types, head }) {
  const rows = parse(text.replace(/^\ufeff/, ''))
  const read = (cell = '') => (types ? typed(cell) : cell)
  if (!head) return rows.map((r) => r.map(read))
  const [names = [], ...body] = rows
  if (!body.length) throw new Error('Paste a row of names and at least one row of values')
  const width = Math.max(...rows.map((r) => r.length))
  const seen = new Set()
  const keys = Array.from({ length: width }, (_, i) => {
    const name = names[i] || `column${i + 1}`
    let key = name
    for (let n = 2; seen.has(key) || (n > 2 && rows[0].includes(key)); n++) key = `${name}_${n}`
    seen.add(key)
    return key
  })
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, read(r[i])])))
}

export default {
  id: 'csv-to-json',
  title: 'CSV to JSON',
  about: 'Turn CSV or cells from a spreadsheet into JSON.',
  icon: 'braces',
  tags: ['Data'],
  items: [
    {
      title: 'Convert CSV to JSON',
      keywords: ['excel', 'google sheets', 'tsv', 'spreadsheet', 'import', 'table'],
      run: ({ selection }) => ({
        title: 'CSV to JSON',
        button: 'Convert',
        form: [
          { name: 'text', label: 'CSV', type: 'textarea', value: selection, help: 'Commas, semicolons, tabs and bars all work.' },
          { name: 'head', label: 'The first row has the names', type: 'checkbox', value: true },
          { name: 'types', label: 'Read numbers, true, false and empty cells as such', type: 'checkbox', value: true },
        ],
        submit(values) {
          const data = convert(values)
          const copy = JSON.stringify(data, null, 2)
          return { title: 'Result', detail: '``````json\n' + copy + '\n``````', copy }
        },
      }),
    },
  ],
}

export const demo = 'csv to json'
const makes = (name, values, want, preview) => ({ name, item: 0, submit: values, then: { enter: true, copies: JSON.stringify(want, null, 2), preview } })
export const tests = /* @__PURE__ */ (() => [
  makes('types and quotes', { text: '\ufeffid,name,zip,ok,x\r\n1,"Ann ""A"", Jr",007,TRUE,\r\n-2.5,"two\nlines",12345678901234567890,no\r\n' }, [
    { id: 1, name: 'Ann "A", Jr', zip: '007', ok: true, x: null },
    { id: -2.5, name: 'two\nlines', zip: '12345678901234567890', ok: 'no', x: null },
  ]),
  makes('semicolons, all text', { text: 'a;b\n1,5;', types: false }, [{ a: '1,5', b: '' }]),
  makes('no names', { text: '1\t2\n3\t4', head: false }, [[1, 2], [3, 4]]),
  makes('missing and repeated names', { text: 'a,a,\n1,2,3,4' }, [{ a: 1, a_2: 2, column3: 3, column4: 4 }]),
  makes('a taken name', { text: 'a,a,a_2\n1,2,3' }, [{ a: 1, a_3: 2, a_2: 3 }]),
  makes('separators in quotes, long decimals', { text: '"a;b;c","x ""y"""\r1.234567890123456789,2' }, [{ 'a;b;c': '1.234567890123456789', 'x "y"': 2 }]),
  makes('empty first cell', { text: ',b\n1,2' }, [{ column1: 1, b: 2 }]),
  { item: 0, submit: { text: 'only,names' }, fails: 'at least one row of values' },
  { selection: 'a|b\n1|2', item: 0, submit: {}, shows: '"b": 2' },
  makes('a small table', { text: 'city,country,population,capital\nLisbon,Portugal,545796,true\nPorto,Portugal,231800,false\nMadrid,Spain,3332035,true' }, [
    { city: 'Lisbon', country: 'Portugal', population: 545796, capital: true },
    { city: 'Porto', country: 'Portugal', population: 231800, capital: false },
    { city: 'Madrid', country: 'Spain', population: 3332035, capital: true },
  ], true),
])()
