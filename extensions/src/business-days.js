const DAY = 864e5
const QUERY = /^(\d{1,4}) (?:business|working|work) days?(?: (?:from|after) (?:today|now)| (ago|before today))?$/i
/** Days off in each kind of week; 0 is Sunday. */
const OFF = { 'Saturday and Sunday': [6, 0], 'Friday and Saturday': [5, 6], 'Sunday only': [0] }
const today = () => {
  const d = new Date()
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
}
const long = (t) => new Date(t).toLocaleDateString(undefined, { dateStyle: 'full', timeZone: 'UTC' })
const works = (t, { off }) => !OFF[off].includes(new Date(t).getUTCDay())
const count = (n) => `${n} business day${n === 1 ? '' : 's'}`
const NOTE = 'Public holidays are not taken out'

/** The date `n` business days later, or earlier. The first day does not count. */
function add(from, n, prefs) {
  let t = from
  for (let left = Math.abs(n); left; ) if (works((t += Math.sign(n) * DAY), prefs)) left--
  const title = long(t)
  return [{ title, subtitle: NOTE, hint: `${count(Math.abs(n))} ${n < 0 ? 'before' : 'after'} ${new Date(from).toLocaleDateString(undefined, { timeZone: 'UTC' })}`, icon: 'calendar', copy: title }]
}

export default {
  id: 'business-days',
  title: 'Business Days',
  about: 'Count business days between two dates, or add them to a date.',
  icon: 'briefcase',
  tags: ['Time'],
  prefs: [{ name: 'off', label: 'Weekend', type: 'select', value: 'Saturday and Sunday', options: Object.keys(OFF) }],
  items: [
    {
      title: 'Count Business Days',
      keywords: ['working days', 'workdays', 'weekdays', 'between'],
      args: [
        { name: 'from', placeholder: 'From', type: 'date' },
        { name: 'to', placeholder: 'To (today)', type: 'date', optional: true },
      ],
      run({ args, prefs }) {
        const [from, to] = [Date.parse(args.from), args.to ? Date.parse(args.to) : today()].sort((a, b) => a - b)
        const days = (to - from) / DAY + 1
        if (days > 1e5) throw new Error('Choose dates less than 270 years apart')
        let n = 0
        for (let t = from; t <= to; t += DAY) n += works(t, prefs)
        const row = (title, subtitle) => ({ title, subtitle, icon: 'briefcase', copy: String(parseInt(title)) })
        return { title: 'Business Days', list: [row(count(n), `Both dates included. ${NOTE}.`), row(`${days - n} days off`, `Of ${days} days in all`)] }
      },
    },
    {
      title: 'Add Business Days',
      keywords: ['working days', 'workdays', 'deadline', 'delivery', 'from today'],
      args: [
        { name: 'days', placeholder: 'Business days, such as 10', type: 'number' },
        { name: 'from', placeholder: 'From (today)', type: 'date', optional: true },
      ],
      run({ args, prefs }) {
        const n = +args.days
        if (!(n % 1 === 0 && Math.abs(n) <= 10000)) throw new Error('Enter a whole number up to 10000, or a negative one to go back')
        return { title: 'Business Days', list: add(args.from ? Date.parse(args.from) : today(), n, prefs) }
      },
    },
  ],
  sources: [
    {
      title: 'Business days',
      match: QUERY,
      top: true,
      search(query, { prefs }) {
        const [, n, back] = query.match(QUERY)
        return add(today(), back ? -n : +n, prefs)
      },
    },
  ],
}

export const demo = '10 business days from today'
export const tests = [
  { query: '10 business days from today', rows: 1, first: 'Thursday, January 29, 2026', shows: '10 business days after 1/15/2026', then: { pick: 0, copies: 'Thursday, January 29, 2026' } },
  { query: '4 working days ago', first: 'Friday, January 9, 2026' },
  { query: '10 business plans', rows: 0 },
  { item: 'Count', args: { from: '2026-01-31', to: '2026-01-01' }, first: '22 business days', shows: '9 days off', then: { pick: 0, copies: '22' } },
  { prefs: { off: 'Friday and Saturday' }, item: 'Count', args: { from: '2026-01-15' }, first: '1 business day' },
  { prefs: { off: 'Friday and Saturday' }, item: 'Add', args: { days: 1 }, first: 'Sunday, January 18, 2026' },
  { item: 'Add', args: { days: -1, from: '2026-01-05' }, first: 'Friday, January 2, 2026' },
  { item: 'Add', args: { days: 1.5 }, fails: 'a whole number' },
]
