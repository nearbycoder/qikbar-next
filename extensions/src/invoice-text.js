/** Two decimals, unless the currency has others: yen have none, Kuwaiti dinars three. */
const decimals = (currency) => {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits
  } catch {
    return 2
  }
}
const NUMBER = '((?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?)'
/** Name, quantity and price. A comma without a space is part of a number: 1,200. */
const LINE = new RegExp(`^(.+?)(?:, +|[;\\t] *)(?:${NUMBER}(?:, +|[;\\t] *| ?[x×] ?))?${NUMBER}$`)
const amount = (text) => +text.replaceAll(',', '')
const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean)
const block = (text) => lines(text).join('  \n')

/** The number after "2026-009" is "2026-010". */
const next = (number) => number.replace(/\d+$/, (n) => String(+n + 1).padStart(n.length, '0'))

function invoice({ from, to, number, date, items, currency, tax = 0, note }) {
  const digits = decimals(currency)
  const money = (n, most = digits) => n.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: most })
  // 1.005 is a little less in binary, but must become 1.01.
  const round = (n) => Math.round(+(n * 10 ** digits).toPrecision(14)) / 10 ** digits
  let sum = 0
  const rows = lines(items).map((line) => {
    const [, name, count = '1', price] = line.match(LINE)
    const total = round(amount(count) * amount(price))
    sum += total
    return `| ${name.replaceAll('|', '\\|')} | ${count} | ${money(amount(price), 4)} | ${money(total)} |`
  })
  const extra = round((sum * tax) / 100)
  const day = new Date(date).toLocaleDateString(undefined, { dateStyle: 'long', timeZone: 'UTC' })
  return [
    `# Invoice ${number}`,
    `Date: ${day}`,
    `**From**  \n${block(from)}`,
    `**To**  \n${block(to)}`,
    ['| Item | Quantity | Price | Amount |', '| --- | ---: | ---: | ---: |', ...rows].join('\n'),
    ...(tax ? [`Subtotal: ${money(sum)}  \nTax ${tax}%: ${money(extra)}`] : []),
    `**Total: ${[currency, money(sum + extra)].filter(Boolean).join(' ')}**`,
    ...(note ? [block(note)] : []),
  ].join('\n\n')
}

export default {
  id: 'invoice-text',
  title: 'Invoice Writer',
  about: 'Fill in a form and copy an invoice as Markdown. Your details are remembered here.',
  icon: 'file',
  tags: ['Money'],
  items: [
    {
      title: 'Write an Invoice',
      keywords: ['bill', 'freelance', 'client', 'markdown', 'template'],
      run({ store }) {
        const last = store.get('last') ?? {}
        const now = new Date()
        return {
          title: 'Invoice',
          button: 'Make Invoice',
          form: [
            { name: 'number', label: 'Invoice number', value: last.number ? next(last.number) : `${now.getFullYear()}-001` },
            { name: 'date', label: 'Date', type: 'date', value: new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) },
            { name: 'from', label: 'From', type: 'textarea', value: last.from, placeholder: 'Your name, address and tax number' },
            { name: 'to', label: 'To', type: 'textarea', placeholder: 'Name and address of the client' },
            {
              name: 'items',
              label: 'Items',
              type: 'textarea',
              placeholder: 'Logo design, 12, 85',
              help: 'One a line: name, quantity, price. Without a quantity it is 1.',
              check(text) {
                const bad = lines(text).find((l) => !LINE.test(l))
                return bad ? `“${bad}” has no price. Write it like Logo design, 12, 85` : ''
              },
            },
            { name: 'currency', label: 'Currency', value: last.currency, placeholder: 'EUR', optional: true },
            { name: 'tax', label: 'Tax (%)', type: 'number', value: last.tax, optional: true, check: (v = 0) => (v >= 0 && v <= 100 ? '' : 'Enter 0 to 100') },
            { name: 'note', label: 'Note', type: 'textarea', placeholder: 'Please pay within 30 days to …', value: last.note, optional: true },
          ],
          submit(values, ctx) {
            const { number, from, currency, tax, note } = values
            const detail = invoice(values)
            ctx.store.set('last', { number, from, currency, tax, note })
            return { title: `Invoice ${number}`, detail }
          },
        }
      },
    },
  ],
}

export const demo = 'invoice'
const filled = { from: 'Ada\nMain St 1', to: 'Client Ltd', items: 'Logo design, 12, 85\nHosting | yearly; 99.5', currency: 'EUR', tax: 19, note: 'Thank you' }
export const tests = [
  {
    item: 0,
    then: [
      { submit: filled, shows: ['# Invoice 2026-001', 'January 15, 2026', 'Ada  \nMain St 1', '| Logo design | 12 | 85.00 | 1,020.00 |', '| Hosting \\| yearly | 1 | 99.50 | 99.50 |', 'Subtotal: 1,119.50', 'Tax 19%: 212.71', '**Total: EUR 1,332.21**', 'Thank you'], stores: { last: { number: '2026-001', from: 'Ada\nMain St 1' } } },
      { enter: true, copies: /^# Invoice 2026-001\n/ },
    ],
  },
  { store: { last: { number: 'A-099', from: 'Ada' } }, item: 0, shows: ['A-100', 'Ada'] },
  { item: 0, then: { submit: { ...filled, tax: undefined, note: '', currency: '' }, shows: '**Total: 1,119.50**', hides: ['Subtotal', 'Tax'] } },
  { item: 0, then: { submit: { ...filled, items: 'Design, 1,200\nText, 2 x 1,000.50', tax: 0 }, shows: ['| Design | 1 | 1,200.00 | 1,200.00 |', '| Text | 2 | 1,000.50 | 2,001.00 |', 'Total: EUR 3,201.00'] } },
  { item: 0, then: { submit: { ...filled, items: 'Screws, 3, 0.335\nNut, 1.005', tax: 0 }, shows: ['| Screws | 3 | 0.335 | 1.01 |', '| 1.01 |', 'Total: EUR 2.02'] } },
  { item: 0, then: { submit: { ...filled, items: 'Text, 2, 1500', currency: 'JPY', tax: 10 }, shows: ['| 1,500 | 3,000 |', 'Total: JPY 3,300'] } },
  { item: 0, then: { submit: { ...filled, items: 'Text, 1.125', currency: 'KWD', tax: 0 }, shows: 'Total: KWD 1.125' } },
  { item: 0, then: { submit: { ...filled, items: 'Design, 12,85' }, shows: '“Design, 12,85” has no price' } },
  { item: 0, then: { submit: { ...filled, items: 'Logo design' }, shows: '“Logo design” has no price' } },
  {
    item: 0,
    then: [
      { submit: { from: 'Studio North\n12 Harbour Street, Bristol', to: 'Corner Bakery\n3 Market Square, Bath', items: 'Logo design, 12, 85\nMenu layout, 6, 85\nBusiness cards, 250, 0.40', currency: 'GBP', tax: 20, note: 'Please pay within 30 days.' } },
      { enter: true, copies: /\*\*Total: GBP 1,956.00\*\*/, preview: true },
    ],
  },
]
