/** RFC 4180, with whichever separator the first line has most of. */
function parse(text) {
  text = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n')
  // Separators inside quotes don't count.
  const [first] = text.replace(/(^|[,;\t|])"(?:[^"]|"")*"/g, '$1').split('\n')
  const sep = [',', ';', '\t', '|'].map((s) => [first.split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1]
  const rows = [[]]
  for (const [, quoted, plain, end] of text.matchAll(new RegExp(`(?:"((?:[^"]|"")*)"|([^${sep}\\n]*))([${sep}]|\\n|$)`, 'g'))) {
    rows.at(-1).push(quoted?.replaceAll('""', '"') ?? plain)
    if (!end) break
    if (end !== sep) rows.push([])
  }
  return { sep, rows: rows.filter((r) => r.length > 1 || r[0]) }
}

const write = (rows, sep) => rows.map((r) => r.map((v) => (/["\r\n]/.test(v) || v.includes(sep) ? `"${v.replaceAll('"', '""')}"` : v)).join(sep)).join('\n')

function choose({ sep, rows }) {
  const names = rows[0].map((n, i) => n.trim().replace(/\s+/g, ' ') || `Column ${i + 1}`)
  if (!names[1]) throw new Error('Paste CSV with at least two columns')
  return {
    title: `${names.length} columns, ${rows.length - 1} row${rows.length === 2 ? '' : 's'}`,
    button: 'Make CSV',
    form: [{ name: 'columns', label: 'Columns to keep', type: 'textarea', value: names.join('\n'), help: 'One per line, in the order you want. Delete lines to drop columns. “old = new” renames one.' }],
    submit({ columns }) {
      const taken = {}
      const picked = columns.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
        const [, from, to] = names.includes(line) ? [0, line, line] : (line.match(/^(.*?)\s*=\s*(.+)$/) ?? [0, line, line])
        // Two columns with one name: the second line means the second column.
        const next = names.indexOf(from, (taken[from] ?? -1) + 1)
        const at = next < 0 ? names.indexOf(from) : next
        taken[from] = at
        if (at < 0) throw new Error(`There is no column “${from}”`)
        return { at, to }
      })
      const copy = write([picked.map((p) => p.to), ...rows.slice(1).map((r) => picked.map((p) => r[p.at] ?? ''))], sep)
      return { title: 'New CSV', detail: `~~~~csv\n${copy}\n~~~~`, copy }
    },
  }
}

export default {
  id: 'csv-columns',
  title: 'CSV Columns',
  about: 'Keep, drop, reorder and rename the columns of a CSV.',
  icon: 'table',
  tags: ['Data'],
  items: [
    {
      title: 'Pick CSV Columns',
      keywords: ['select', 'reorder', 'remove', 'rename', 'delete', 'cut', 'tsv'],
      run: ({ selection }) => ({
        title: 'CSV Columns',
        button: 'Next: Choose Columns',
        form: [{ name: 'csv', label: 'CSV with a header line', type: 'textarea', value: selection, placeholder: 'name,city,age\nAnn,Oslo,9' }],
        submit: ({ csv }) => choose(parse(csv)),
      }),
    },
  ],
}

export const demo = 'csv columns'

const csv = 'id,name,note\n1,Ann,"a, b"\n2,"Bo ""B""",\n'
const start = { item: 0, submit: { csv }, shows: ['3 columns, 2 rows', 'id\nname\nnote'] }
export const tests = [
  { ...start, then: [{ submit: { columns: 'note\nname = Full name\n' } }, { enter: true, copies: 'note,Full name\n"a, b",Ann\n,"Bo ""B"""' }] },
  { item: 0, submit: { csv: 'a;b\n1;2;3\n4' }, then: [{ submit: { columns: 'b\na\nb' } }, { enter: true, copies: 'b;a;b\n2;1;2\n;4;' }] },
  { item: 0, submit: { csv: 'a,a,,"x;y;z"\r\n1,2,3,4\r\n' }, then: [{ submit: {} }, { enter: true, copies: 'a,a,Column 3,x;y;z\n1,2,3,4' }] },
  { ...start, then: { submit: { columns: 'nope' }, fails: 'There is no column “nope”' } },
  { item: 0, submit: { csv: 'one\n1' }, fails: 'at least two columns' },
  {
    item: 0,
    submit: { csv: 'sku,product,supplier,price,stock\nT-101,Oak table,Nordwood,249,12\nC-204,Desk chair,Seatline,129,40\nL-310,Floor lamp,Lumen,79,25\nS-415,Bookshelf,Nordwood,159,8\n' },
    then: [{ submit: { columns: 'product = Product\nprice = Price\nstock = In stock' } }, { enter: true, copies: 'Product,Price,In stock\nOak table,249,12\nDesk chair,129,40\nFloor lamp,79,25\nBookshelf,159,8', preview: true }],
  },
]
