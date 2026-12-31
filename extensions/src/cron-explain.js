const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SHORT = { yearly: '0 0 1 1 *', annually: '0 0 1 1 *', monthly: '0 0 1 * *', weekly: '0 0 * * 0', daily: '0 0 * * *', midnight: '0 0 * * *', hourly: '0 * * * *' }
const FIELDS = [['minute', 0, 59], ['hour', 0, 23], ['day', 1, 31], ['month', 1, 12, MONTHS], ['weekday', 0, 7, DAYS]]

function field(text, [name, min, max, names]) {
  const number = (t) => {
    const at = names?.findIndex((n) => n.slice(0, 3).toLowerCase() === t.toLowerCase()) ?? -1
    const n = at < 0 ? Number(t) : at + min
    if (!/^(\d+|[a-z]{3})$/i.test(t) || !(n >= min && n <= max)) throw new Error(`“${text}” is not a ${name}: use ${min} to ${max}`)
    return n
  }
  const on = new Set()
  for (const part of text.split(',')) {
    const [range, step = '1', more] = part.split('/')
    const open = part.includes('/') && !range.includes('-')
    const [a, b = a] = range === '*' ? [`${min}`, `${max}`] : range.split('-')
    const from = number(a)
    // "5/15" means from 5 to the end.
    const to = open ? max : number(b)
    if (more || !/^0*[1-9]\d*$/.test(step) || from > to) throw new Error(`“${part}” is not a ${name} range`)
    for (let n = from; n <= to; n += Number(step)) on.add(name === 'weekday' ? n % 7 : n)
  }
  return [...on].sort((x, y) => x - y)
}

const list = (all) => new Intl.ListFormat('en').format(all)
const pad = (n) => `${n}`.padStart(2, '0')

function words(texts, [minutes, hours, days, months, weekdays]) {
  // "*/45" is not every 45 minutes: it starts again at each full hour.
  const every = (text, unit, size) => (text === '*' || text === '*/1' ? `every ${unit}` : /^\*\/\d+$/.test(text) && size % text.slice(2) === 0 ? `every ${text.slice(2)} ${unit}s` : '')
  const [m, h, d, mo, w] = texts
  let when
  if (minutes.length * hours.length <= 4) when = `at ${list(hours.flatMap((x) => minutes.map((y) => `${pad(x)}:${pad(y)}`)))}`
  else {
    const often = every(m, 'minute', 60)
    const minute = often || `at minute ${list(minutes.map(String))}`
    const span = hours.at(-1) - hours[0] === hours.length - 1
    when = minute + (h === '*' ? (often ? '' : ' of every hour') : !often && every(h, 'hour', 24) ? `, ${every(h, 'hour', 24)}` : span ? `, from ${pad(hours[0])}:00 to ${pad(hours.at(-1))}:59` : `, in the hours ${list(hours.map(String))}`)
  }
  const dates = d[0] === '*' ? (d.slice(2) > 1 ? `every ${d.slice(2)} days from day 1 of the month` : '') : `on day ${list(days.map(String))} of the month`
  const week = w[0] === '*' && weekdays.length > 6 ? '' : `${weekdays}` === '1,2,3,4,5' ? 'on weekdays' : `on ${list(weekdays.map((x) => DAYS[x]))}`
  // Cron runs when either of the two fits, unless one starts with a star.
  const both = [dates, week].filter(Boolean).join(d[0] === '*' || w[0] === '*' ? ', only ' : ' or ')
  const text = [when, both, mo !== '*' && `in ${list(months.map((x) => MONTHS[x - 1]))}`].filter(Boolean).join(', ')
  return text[0].toUpperCase() + text.slice(1)
}

function next(texts, [minutes, hours, days, months, weekdays], count) {
  const out = []
  const either = texts[2][0] !== '*' && texts[4][0] !== '*'
  const now = new Date()
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  // February 29 can be 8 years away.
  for (let i = 0; i < 2930 && out.length < count; i++, day.setDate(day.getDate() + 1)) {
    const [a, b] = [days.includes(day.getDate()), weekdays.includes(day.getDay())]
    if (!months.includes(day.getMonth() + 1) || !(either ? a || b : a && b)) continue
    for (const h of hours)
      for (const m of minutes) {
        const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m)
        if (at > now && at.getHours() === h && out.length < count) out.push(at)
      }
  }
  return out
}

function explain(query) {
  const text = query.trim().toLowerCase()
  const texts = (text[0] === '@' ? (SHORT[text.slice(1)] ?? '') : text).split(/\s+/)
  if (texts.length !== 5) throw new Error('Type five parts: minute, hour, day, month and weekday, such as 0 9 * * 1-5')
  const fields = texts.map((t, i) => field(t, FIELDS[i]))
  const title = words(texts, fields)
  const runs = next(texts, fields, 5)
  return [
    { id: 'words', title, icon: 'clock', copy: title },
    ...runs.map((d, i) => ({ id: `${i}`, title: d.toLocaleString(undefined, { weekday: 'short', dateStyle: undefined, year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }), hint: i ? '' : 'next, if the server uses your time zone', icon: 'calendar', copy: d.toISOString() })),
    ...(runs[0] ? [] : [{ id: 'never', title: 'This date never comes', icon: 'alert', copy: title }]),
  ]
}

export default {
  id: 'cron-explain',
  title: 'Cron Explainer',
  about: 'Read a cron schedule in plain words and see when it runs next.',
  icon: 'clock',
  tags: ['Developer'],
  items: [
    {
      title: 'Explain Cron Schedule',
      keywords: ['crontab', 'job', 'expression', 'next run', 'timer'],
      run: () => ({ title: 'Cron', placeholder: '*/15 9-17 * * 1-5', empty: 'Type minute, hour, day, month and weekday, such as 0 9 * * 1-5', wait: 0, list: (query) => (query.trim() ? explain(query) : []) }),
    },
  ],
  sources: [
    // Not for sums such as 2 * 3 * 4.
    { title: 'Cron', match: /^(?!\d+ [*/-] \d+ [*/-] \d+$)(?=.*\*)([\d*,/-]+ ){3}[\da-z*,/-]+ [\da-z*,/-]+$|^@(yearly|annually|monthly|weekly|daily|midnight|hourly)$/i, search: (query) => explain(query).slice(0, 3) },
  ],
}

export const demo = '*/15 9-17 * * 1-5'
const says = (type, first, ...shows) => ({ item: 0, type, first, shows })
// The clock of the tests stands at Thursday, 15 January 2026, 12:00.
export const tests = [
  { item: 0, rows: 0, shows: 'Type minute' },
  { query: demo, rows: 3, first: 'Every 15 minutes, from 09:00 to 17:59, on weekdays', shows: 'Thu, Jan 15, 2026, 12:15 PM' },
  says('0 9 * * 1', 'At 09:00, on Monday', 'Mon, Jan 19, 2026, 09:00 AM', 'Mon, Feb 16, 2026'),
  says('30 6,18 1 jan-mar *', 'At 06:30 and 18:30, on day 1 of the month, in January, February, and March', 'Sun, Feb 1, 2026, 06:30 AM'),
  says('0 0 13 * fri', 'At 00:00, on day 13 of the month or on Friday', 'Fri, Jan 16, 2026', 'Fri, Feb 13, 2026'),
  says('0 0 29 2 *', 'At 00:00, on day 29 of the month, in February', 'Tue, Feb 29, 2028'),
  says('5 * * * *', 'At minute 5 of every hour', 'Thu, Jan 15, 2026, 12:05 PM', '01:05 PM'),
  says('* * * * *', 'Every minute', '12:01 PM'),
  says('0 0 * * 7', 'At 00:00, on Sunday'),
  says('0 0 31 2 *', 'At 00:00, on day 31 of the month, in February', 'This date never comes'),
  { query: '@daily', first: 'At 00:00' },
  says('*/45 * * * *', 'At minute 0 and 45 of every hour'),
  says('0 */6 * * *', 'At 00:00, 06:00, 12:00, and 18:00'),
  says('* */8 * * *', 'Every minute, in the hours 0, 8, and 16'),
  says('*/10 9 * * *', 'Every 10 minutes, from 09:00 to 09:59'),
  says('0 0 */2 * *', 'At 00:00, every 2 days from day 1 of the month'),
  { item: 0, type: '*/1.5 * * * *', fails: 'is not a minute range' },
  { item: 0, type: '60 * * * *', fails: '“60” is not a minute: use 0 to 59' },
  { item: 0, type: '* * *', fails: 'Type five parts' },
  { query: '2 * 3 * 4', rows: 0 },
  { query: '10 - 3 - 2', rows: 0 },
]
