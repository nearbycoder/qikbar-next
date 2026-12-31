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

const compare = (a, b) => (a === '') - (b === '') || a - b || a.localeCompare(b, undefined, { numeric: true })
const escape = (text) => text.replace(/[\\`*|<[~]/g, '\\$&').replace(/\s+/g, ' ')

function view([head, ...rows], by = -1, down = false) {
  if (!rows.length) throw new Error('Paste a header line and at least one row')
  // A row may be longer than the header.
  const names = Array.from({ length: Math.max(head.length, ...rows.map((r) => r.length)) }, (_, i) => head[i]?.trim() || `Column ${i + 1}`)
  const sorted = by < 0 ? rows : rows.toSorted((a, b) => compare(a[by] ?? '', b[by] ?? '') * (down && a[by] && b[by] ? -1 : 1))
  return {
    title: `${rows.length.toLocaleString()} row${rows.length > 1 ? 's' : ''}${by < 0 ? '' : ` by ${names[by]}${down ? ', descending' : ''}`}`,
    placeholder: 'Filter rows',
    empty: 'No row has this text',
    split: true,
    list: sorted.map((r, i) => ({
      id: `${i}`,
      title: r.filter(Boolean).join(' · ').slice(0, 150) || '(empty)',
      keywords: r,
      icon: 'table',
      detail: names.map((n, c) => `| ${escape(n)} | ${escape(r[c] ?? '')} |${c ? '' : '\n|-|-|'}`).join('\n'),
      copy: r.join('\t'),
      actions: [{ title: 'Copy Row as JSON', icon: 'braces', run: () => ({ copy: JSON.stringify(Object.fromEntries(names.map((n, c) => [n, r[c] ?? ''])), null, 2) }) }],
    })),
    actions: names.map((name, c) => ({
      title: `Sort by ${name}${c === by && !down ? ', Descending' : ''}`,
      icon: 'filter',
      run: (ctx) => (ctx.render(view([head, ...rows], c, c === by && !down)), false),
    })),
  }
}

const pick = () =>
  new Promise((done) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.csv,.tsv,.txt,text/csv'
    input.onchange = () => done(input.files[0])
    input.oncancel = () => done()
    input.click()
  })

export default {
  id: 'csv-viewer',
  title: 'CSV Viewer',
  about: 'Search, sort and read the rows of a CSV or TSV, pasted or from a file.',
  icon: 'table',
  tags: ['Data'],
  items: [
    {
      title: 'View CSV',
      keywords: ['table', 'tsv', 'spreadsheet', 'excel', 'sort', 'filter', 'paste'],
      run: ({ selection }) => ({
        title: 'View CSV',
        button: 'View Rows',
        form: [{ name: 'csv', label: 'CSV with a header line', type: 'textarea', value: selection, placeholder: 'name,city\nAnn,Oslo' }],
        submit: ({ csv }) => view(parse(csv)),
      }),
    },
    {
      title: 'Open CSV File',
      icon: 'file',
      keywords: ['table', 'tsv', 'spreadsheet', 'import'],
      async run() {
        const file = await pick()
        return file ? view(parse(await file.text())) : false
      },
    },
  ],
}

export const demo = 'view csv'

const csv = 'name,city,age\r\nAnn,"Oslo, ""old"" town",9\r\nBo,Rome,10\r\n\r\nCy,,1.5\r\n'
const choose = (file) => (page) => {
  page.window.HTMLInputElement.prototype.click = function () {
    Object.defineProperty(this, 'files', { value: [file] })
    this[file ? 'onchange' : 'oncancel']()
  }
}
export const tests = [
  { item: 0, submit: { csv: 'Product,Roast,Price,Stock\nHouse Blend,Medium,12.50,48\nMorning Light,Light,14.00,31\nNight Shift,Dark,13.25,17\nDecaf,Medium,12.75,9' }, rows: 4, first: /^House Blend/, shows: '| Price | 12.50 |', preview: true },
  {
    item: 0,
    then: [
      { submit: { csv }, rows: 3, shows: ['3 rows', 'Ann · Oslo, "old" town · 9', '| age | 9 |'] },
      { action: 'Sort by age', first: 'Cy · 1.5', shows: 'by age', closed: false },
      { action: 'Sort by age, Descending', first: 'Bo · Rome · 10' },
      { action: 'Sort by city', first: /^Ann/, check: ({ rows }) => rows.at(-1).title === 'Cy · 1.5' },
      { type: 'rome', rows: 1 },
      { action: 'Copy Row as JSON', copies: '{\n  "name": "Bo",\n  "city": "Rome",\n  "age": "10"\n}' },
    ],
  },
  { item: 0, submit: { csv: 'a;b\n1;2,5' }, then: { pick: 0, copies: '1\t2,5' } },
  { item: 0, submit: { csv: '"a;b;c",d\r1,2,3' }, rows: 1, shows: ['| a;b;c | 1 |', '| Column 3 | 3 |'] },
  { item: 0, submit: { csv: 'only a header' }, fails: 'at least one row' },
  { before: choose(new File(['\ufeffx\ty\n1\t2'], 'a.tsv')), item: 1, rows: 1, shows: '| x | 1 |' },
  { before: choose(), item: 1, closed: false },
]
