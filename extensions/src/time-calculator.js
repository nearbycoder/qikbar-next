const TIME = '(?:\\d{1,4}:[0-5]\\d(?::[0-5]\\d)?(?: ?[ap]m\\b)?|\\d{1,2} ?[ap]m\\b)'
const TERM = `(?:${TIME}|\\d{1,4}(?:\\.\\d+)? ?(?:h|m|min)\\b)`
const two = (n) => String(n).padStart(2, '0')

/** Seconds of "1:45", "5:30 pm", "9am", "2h" or "45 min". */
function seconds(text) {
  const [, h, m, s = 0, half] = text.replace(/^(\d+)(?= ?[ap])/, '$1:00').match(/^(\d+):(\d\d)(?::(\d\d))? ?(am|pm)?$/) ?? []
  if (!h) return parseFloat(text) * (text.includes('h') ? 3600 : 60)
  return (half ? (h % 12) + (half === 'pm') * 12 : +h) * 3600 + m * 60 + +s
}

function rows(query) {
  // Between two clock times a dash means “to”: 9am - 5pm.
  const text = query.trim().toLowerCase().replace(/([ap]m ?)[-−](?= ?[\d:]+ ?[ap]m)/, '$1–')
  if (!new RegExp(`^[-+−]? ?${TERM}(?:(?: ?(?:[-+−–]|to|until) ?|[\\s,]+)${TERM})*$`).test(text)) return []
  let total = 0
  // What came before the current part of a list, as in 9:00 to 12:00, 13:00 to 17:00.
  let before = 0
  let span
  let ranges = 0
  for (const [, sign = '', term] of text.matchAll(new RegExp(`([-+−–]|to|until)? ?(${TERM})`, 'g'))) {
    const s = seconds(term)
    if (!sign || (sign === '+' && span)) {
      before += total
      total = s
      span = false
    } else if (/[tu–]/.test(sign)) {
      // From one time to another, perhaps past midnight.
      total = s - total + (s < total ? 86400 : 0)
      span = true
      ranges++
    } else total += /[-−]/.test(sign) ? -s : s
  }
  total = Math.round(before + total)
  const n = Math.abs(total)
  const long = n % 60 ? `:${two(n % 60)}` : ''
  const plain = `${Math.floor(n / 3600)}:${two(Math.floor(n / 60) % 60)}${long}`
  const title = (total < 0 ? '-' : '') + plain
  const number = (x) => (total / x).toLocaleString(undefined, { maximumFractionDigits: 2 })
  const row = (hint, title, subtitle) => ({ id: hint, title, hint, subtitle, icon: 'clock', copy: title })
  const days = Math.floor(total / 86400)
  return [
    row('Hours and minutes', title),
    row('Decimal hours', number(3600)),
    row('Minutes', number(60)),
    // 9:00-17:30 is less than nothing as a sum, but may be meant as a range.
    ...(total < 0 && /^[\d:]+ ?[-−] ?[\d:]+$/.test(text) ? [row('From the first to the second', plain)] : []),
    ...(ranges ? [] : [row('As a time of day', new Date(total * 1000).toLocaleTimeString(undefined, { timeZone: 'UTC', timeStyle: long ? 'medium' : 'short' }), days ? `${Math.abs(days)} day${days ** 2 > 1 ? 's' : ''} ${days > 0 ? 'later' : 'earlier'}` : undefined)]),
  ]
}

export default {
  id: 'time-calculator',
  title: 'Time Calculator',
  about: 'Add and subtract times, or get the hours between two: 9:00 to 17:30 - 0:30.',
  icon: 'calculator',
  tags: ['Time'],
  items: [
    {
      title: 'Calculate With Times',
      keywords: ['add hours', 'timesheet', 'hh:mm', 'worked', 'sum', 'between'],
      run: () => ({
        title: 'Time Calculator',
        placeholder: '9:00 to 17:30 - 0:30',
        empty: 'Type times such as 9:30 + 1:45, 9:00 to 17:30 - 45m, or a list to add up',
        wait: 0,
        list: rows,
      }),
    },
  ],
  sources: [{ title: 'Time', match: new RegExp(`^${TIME}(?: ?(?:[-+−–]|to|until) ?${TERM})+$`, 'i'), top: true, search: rows }],
}

export const demo = '9:00 to 17:30 - 0:30'
export const tests = [
  { query: '9:00 to 17:30 - 0:30', rows: 3, first: '8:00', shows: ['480'], then: { pick: 0, copies: '8:00' } },
  { query: '9:30 + 1:45', rows: 4, first: '11:15', shows: ['11.25', '675', '11:15 AM'] },
  { query: '10:00 pm to 6:15 am', first: '8:15', shows: '8.25' },
  { query: '9am to 5pm', first: '8:00' },
  { query: '9:30 am - 12 pm - 0:15', first: '2:15' },
  { query: '9:00-17:30', first: '-8:30', rows: 5, shows: 'From the first to the second' },
  { item: 0, type: '9:00 to 12:00, 13:00 to 17:30', first: '7:30' },
  { item: 0, type: '8:30 am to 12:15 pm + 1 pm to 5 pm - 0:15', first: '7:30' },
  { query: '9:00 until 10:30', first: '1:30' },
  { query: '23:30 + 45 min', first: '24:15', shows: ['12:15 AM', '1 day later'] },
  { query: '1:00 - 2:30', first: '-1:30', shows: ['-1.5', '10:30 PM', '1 day earlier'] },
  { query: '0:59:30 + 0:00:45', first: '1:00:15' },
  { query: '9:30', rows: 0 },
  { query: '3:2 + 1', rows: 0 },
  { item: 0, rows: 0, shows: 'a list to add up', then: [{ type: '1:20 0:45, 2:10', first: '4:15' }, { type: '1:75', rows: 0 }] },
]
