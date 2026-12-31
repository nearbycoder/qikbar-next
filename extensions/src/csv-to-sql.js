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
  return rows.filter((r) => r.length > 1 || r[0])
}

function convert(csv, table, kind) {
  const mysql = kind === 'mysql'
  const [head, ...rows] = parse(csv)
  if (!rows.length) throw new Error('Paste a header line and at least one row')
  const long = rows.findIndex((r) => r.length > head.length)
  if (long >= 0) throw new Error(`Row ${long + 1} has more cells than the header`)
  // Always in quotes, because a column may be called order or user.
  const q = mysql ? '`' : '"'
  const name = (n) => q + n.replaceAll(q, q + q) + q
  const columns = head.map((n, i) => name(n.trim() || `column_${i + 1}`))
  // 007 and +47 are codes, not numbers.
  const isNumber = head.map((_, i) => rows.every((r) => !r[i] || /^-?(0|[1-9]\d{0,17})(\.\d+)?$/.test(r[i])))
  const value = (v, i) => (!v ? 'NULL' : isNumber[i] ? v : `${kind === 'mssql' && /[^\0-\x7f]/.test(v) ? 'N' : ''}'${(mysql ? v.replaceAll('\\', '\\\\') : v).replaceAll("'", "''")}'`)
  const out = []
  // SQL Server takes no more than 1000 rows in one statement.
  for (let at = 0; at < rows.length; at += 1000)
    out.push(`INSERT INTO ${table.split('.').map(name).join('.')} (${columns.join(', ')}) VALUES\n${rows.slice(at, at + 1000).map((r) => `  (${head.map((_, i) => value(r[i], i)).join(', ')})`).join(',\n')};`)
  return out.join('\n\n')
}

export default {
  id: 'csv-to-sql',
  title: 'CSV to SQL',
  about: 'Turn CSV rows into SQL INSERT statements, quoted safely.',
  icon: 'database',
  tags: ['Data'],
  items: [
    {
      title: 'Convert CSV to SQL',
      keywords: ['insert', 'values', 'import', 'seed', 'postgres', 'mysql', 'sqlite'],
      run: ({ selection }) => ({
        title: 'CSV to SQL',
        button: 'Convert',
        form: [
          { name: 'csv', label: 'CSV with a header line', type: 'textarea', value: selection, help: 'Columns with only numbers stay numbers. Empty cells become NULL.' },
          { name: 'table', label: 'Table', placeholder: 'users' },
          { name: 'kind', label: 'Database', type: 'select', value: 'std', options: [{ title: 'PostgreSQL, SQLite', value: 'std' }, { title: 'MySQL, MariaDB', value: 'mysql' }, { title: 'SQL Server', value: 'mssql' }] },
        ],
        submit({ csv, table, kind }) {
          const copy = convert(csv, table.trim(), kind)
          return { title: 'SQL', detail: `~~~~sql\n${copy}\n~~~~`, copy }
        },
      }),
    },
  ],
}

export const demo = 'csv to sql'

const sql = (values, copies) => ({ item: 0, then: [{ submit: values }, { enter: true, copies }] })
export const tests = [
  sql({ csv: "id,Full Name,zip\n1,O'Hara,007\n2.5,\"a, b\",\n", table: 'users' }, 'INSERT INTO "users" ("id", "Full Name", "zip") VALUES\n  (1, \'O\'\'Hara\', \'007\'),\n  (2.5, \'a, b\', NULL);'),
  sql({ csv: 'a;Order\nC:\\x;1', table: 'app.t', kind: 'mysql' }, "INSERT INTO `app`.`t` (`a`, `Order`) VALUES\n  ('C:\\\\x', 1);"),
  sql({ csv: 'user\nŁódź\nAnn', table: 'dbo.t', kind: 'mssql' }, 'INSERT INTO "dbo"."t" ("user") VALUES\n  (N\'Łódź\'),\n  (\'Ann\');'),
  { item: 0, submit: { csv: 'a,b\n1,2\n1,2,3', table: 't' }, fails: 'Row 2 has more cells' },
  { item: 0, submit: { csv: 'n\n' + '1\n'.repeat(1001), table: 't' }, then: { enter: true, copies: (t) => t.split('INSERT').length === 3 && t.split('(1)').length === 1002 } },
  { item: 0, submit: { csv: 'a,b', table: 't' }, fails: 'at least one row' },
  {
    item: 0,
    submit: { csv: "sku,name,price,stock\nLMP-01,Desk lamp,39.50,12\nCHR-04,Reader's chair,189,3\nRUG-11,Wool rug,120,\nMUG-02,Coffee mug,9.90,48", table: 'products' },
    then: { enter: true, preview: true, copies: `INSERT INTO "products" ("sku", "name", "price", "stock") VALUES
  ('LMP-01', 'Desk lamp', 39.50, 12),
  ('CHR-04', 'Reader''s chair', 189, 3),
  ('RUG-11', 'Wool rug', 120, NULL),
  ('MUG-02', 'Coffee mug', 9.90, 48);` },
  },
]
