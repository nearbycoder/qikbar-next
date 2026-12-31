/** The text of a cell, with a space where a line or block ends. */
const words = (n) => (n.nodeType === 3 ? n.data : /^(STYLE|SCRIPT)$/.test(n.nodeName) ? '' : [...n.childNodes].map(words).join('') + (/^(BR|P|DIV|LI)$/.test(n.nodeName) ? ' ' : ''))

/** The cells as a grid of text. A cell over several columns or rows leaves the others empty. */
function grid(table) {
  const out = []
  ;[...table.rows].forEach((row, y) => {
    let x = 0
    out[y] ??= []
    for (const cell of row.cells) {
      while (out[y][x] !== undefined) x++
      for (let i = 0; i < (cell.rowSpan || 1) && y + i < table.rows.length; i++) for (let j = 0; j < (cell.colSpan || 1); j++) (out[y + i] ??= [])[x + j] = i || j ? '' : words(cell).replace(/\s+/g, ' ').trim()
    }
  })
  const width = out.reduce((n, r) => Math.max(n, r.length), 0)
  return out.map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ''))
}

const csv = (rows) => rows.map((r) => r.map((v) => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v)).join(',')).join('\n')
const markdown = (rows) => {
  const line = (r) => `| ${r.map((v) => v.replaceAll('|', '\\|')).join(' | ')} |`
  return [line(rows[0]), line(rows[0].map(() => '---')), ...rows.slice(1).map(line)].join('\n')
}

/** Columns without a name, or with one that is taken, get their number. */
const json = ([head, ...rows]) => {
  const names = head.map((h, i) => (!h ? `column${i + 1}` : head.indexOf(h) < i ? `${h} ${i + 1}` : h))
  return JSON.stringify(rows.map((r) => Object.fromEntries(r.map((v, i) => [names[i], v]))), null, 2)
}

const FORMATS = { Markdown: markdown, 'Tabs, for spreadsheets': (rows) => rows.map((r) => r.join('\t')).join('\n'), JSON: json }

const list = () =>
  [...document.querySelectorAll('table')].flatMap((table, i) => {
    const rows = grid(table)
    if (!rows[0]?.[0] && !rows[1]) return []
    return {
      id: String(i),
      title: (table.caption?.textContent.trim() || rows[0].filter(Boolean).join(', ') || `Table ${i + 1}`).slice(0, 100),
      hint: `${rows.length} × ${rows[0].length}`,
      icon: 'table',
      copy: csv(rows),
      detail: () => markdown(rows.slice(0, 12)),
      actions: [
        ...Object.entries(FORMATS).map(([name, make]) => ({ title: `Copy as ${name}`, icon: 'copy', run: () => ({ copy: make(rows) }) })),
        { title: 'Show on Page', icon: 'eye', run: () => table.scrollIntoView({ block: 'center' }) },
      ],
    }
  })

export default {
  id: 'page-tables',
  title: 'Copy Page Tables',
  about: 'Copy any table on the page as CSV, Markdown, JSON or for a spreadsheet.',
  icon: 'table',
  tags: ['Page'],
  items: [
    {
      title: 'Copy Page Tables',
      keywords: ['csv', 'excel', 'markdown', 'json', 'spreadsheet', 'export', 'data'],
      run: () => ({ title: 'Tables. Enter copies CSV', placeholder: 'Find a table', empty: 'This page has no tables', split: true, list: list() }),
    },
  ],
}

export const demo = 'copy page tables'

const html = `<table><caption>Bees</caption><tr><th>Kind</th><th>Size, mm</th></tr><tr><td>Honey "bee"</td><td>12</td></tr><tr><td>Mason|bee</td><td>9</td></tr></table>
<table><tr><td rowspan="2">A</td><td colspan="2">B</td></tr><tr><td>C</td><td> D
 d</td></tr></table><table></table>`
const tableOf = (name, rows) => `<table><caption>${name}</caption>${rows.map((r) => `<tr><td>${r.split('|').join('</td><td>')}</td></tr>`).join('')}</table>`
const lakes = /* @__PURE__ */ (() =>
  tableOf('Largest lakes', ['Lake|Where|Area, km²', 'Caspian Sea|Asia, Europe|371,000', 'Superior|North America|82,100', 'Victoria|Africa|68,800', 'Huron|North America|59,600']) +
  tableOf('Deepest lakes', ['Lake|Where|Depth, m', 'Baikal|Russia|1,642', 'Tanganyika|Africa|1,470', 'Crater Lake|Oregon|594']))()
export const tests = [
  { html, item: 0, rows: 2, first: 'Bees', shows: ['3 × 2', '2 × 3', '| Kind | Size, mm |'], then: { pick: 0, copies: 'Kind,"Size, mm"\n"Honey ""bee""",12\nMason|bee,9' } },
  { html, item: 0, pick: 1, copies: 'A,B,\n,C,D d' },
  { html, item: 0, action: 'Markdown', copies: '| Kind | Size, mm |\n| --- | --- |\n| Honey "bee" | 12 |\n| Mason\\|bee | 9 |' },
  { html, item: 0, action: 'JSON', copies: (text) => JSON.parse(text)[1]['Size, mm'] === '9' },
  { html, item: 0, action: 'spreadsheets', copies: /^Kind\tSize, mm\n/ },
  { name: 'equal names and line breaks', html: '<table><tr><th>A</th><th>A</th><th></th></tr><tr><td>1<br>2</td><td><p>x</p><p>y</p></td><td>3</td></tr></table>', item: 0, action: 'JSON', copies: (text) => JSON.stringify(JSON.parse(text)) === '[{"A":"1 2","A 2":"x y","column3":"3"}]' },
  { item: 0, rows: 0, shows: 'no tables' },
  { html: lakes, item: 0, rows: 2, first: 'Largest lakes', shows: ['5 × 3', '| Superior | North America | 82,100 |'], preview: true },
]
