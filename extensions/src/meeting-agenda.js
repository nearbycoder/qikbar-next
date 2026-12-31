/** "9:30" or "2 pm" in minutes after midnight. */
function minutes(text) {
  const [, h, m = 0, half] = text.trim().match(/^(\d\d?)(?:[:.](\d\d))?\s*([ap])?m?$/i) ?? []
  const hour = half ? (h % 12) + (/p/i.test(half) ? 12 : 0) : +h
  return hour < 24 && m < 60 ? hour * 60 + +m : NaN
}

const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean)
const local = (date, options) => date.toLocaleString(undefined, options)

function agenda({ title, date, start, people, topics }) {
  const [y, m, d] = date.split('-')
  let at = minutes(start)
  const time = () => local(new Date(y, m - 1, d, 0, at), { timeStyle: 'short' })
  const from = time()
  const rows = lines(topics).map((line) => {
    const [, name, length] = line.match(/^(.+?)[\s:,-]+(\d{1,3})(?: *min)?$/i) ?? [, line, 10]
    const row = `| ${time()} | ${name.replace(/\|/g, '\\|')} | ${+length} min |`
    at += +length
    return row
  })
  return [
    `# ${title}\n`,
    `**When:** ${local(new Date(y, m - 1, d), { dateStyle: 'full' })}, ${from} to ${time()}  `,
    ...(people ? [`**Who:** ${people}  `] : []),
    '\n## Agenda\n\n| Time | Topic | Length |\n|---|---|--:|',
    ...rows,
    '\n## Notes\n\n## Decisions\n\n## Next steps\n\n- [ ] Who, what, by when',
  ].join('\n')
}

export default {
  id: 'meeting-agenda',
  title: 'Meeting Agenda',
  about: 'Turn a list of topics into a timed agenda with room for notes, as Markdown.',
  icon: 'users',
  tags: ['Productivity'],
  items: [
    {
      title: 'Meeting Agenda',
      keywords: ['minutes', 'notes', 'template', 'schedule', 'markdown'],
      run: () => ({
        title: 'Meeting Agenda',
        button: 'Make Agenda',
        form: [
          { name: 'title', label: 'Meeting', placeholder: 'Weekly review' },
          { name: 'date', label: 'Date', type: 'date' },
          { name: 'start', label: 'Start', value: '10:00', check: (v) => (isNaN(minutes(v)) ? 'Enter a time such as 14:30 or 2:30 pm' : '') },
          { name: 'topics', label: 'Topics', type: 'textarea', placeholder: 'Numbers 5\nHiring 20', help: 'One per line, with its minutes at the end. Without them it gets 10.', check: (v) => (lines(v)[0] ? '' : 'Write at least one topic') },
          { name: 'people', label: 'People', placeholder: 'Ann, Ben', optional: true },
        ],
        submit: agenda,
      }),
    },
  ],
}

export const demo = 'meeting agenda'
export const tests = [
  {
    item: 0,
    then: [
      {
        submit: { title: 'Review', date: '2026-02-03', start: '9:45 am', topics: 'Numbers 5\nHiring: 20 min\n\nOpen | questions', people: 'Ann, Ben' },
        shows: ['**When:** Tuesday, February 3, 2026, 9:45 AM to 10:20 AM', '**Who:** Ann, Ben', '| 9:45 AM | Numbers | 5 min |', '| 9:50 AM | Hiring | 20 min |', '| 10:10 AM | Open \\| questions | 10 min |'],
      },
      { enter: true, copies: /^# Review\n\n\*\*When/ },
    ],
  },
  { item: 0, then: { submit: { title: 'Late', date: '2026-02-03', start: '23:50', topics: 'Wrap up 20' }, shows: '11:50 PM to 12:10 AM' } },
  { item: 0, then: { submit: { title: 'x', date: '2026-02-03', start: 'ten', topics: ' ' }, shows: ['Enter a time such as 14:30', 'at least one topic'] } },
  {
    item: 0,
    submit: { title: 'Weekly planning', date: '2026-01-19', start: '10:00', topics: 'Last week in numbers 10\nNew website 20\nHiring 15\nOpen questions', people: 'Design, Sales, Support' },
    then: { enter: true, preview: true, copies: /\| 10:10 AM \| New website \| 20 min \|/ },
  },
]
