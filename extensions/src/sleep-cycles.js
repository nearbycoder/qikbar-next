const clock = (minutes) => new Date((((minutes % 1440) + 1440) % 1440) * 6e4).toLocaleTimeString(undefined, { timeZone: 'UTC', timeStyle: 'short' })

/** Minutes after midnight in `7`, `7:30`, `11pm` or `23.15`. */
function read(text) {
  const [, hour, minute = 0, half] = text.trim().match(/^(\d\d?)(?:[:.](\d\d))?\s*([ap])?m?$/i) ?? []
  if (!hour || hour > (half ? 12 : 23) || minute > 59) return
  return (half ? (hour % 12) + (half.toLowerCase() === 'p' ? 12 : 0) : +hour) * 60 + +minute
}

/** A cycle takes about 90 minutes, and falling asleep about 15. */
const rows = (from, sign, section) =>
  [6, 5, 4].map((n) => {
    const title = clock(from + sign * (15 + n * 90))
    return { id: section + n, title, subtitle: `${n} cycles, ${n * 1.5} hours of sleep${n > 4 ? '' : '. Less than adults need'}`, section, icon: 'moon', copy: title }
  })

export default {
  id: 'sleep-cycles',
  title: 'Sleep Cycles',
  about: 'When to go to bed or wake up, in sleep cycles of roughly 90 minutes.',
  icon: 'moon',
  tags: ['Health'],
  items: [
    {
      title: 'Sleep Cycle Calculator',
      keywords: ['bedtime', 'wake up', 'alarm', 'rest', 'when to sleep', 'nap', 'rem'],
      run: () => ({
        title: 'Sleep Cycle Calculator',
        placeholder: 'A time, such as 7:00 or 11 pm',
        empty: 'Type a time, such as 7:00 or 11 pm',
        wait: 0,
        list(query) {
          const now = new Date()
          if (!query.trim()) return rows(now.getHours() * 60 + now.getMinutes(), 1, 'In bed now: set the alarm for')
          const t = read(query)
          return t == null ? [] : [...rows(t, -1, `To wake up at ${clock(t)}, be in bed at`), ...rows(t, 1, `In bed at ${clock(t)}: set the alarm for`)]
        },
      }),
    },
  ],
  sources: [
    {
      title: 'Sleep Cycles',
      match: /^wake( me)?( up)?( at)? \d\d?([:.]\d\d)? ?([ap]m)?$/i,
      top: true,
      search(query) {
        const t = read(query.replace(/^\D+/, ''))
        return t == null ? [] : rows(t, -1, 'Be in bed at')
      },
    },
  ],
}

export const demo = 'wake up at 7:00'
export const tests = [
  { query: 'wake up at 7:00', rows: 3, first: '9:45 PM', shows: ['11:15 PM', '12:45 AM', '6 cycles, 9 hours', '7.5 hours', 'Less than adults need'], then: { pick: 1, copies: '11:15 PM' } },
  { item: 0, rows: 3, first: '9:15 PM', shows: ['In bed now', '7:45 PM', '6:15 PM'] },
  { item: 0, type: '11 pm', rows: 6, shows: ['To wake up at 11:00 PM', '1:45 PM', 'In bed at 11:00 PM', '8:15 AM', '6:45 AM'] },
  { item: 0, type: '25:00', rows: 0, shows: 'Type a time' },
  { item: 0, type: '12am', shows: 'wake up at 12:00 AM' },
  { query: 'wake up at 13pm', rows: 0 },
  { query: 'wake up call', rows: 0 },
]
