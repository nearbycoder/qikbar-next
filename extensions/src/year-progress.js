/** Start and end of the year, quarter, month, week or day that `d` is in, in local time. */
function periods(d, first) {
  const [y, m, day] = [d.getFullYear(), d.getMonth(), d.getDate()]
  const q = m - (m % 3)
  const week = day - ((d.getDay() - first + 7) % 7)
  return {
    [y]: [new Date(y, 0), new Date(y + 1, 0)],
    [`Quarter ${q / 3 + 1}`]: [new Date(y, q), new Date(y, q + 3)],
    [d.toLocaleDateString(undefined, { month: 'long' })]: [new Date(y, m), new Date(y, m + 1)],
    'This week': [new Date(y, m, week), new Date(y, m, week + 7)],
    Today: [new Date(y, m, day), new Date(y, m, day + 1)],
  }
}

export default {
  id: 'year-progress',
  title: 'Year Progress',
  about: 'How much of the year, quarter, month, week and day is over, as bars.',
  icon: 'chart',
  tags: ['Time'],
  prefs: [{ name: 'first', label: 'Weeks start on', type: 'select', value: '1', options: [{ title: 'Monday', value: '1' }, { title: 'Sunday', value: '0' }] }],
  items: [
    {
      title: 'Year Progress',
      keywords: ['percent', 'days left', 'quarter', 'month', 'week', 'remaining'],
      run({ prefs }) {
        const now = new Date()
        return {
          title: 'Year Progress',
          list: Object.entries(periods(now, prefs.first)).map(([name, [from, to]]) => {
            const part = (now - from) / (to - from)
            const bar = '█'.repeat(Math.floor(part * 20)).padEnd(20, '░')
            const percent = `${Math.floor(part * 100)}%`
            // Rounded, because a change of the clocks makes a day longer or shorter.
            const days = Math.round((to - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5) - 1
            return {
              title: `${bar} ${percent}`,
              id: name,
              subtitle: name,
              hint: name === 'Today' ? `${Math.floor((to - now) / 36e5)} h left` : days ? `${days} day${days > 1 ? 's' : ''} left` : 'Last day',
              icon: 'calendar',
              copy: `${bar} ${percent} of ${name}`,
            }
          }),
        }
      },
    },
  ],
}

export const demo = 'year progress'
export const tests = [
  { item: 0, rows: 5, first: '░░░░░░░░░░░░░░░░░░░░ 3%', shows: ['350 days left', 'Quarter 1', '75 days left', 'January', '46%', '16 days left', '50%', '3 days left', '12 h left'], then: { pick: 3, copies: /50% of This week$/ } },
  { now: '2026-12-31T23:00:00Z', item: 0, first: '███████████████████░ 99%', shows: ['Last day', 'Quarter 4', '1 h left'] },
  { prefs: { first: '0' }, now: '2026-01-18T12:00:00Z', item: 0, shows: '6 days left' },
  { now: '2026-09-10T15:00:00Z', item: 0, then: { pick: 0, copies: '█████████████░░░░░░░ 69% of 2026', preview: true } },
]
