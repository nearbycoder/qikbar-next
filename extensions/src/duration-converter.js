const SECONDS = { w: 604800, d: 86400, h: 3600, m: 60, s: 1 }
const UNIT = '(?:w(?:eeks?)?|d(?:ays?)?|h(?:(?:ou)?rs?)?|m(?:in(?:ute)?s?)?|s(?:ec(?:ond)?s?)?)'
const PARTS = `(?:\\d+(?:\\.\\d+)? ?${UNIT}[ ,]*)`
const ISO = 'p(?=\\d|t\\d)(?:\\d+w)?(?:\\d+d)?(?:t(?:\\d+h)?(?:\\d+m)?(?:\\d+(?:\\.\\d+)?s)?)?'
const two = (n) => String(n).padStart(2, '0')

/** Seconds in "1h 30m", "1:30:00", "PT1H30M" or "5400" (seconds). */
function parse(text) {
  const t = text.trim().toLowerCase().replace(/\band\b/g, '')
  const [, h, m, s = 0] = t.match(/^(\d+):([0-5]\d)(?::([0-5]\d))?$/) ?? []
  if (h) return h * 3600 + m * 60 + +s
  if (/^\d+(\.\d+)?$/.test(t)) return +t
  if (!new RegExp(`^(?:${PARTS}+|${ISO})$`).test(t)) return
  return [...t.matchAll(/(\d+(?:\.\d+)?) ?([wdhms])/g)].reduce((sum, [, n, unit]) => sum + n * SECONDS[unit], 0)
}

function rows(text) {
  // Whole milliseconds, without the noise of binary fractions.
  const total = Math.round(parse(text) * 1000) / 1000
  if (!(total >= 0 && total < 1e12)) return []
  const s = +(total % 60).toFixed(3)
  const [days, hours, minutes] = [total / 86400, (total / 3600) % 24, (total / 60) % 60].map(Math.floor)
  const words = [[days, 'day'], [hours, 'hour'], [minutes, 'minute'], [s, 'second']].filter(([n]) => n)
  const part = (n, unit) => (n ? n + unit : '')
  const time = part(hours, 'H') + part(minutes, 'M') + part(s, 'S')
  const row = (title, hint, copy = title) => ({ id: hint, title, hint, icon: 'clock', copy })
  // Shown as 5,400 but copied as 5400, which other programs can read.
  const number = (n, hint) => {
    const show = (useGrouping) => n.toLocaleString(undefined, { maximumFractionDigits: 4, useGrouping })
    return row(show(true), hint, show(false))
  }
  return [
    row(words.map(([n, unit]) => `${n} ${unit}${n === 1 ? '' : 's'}`).join(' ') || '0 seconds', 'In words'),
    row(`${Math.floor(total / 3600)}:${two(minutes)}:${s < 10 ? 0 : ''}${s}`, 'h:mm:ss'),
    number(total, 'Seconds'),
    number(total / 60, 'Minutes'),
    number(total / 3600, 'Hours'),
    number(total / 86400, 'Days'),
    row(`P${part(days, 'D')}${time ? `T${time}` : days ? '' : 'T0S'}`, 'ISO 8601'),
  ]
}

export default {
  id: 'duration-converter',
  title: 'Duration Converter',
  about: 'Turn 1h 30m, 1:30:00, 5400 or PT1H30M into each other and into hours or days.',
  icon: 'clock',
  tags: ['Time'],
  items: [
    {
      title: 'Convert Duration',
      keywords: ['hours', 'minutes', 'seconds', 'iso 8601', 'decimal hours', 'time'],
      run: () => ({
        title: 'Duration',
        placeholder: '1h 30m',
        empty: 'Type 1h 30m, 1:30:00, PT1H30M or a number of seconds',
        wait: 0,
        list: rows,
      }),
    },
  ],
  sources: [{ title: 'Duration', match: new RegExp(`^(?:${PARTS}{2,}|${ISO})$`, 'i'), top: true, search: rows }],
}

export const demo = '1h 30m'
export const tests = [
  { query: '1h 30m', rows: 7, first: '1 hour 30 minutes', shows: ['1:30:00', '5,400', '90', '1.5', '0.0625', 'PT1H30M'], preview: true, then: [{ pick: 6, copies: 'PT1H30M' }] },
  { query: '1h 30m', pick: 2, copies: '5400' },
  { query: 'P1DT12H', first: '1 day 12 hours', shows: ['36:00:00', '129,600'] },
  { query: '2 days, 45 sec', shows: ['48:00:45', 'P2DT45S'] },
  { query: '5 m', rows: 0 },
  { query: '3d models', rows: 0 },
  { query: 'pt', rows: 0 },
  { item: 0, rows: 0, shows: 'a number of seconds', then: [{ type: '90061', first: '1 day 1 hour 1 minute 1 second', shows: 'P1DT1H1M1S' }, { type: '2:05', first: '2 hours 5 minutes' }, { type: '0', first: '0 seconds', shows: 'PT0S' }, { type: '1.5 h', first: '1 hour 30 minutes' }, { type: '86400', shows: 'P1D' }, { type: '2.3 h', shows: ['2:18:00', '138', 'PT2H18M'] }, { type: '1.5', first: '1.5 seconds', shows: ['PT1.5S', '0:00:01.5'] }, { type: 'long', rows: 0 }] },
]
