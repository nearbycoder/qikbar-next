const DAY = 864e5
const show = (t, options) => new Date(t).toLocaleDateString(undefined, { ...options, timeZone: 'UTC' })

/** "march 2027", "2027-03" or nothing as the first day of that month. */
function parse(text) {
  const now = new Date()
  const t = text.trim().toLowerCase()
  const [, y, m] = t.match(/^(\d{4})-(\d\d?)$/) ?? []
  const [, name, year = y] = t.match(/^([a-z]{3,9})\.?(?: (\d{4}))?$/) ?? []
  const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2000, i)).toLocaleDateString('en', { month: 'long', timeZone: 'UTC' }).toLowerCase())
  const month = !t ? now.getMonth() : m ? m - 1 : months.findIndex((x) => name && x.startsWith(name))
  if (!(month >= 0 && month < 12)) throw new Error('Type a month such as march 2027 or 2027-03')
  return Date.UTC(year ?? now.getFullYear(), month)
}

/** `first` is the day a week starts with: 0 for Sunday, 1 for Monday. */
function view(month, first) {
  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const move = (n) => Date.UTC(new Date(month).getUTCFullYear(), new Date(month).getUTCMonth() + n)
  const start = month - ((new Date(month).getUTCDay() - first + 7) % 7) * DAY
  const week = (from) => Array.from({ length: 7 }, (_, i) => from + i * DAY)
  const line = (cells) => `| ${cells.join(' | ')} |`
  const lines = [line(week(start).map((t) => show(t, { weekday: 'short' }))), line(week(start).map(() => '--:'))]
  for (let t = start; t < move(1); t += 7 * DAY) lines.push(line(week(t).map((d) => (d < month || d >= move(1) ? ' ' : d === today ? `**${new Date(d).getUTCDate()}**` : new Date(d).getUTCDate()))))
  const title = show(month, { month: 'long', year: 'numeric' })
  const go = (name, n, icon) => ({ title: name, icon, run: (ctx) => (ctx.render(view(move(n), first)), false) })
  return { title, detail: `## ${title}\n\n${lines.join('\n')}`, actions: [go('Next Month', 1, 'arrow-right'), go('Month Before', -1, 'back')] }
}

export default {
  id: 'calendar-month',
  title: 'Month Calendar',
  about: 'Show the calendar of any month and copy it as a Markdown table.',
  icon: 'calendar',
  tags: ['Time'],
  prefs: [{ name: 'first', label: 'Weeks start on', type: 'select', value: '1', options: [{ title: 'Monday', value: '1' }, { title: 'Sunday', value: '0' }] }],
  items: [
    {
      title: 'Show Month Calendar',
      keywords: ['days', 'weekday', 'markdown', 'table'],
      args: [{ name: 'month', placeholder: 'march 2027 (this month)', optional: true }],
      run: ({ args, prefs }) => view(parse(args.month), +prefs.first),
    },
  ],
}

export const demo = 'month calendar'
export const tests = [
  { item: 0, shows: ['January 2026', '| Mon | Tue | Wed | Thu | Fri | Sat | Sun |', '|   |   |   | 1 | 2 | 3 | 4 |', '| 12 | 13 | 14 | **15** | 16 | 17 | 18 |', '| 26 | 27 | 28 | 29 | 30 | 31 |   |'], then: [{ action: 'Next', shows: ['February 2026', '|   |   |   |   |   |   | 1 |', '| 23 | 24 | 25 | 26 | 27 | 28 |   |'], hides: '**' }, { enter: true, copies: /^## February 2026\n\n\| Mon/ }] },
  { prefs: { first: '0' }, item: 0, args: { month: 'Feb 2015' }, shows: ['| Sun | Mon |', '| 1 | 2 | 3 | 4 | 5 | 6 | 7 |', '| 22 | 23 | 24 | 25 | 26 | 27 | 28 |'] },
  { item: 0, args: { month: '2027-12' }, shows: 'December 2027', then: { action: 'Before', shows: 'November 2027' } },
  { item: 0, args: { month: 'smarch' }, fails: 'such as march 2027' },
  { item: 0, args: { month: '2027-13' }, fails: 'such as march 2027' },
]
