/** What a cell says. A line break or a block inside it separates words. */
function words(cell) {
  const copy = cell.cloneNode(true)
  for (const x of copy.querySelectorAll('script,style,template')) x.remove()
  for (const x of copy.querySelectorAll('br,p,div,li,tr,td,th')) x.before(' ')
  return copy.textContent.trim().replace(/\s+/g, ' ')
}

/** Cells as text. A cell that spans rows or columns is repeated, so columns stay in line. */
function grid(table) {
  const out = []
  ;[...table.rows].forEach((tr, y) => {
    let x = 0
    out[y] ??= []
    for (const cell of tr.cells) {
      while (out[y][x] !== undefined) x++
      const text = words(cell)
      for (let r = 0; r < (cell.rowSpan || 1) && y + r < table.rows.length; r++) for (let c = 0; c < (cell.colSpan || 1); c++) (out[y + r] ??= [])[x + c] = text
    }
  })
  return out.filter((r) => r.length)
}

const csv = (rows) => rows.map((r) => Array.from(r, (v = '') => (/[",]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v)).join(',')).join('\r\n')

function name(table, i) {
  const label = table.caption?.textContent || table.getAttribute('aria-label')
  if (label?.trim()) return label.trim().replace(/\s+/g, ' ').slice(0, 100)
  // The last heading before the table.
  const heading = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].findLast((h) => h.compareDocumentPosition(table) & 4)
  return heading?.textContent.trim().slice(0, 100) || `Table ${i + 1}`
}

export default {
  id: 'html-table-to-csv',
  title: 'HTML Table to CSV',
  about: 'Copy or download any table on this page as CSV.',
  icon: 'table',
  tags: ['Data'],
  items: [
    {
      title: 'Convert Page Table to CSV',
      keywords: ['export', 'spreadsheet', 'excel', 'extract', 'scrape', 'download'],
      run() {
        const tables = [...document.querySelectorAll('table')].map((t, i) => ({ rows: grid(t), title: name(t, i), i })).filter((t) => t.rows.length)
        return {
          title: 'Tables on This Page',
          empty: 'This page has no tables',
          list: tables.map(({ rows, title, i }) => ({
            id: `${i}`,
            title,
            subtitle: Array.from(rows[0]).filter(Boolean).join(', ').slice(0, 50),
            hint: `${rows.length} × ${Math.max(...rows.map((r) => r.length))}`,
            icon: 'table',
            copy: csv(rows),
            actions: [
              { title: 'Copy for a Spreadsheet', icon: 'copy', run: () => ({ copy: rows.map((r) => Array.from(r).join('\t')).join('\n'), toast: 'Copied. Paste it into a sheet.' }) },
              {
                title: 'Download CSV',
                icon: 'download',
                run() {
                  const a = document.createElement('a')
                  // The first character tells Excel that this is UTF-8.
                  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv(rows)], { type: 'text/csv' }))
                  a.download = `${title.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replaceAll(' ', '-').toLowerCase() || 'table'}.csv`
                  a.click()
                  setTimeout(() => URL.revokeObjectURL(a.href), 9999)
                  return { toast: 'CSV saved' }
                },
              },
            ],
          })),
        }
      },
    },
  ],
}

export const demo = 'table to csv'

const html =
  '<h2>Prices</h2><table><tr><th>Item</th><th>Net, €</th></tr><tr><td>A "big"\n one</td><td>1</td></tr></table><table><caption>Plan</caption><tr><td rowspan="2">Q1</td><td>Jan</td><td>a</td></tr><tr><td colspan="2">Feb</td></tr></table><table></table>'
const rows = (...lines) => `<table>${lines.map((l) => `<tr><td>${l.replaceAll(',', '</td><td>')}</td></tr>`).join('')}</table>`
export const tests = [
  { html, item: 0, rows: 2, shows: ['Prices', '2 × 2', 'Plan', 'Item, Net, €'], then: { pick: 0, copies: 'Item,"Net, €"\r\n"A ""big"" one",1' } },
  { html, item: 0, pick: 'Plan', copies: 'Q1,Jan,a\r\nQ1,Feb,Feb' },
  { html, item: 0, select: 'Plan', action: 'for a Spreadsheet', copies: 'Q1\tJan\ta\nQ1\tFeb\tFeb' },
  { html, item: 0, action: 'Download CSV', downloads: { name: 'prices.csv', text: /Item,"Net, €"/ }, shows: 'CSV saved' },
  { html: '<table><caption>(A)</caption><tr><td>1 Main St<br>Oslo<style>a{}</style></td><td><p>x</p><p>y</p></td></tr></table>', item: 0, action: 'Download CSV', downloads: { name: 'a.csv', text: /1 Main St Oslo,x y$/ } },
  { item: 0, rows: 0, shows: 'This page has no tables' },
  {
    html: `<h2>Opening hours</h2>${rows('Day,Open,Close', 'Monday to Friday,09:00,18:00', 'Saturday,10:00,16:00')}<h2>Shipping rates</h2>${rows('Country,Standard,Express', 'Germany,€4.90,€9.90', 'France,€6.90,€12.90', 'Spain,€7.90,€14.90')}<h2>Size guide</h2>${rows('Size,Chest,Waist,Length', 'S,92 cm,78 cm,69 cm', 'M,98 cm,84 cm,71 cm', 'L,104 cm,90 cm,73 cm')}`,
    item: 0,
    pick: 'Shipping rates',
    copies: 'Country,Standard,Express\r\nGermany,€4.90,€9.90\r\nFrance,€6.90,€12.90\r\nSpain,€7.90,€14.90',
    preview: true,
  },
]
