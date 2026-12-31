const DAY = 864e5
const today = () => {
  const d = new Date()
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
}
const long = (t) => new Date(t).toLocaleDateString(undefined, { dateStyle: 'long', timeZone: 'UTC' })
/** A day of the month `months` later. Day 0 is the last one of the month before. */
const inMonth = (t, months, day) => Date.UTC(new Date(t).getUTCFullYear(), new Date(t).getUTCMonth() + months, day)

function row(title, due, note) {
  const days = Math.round((due - today()) / DAY)
  const left = days ? `${Math.abs(days)} day${days ** 2 > 1 ? 's' : ''} ${days > 0 ? 'left' : 'overdue'}` : 'due today'
  return {
    title,
    subtitle: [note, `${new Date(due).toLocaleDateString(undefined, { weekday: 'long', timeZone: 'UTC' })}, ${left}`].filter(Boolean).join(' · '),
    hint: long(due),
    icon: 'calendar',
    copy: long(due),
    actions: [{ title: 'Copy Payment Note', icon: 'text', run: () => ({ copy: `${title}: please pay by ${long(due)}.` }) }],
  }
}

const net = (from, n) => row(`Net ${n}`, from + n * DAY)
const rows = (from) => [
  ...[7, 14, 15, 30, 45, 60, 90].map((n) => net(from, n)),
  row('End of month (EOM)', inMonth(from, 1, 0)),
  row('End of next month', inMonth(from, 2, 0)),
  row('15 MFI', inMonth(from, 1, 15), 'The 15th of the month after the invoice'),
  row('2/10 net 30', from + 30 * DAY, `2% off if paid by ${long(from + 10 * DAY)}`),
]

export default {
  id: 'payment-terms',
  title: 'Payment Terms',
  about: 'Due dates for Net 30, end of month and other payment terms.',
  icon: 'calendar',
  tags: ['Money'],
  items: [
    {
      title: 'Invoice Due Dates',
      keywords: ['payment terms', 'net 30', 'net 60', 'eom', 'overdue', 'bill'],
      args: [{ name: 'date', placeholder: 'Invoice date (today)', type: 'date', optional: true }],
      run({ args }) {
        const from = args.date ? Date.parse(args.date) : today()
        return {
          title: `Invoice of ${long(from)}`,
          placeholder: 'A term, or a number of days',
          empty: 'No such term. Type a number of days, such as 21.',
          wait: 0,
          list(query) {
            const n = query.match(/^(?:net )?(\d{1,3})$/i)
            return n ? [net(from, +n[1])] : rows(from).filter((r) => r.title.toLowerCase().includes(query.trim().toLowerCase()))
          },
        }
      },
    },
  ],
  sources: [{ title: 'Due if invoiced today', match: /^net ?\d{1,3}$/i, top: true, search: (query) => [net(today(), +query.match(/\d+/)[0])] }],
}

export const demo = 'net 30'
export const tests = [
  { query: 'net 30', rows: 1, shows: ['February 14, 2026', 'Saturday, 30 days left'], then: { pick: 0, copies: 'February 14, 2026' } },
  { query: 'net income', rows: 0 },
  { item: 0, args: { date: '2025-12-31' }, rows: 11, shows: ['Invoice of December 31, 2025', 'January 7, 2026', '8 days overdue', 'January 14, 2026', '1 day overdue', 'due today', 'January 30, 2026', 'January 31, 2026', '2% off if paid by January 10, 2026'], then: [{ type: '21', rows: 1, first: 'Net 21', shows: 'January 21, 2026' }, { action: 'Note', copies: 'Net 21: please pay by January 21, 2026.' }] },
  { item: 0, args: { date: '2028-01-31' }, type: 'next month', shows: 'February 29, 2028' },
  { item: 0, type: 'whenever', rows: 0, shows: 'No such term' },
]
