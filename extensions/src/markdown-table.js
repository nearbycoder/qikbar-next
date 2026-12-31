/** Rows of cells from CSV, TSV or a list with semicolons. Quoted cells may hold separators and new lines. */
function parse(text) {
  const head = text.replace(/^[\r\n]+/, '').split(/\r?\n/)[0]
  // Tabs come from spreadsheets. Else the one that the first row has more of.
  const by = head.includes('\t') ? '\t' : head.split(';').length > head.split(',').length ? ';' : ','
  const rows = []
  for (const [, start, quoted, plain] of `\n${text}`.matchAll(new RegExp(`(${by}|\\r?\\n)(?: *"((?:[^"]|"")*)"|([^${by}\\r\\n]*))`, 'g'))) {
    if (/\n/.test(start)) rows.push([])
    rows.at(-1).push(quoted?.replaceAll('""', '"') ?? plain)
  }
  return rows.filter((r) => r.some((c) => c.trim()))
}

const width = (s) => [...s].length

function table(text) {
  const rows = parse(text).map((r) => r.map((c) => c.trim().replace(/\r?\n/g, '<br>').replaceAll('|', '\\|')))
  const columns = Array.from({ length: Math.max(...rows.map((r) => r.length)) }, (_, i) => {
    const cells = rows.map((r) => r[i] ?? '')
    const body = cells.slice(1).filter(Boolean)
    // Columns of numbers read best aligned to the right.
    return { cells, right: body.length && body.every((c) => /^[-+$€£]?[\d.,]+\s?%?$/.test(c)), size: Math.max(3, ...cells.map(width)) }
  })
  const line = (cell) => `| ${columns.map(cell).join(' | ')} |`
  const rule = line((c) => (c.right ? '-'.repeat(c.size - 1) + ':' : '-'.repeat(c.size)))
  const lines = rows.map((_, i) => line(({ cells, right, size }) => (right ? ' '.repeat(size - width(cells[i])) + cells[i] : cells[i] + ' '.repeat(size - width(cells[i])))))
  return [lines[0], rule, ...lines.slice(1)].join('\n')
}

export default {
  id: 'markdown-table',
  title: 'Markdown Table',
  about: 'Turn CSV or cells copied from a spreadsheet into a Markdown table.',
  icon: 'table',
  tags: ['Text'],
  items: [
    {
      title: 'Make a Markdown Table',
      keywords: ['csv', 'tsv', 'excel', 'google sheets', 'spreadsheet', 'convert', 'github'],
      run: ({ selection }) => ({
        title: 'Markdown Table',
        button: 'Make Table',
        form: [{ name: 'text', label: 'Cells', type: 'textarea', value: selection, placeholder: 'Name, Price\nTea, 2.50', help: 'Paste from a spreadsheet, or separate cells with commas, semicolons or tabs. The first row is the head.' }],
        submit({ text }) {
          if (!text.trim()) throw new Error('Paste at least one row of cells')
          return { title: 'Result', detail: table(text) }
        },
      }),
    },
  ],
}

export const demo = 'markdown table'
const makes = (name, text, copies) => ({ name, item: 0, submit: { text }, then: { enter: true, copies } })
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { text: 'City,Country,People\nTokyo,Japan,14000000\nParis,France,2100000\nOslo,Norway,720000' }, then: { enter: true, copies: /^\| City  \| Country \|   People \|/, preview: true } },
  makes('CSV', 'Name,Price\n"Tea, green",2.50\n"a ""b"" | c",10', '| Name       | Price |\n| ---------- | ----: |\n| Tea, green |  2.50 |\n| a "b" \\| c |    10 |'),
  makes('spreadsheet cells with gaps', 'A\tB\tC\r\n1\t\tx, y\r\n\r\n2', '|   A | B   | C    |\n| --: | --- | ---- |\n|   1 |     | x, y |\n|   2 |     |      |'),
  makes('semicolons and lines in a cell', 'a;b\n"x\ny";1,5', '| a      |   b |\n| ------ | --: |\n| x<br>y | 1,5 |'),
  makes('spaces before quotes', 'a, b; c\n1, "x, y"', '|   a | b; c |\n| --: | ---- |\n|   1 | x, y |'),
  makes('empty corner', '\tA\nx\t1', '|     |   A |\n| --- | --: |\n| x   |   1 |'),
  { item: 0, submit: { text: ' \n ' }, fails: 'at least one row' },
  { selection: 'a,b', item: 0, submit: {}, shows: '| a   | b   |\n| --- | --- |' },
])()
