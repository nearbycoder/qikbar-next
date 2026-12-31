/** A property with typed text. A line may hold 75 bytes; the rest goes on lines that start with a space. */
const text = (name, value) => {
  if (!value) return []
  const line = `${name}:${value.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')}`
  return line.length > 25 ? line.replace(/[ -~]{74}(?=.)|.{18}(?=.)/gu, '$&\r\n ') : line
}
const stamp = (d) => d.toISOString().replace(/[-:]|\.\d+/g, '')

/** "9:30", "2pm" or "14" in minutes after midnight. */
function minutes(text) {
  const [, h, m = 0, half] = text.trim().match(/^(\d\d?)(?:[:.](\d\d))?\s*([ap])?\.?(?:m\.?)?$/i) ?? []
  const hour = half ? (h > 12 || h < 1 ? NaN : (h % 12) + (/p/i.test(half) ? 12 : 0)) : +h
  return hour < 24 && m < 60 ? hour * 60 + +m : NaN
}

/** "45", "1h 30m" or "3 days" in minutes. */
const span = (text) =>
  /^(\d+(\.\d+)?\s*([mhd][a-z]*\s*|$))+$/i.test(text.trim()) ? [...text.matchAll(/([\d.]+)\s*(.)?/g)].reduce((sum, [, n, unit = 'm']) => sum + n * { m: 1, h: 60, d: 1440 }[unit.toLowerCase()], 0) : NaN

function calendar({ title, date, time, length, place, notes, alarm }) {
  const [y, m, d] = date.split('-').map(Number)
  const day = (n) => new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10).replace(/-/g, '')
  const at = minutes(time)
  const start = new Date(y, m - 1, d, 0, at)
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Qikbar//Calendar Event//EN', 'BEGIN:VEVENT',
    // Not crypto.randomUUID, which pages without https lack.
    `UID:${Date.now()}-${Math.random()}@qikbar`,
    `DTSTAMP:${stamp(new Date())}`,
    ...(time
      ? [`DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(+start + span(length || '60') * 60000))}`]
      // The end of an all-day event is the day after.
      : [`DTSTART;VALUE=DATE:${day(0)}`, `DTEND;VALUE=DATE:${day(Math.ceil(span(length || '1d') / 1440))}`]),
    text('SUMMARY', title),
    text('LOCATION', place),
    text('DESCRIPTION', notes),
    ...(alarm == null ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', text('DESCRIPTION', title), `TRIGGER:-PT${alarm}M`, 'END:VALARM']),
    'END:VEVENT', 'END:VCALENDAR', '',
  ].flat().join('\r\n')
}

export default {
  id: 'ics-event',
  title: 'Calendar Event File',
  about: 'Make an .ics file that adds an event to any calendar app.',
  icon: 'calendar',
  tags: ['Time'],
  items: [
    {
      title: 'Create Calendar Event',
      keywords: ['ics', 'ical', 'invite', 'appointment', 'meeting', 'outlook', 'google calendar'],
      run: ({ selection }) => ({
        title: 'New Event',
        button: 'Download .ics File',
        form: [
          { name: 'title', label: 'Title', value: selection.slice(0, 200) },
          { name: 'date', label: 'Date', type: 'date' },
          { name: 'time', label: 'Start', placeholder: '14:30 or 2:30 pm', help: 'Your time zone. Leave empty for a whole day.', optional: true, check: (v) => (v && isNaN(minutes(v)) ? 'Enter a time such as 14:30 or 2:30 pm' : '') },
          { name: 'length', label: 'Length', placeholder: '45, 1h 30m or 3 days', help: 'One hour or one day when empty.', optional: true, check: (v) => (!v || span(v) > 0 ? '' : 'Enter minutes, or a length such as 1h 30m or 3 days') },
          { name: 'place', label: 'Place or link', optional: true },
          { name: 'notes', label: 'Notes', type: 'textarea', optional: true },
          { name: 'alarm', label: 'Remind me, minutes before', type: 'number', optional: true, check: (v) => (v == null || (v >= 0 && v % 1 === 0) ? '' : 'Enter whole minutes') },
        ],
        submit(values) {
          const url = URL.createObjectURL(new Blob([calendar(values)], { type: 'text/calendar' }))
          Object.assign(document.createElement('a'), { href: url, download: (values.title.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 60) || 'event') + '.ics' }).click()
          setTimeout(() => URL.revokeObjectURL(url), 1000)
          return { toast: 'Event file downloaded. Open it to add the event.' }
        },
      }),
    },
  ],
}

export const demo = 'create calendar event'
export const tests = [
  { item: 0, then: { submit: { title: 'Team lunch', date: '2026-01-22', time: '12:30 pm', length: '1h 30m', place: 'Blue Door Café' }, downloads: { name: 'Team lunch.ics', text: /DTSTART:20260122T123000Z/ }, preview: true } },
  {
    tz: 'America/New_York',
    item: 0,
    then: {
      submit: { title: 'Lunch, with Zoë; again', date: '2026-07-01', time: '12:30 pm', length: '1h 30m', place: 'Café', notes: 'Bring\nthe book', alarm: 15 },
      downloads: {
        name: 'Lunch with Zoë again.ics',
        text: (t) => /^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n[^]*DTSTAMP:20260115T120000Z\r\nDTSTART:20260701T163000Z\r\nDTEND:20260701T180000Z\r\nSUMMARY:Lunch\\, with Zoë\\; again\r\nLOCATION:Café\r\nDESCRIPTION:Bring\\nthe book\r\nBEGIN:VALARM[^]*TRIGGER:-PT15M\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n$/.test(t.replace(/\r\n /g, '')),
      },
      shows: 'downloaded',
    },
  },
  { item: 0, then: { submit: { title: 'Trip', date: '2026-12-30', length: '3 days' }, downloads: { name: 'Trip.ics', text: /DTSTART;VALUE=DATE:20261230\r\nDTEND;VALUE=DATE:20270102\r\nSUMMARY:Trip\r\nEND:VEVENT/ } } },
  { item: 0, then: { submit: { title: 'é'.repeat(80), date: '2026-03-01', time: '9' }, downloads: { text: (t) => t.includes('DTSTART:20260301T090000Z\r\nDTEND:20260301T100000Z') && t.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75) && t.replace(/\r\n /g, '').includes('SUMMARY:' + 'é'.repeat(80)) } } },
  { item: 0, then: { submit: { title: '🎂', date: '2026-03-01' }, downloads: { name: 'event.ics', text: /SUMMARY:🎂\r/ } } },
  { selection: 'Dentist', item: 0, shows: 'Dentist', then: { submit: { date: '2026-03-01', time: 'noonish' }, shows: 'Enter a time such as 14:30' } },
  { item: 0, then: { submit: { title: 'x', date: '2026-03-01', length: 'long' }, shows: 'Enter minutes, or a length' } },
]
