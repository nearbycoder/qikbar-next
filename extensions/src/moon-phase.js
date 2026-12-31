const DAY = 864e5
const RAD = Math.PI / 180

/** How far the moon is ahead of the sun, in degrees: 0 is new, 180 is full. Main terms of Meeus' lunar theory. */
function angle(time) {
  const t = (time - 946728000000) / DAY / 36525
  const D = 297.8502 + 445267.1114 * t
  const M = 357.5291 + 35999.0503 * t
  const m = 134.9634 + 477198.8675 * t
  const F = 93.2721 + 483202.0175 * t
  const s = (x) => Math.sin(x * RAD)
  const a =
    D + 6.289 * s(m) + 1.274 * s(2 * D - m) + 0.658 * s(2 * D) + 0.214 * s(2 * m) - 2.1 * s(M) - 0.02 * s(2 * M) - 0.114 * s(2 * F) +
    0.059 * s(2 * D - 2 * m) + 0.057 * s(2 * D - M - m) + 0.053 * s(2 * D + m) + 0.046 * s(2 * D - M) - 0.041 * s(M - m) - 0.035 * s(D) - 0.03 * s(M + m)
  return ((a % 360) + 360) % 360
}

/** The next time the moon reaches this angle. */
function next(time, target) {
  let t = time + ((target - angle(time) + 360) % 360) * 0.0820305 * DAY
  for (let i = 0; i < 5; i++) t += (((target - angle(t) + 540) % 360) - 180) * 0.082 * DAY
  return t > time ? t : next(time + 5 * DAY, target)
}

const NAMES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent']
const EMOJI = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘']

/** The phase at `time`, and what comes after `from`. */
function view(time, from = time) {
  const year = new Date(time).getFullYear()
  if (!(year >= 1800 && year <= 2200)) throw new Error('Choose a date from 1800 to 2200')
  const a = angle(time)
  // Quarters, new and full moon last a day; the phases between fill the rest.
  const q = Math.round(a / 90)
  const i = Math.abs(a - q * 90) < 6.1 ? (q * 2) % 8 : Math.floor(a / 90) * 2 + 1
  const when = (t) => new Date(t).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
  const row = (hint, title, icon) => ({ id: hint, title, hint, icon, copy: title })
  const events = [0, 90, 180, 270].map((target, k) => [next(from, target), k * 2]).sort((x, y) => x[0] - y[0])
  return {
    title: new Date(time).toLocaleDateString(undefined, { dateStyle: 'long' }),
    list: [
      row('Phase', NAMES[i], EMOJI[i]),
      row('Lit', `${Math.round(50 - 50 * Math.cos(a * RAD))}%`, 'eye'),
      ...events.map(([t, k]) => row('Next ' + NAMES[k].toLowerCase(), when(t), EMOJI[k])),
    ],
  }
}

export default {
  id: 'moon-phase',
  title: 'Moon Phase',
  about: 'The phase of the moon on any day, and the next full and new moon.',
  icon: 'moon',
  tags: ['Science'],
  items: [
    { title: 'Moon Phase Today', keywords: ['full moon', 'new moon', 'lunar', 'tonight', 'astronomy'], run: () => view(Date.now()) },
    {
      title: 'Moon Phase on a Date',
      keywords: ['full moon', 'new moon', 'lunar', 'calendar'],
      quiet: true,
      args: [{ name: 'date', placeholder: 'Date', type: 'date' }],
      run: ({ args }) => view(+new Date(args.date + 'T12:00'), +new Date(args.date + 'T00:00')),
    },
  ],
}

export const demo = 'moon phase today'
// Reference times are from the US Naval Observatory; over three years of them the worst error was 9 minutes.
const close = (hint, iso, minutes = 15) => ({ rows }) => {
  const got = new Date(rows.find((r) => r.hint === hint).title + ' UTC')
  return Math.abs(got - new Date(iso)) <= minutes * 6e4 || `${hint} is ${got.toISOString()}, not ${iso}`
}
export const tests = [
  { item: 0, first: 'Waning crescent', rows: 6, shows: ['January 15, 2026', /^\d%|1\d%/m], check: close('Next new moon', '2026-01-18T19:52Z') },
  { item: 0, check: close('Next full moon', '2026-02-01T22:09Z') },
  { item: 0, check: close('Next first quarter', '2026-01-26T04:47Z') },
  { item: 1, args: { date: '2026-01-03' }, first: 'Full moon', shows: '100%', check: close('Next last quarter', '2026-01-10T15:48Z') },
  { item: 1, args: { date: '2026-05-23' }, first: 'First quarter', shows: '50%', check: close('Next full moon', '2026-05-31T08:45Z'), then: { pick: 0, copies: 'First quarter' } },
  { item: 1, args: { date: '2026-08-12' }, first: 'New moon', check: close('Next new moon', '2026-08-12T17:37Z') },
  // Full at 8:45 in the morning: still the next one on that day.
  { item: 1, args: { date: '2026-05-31' }, first: 'Full moon', check: close('Next full moon', '2026-05-31T08:45Z') },
  { item: 1, args: { date: '2026-12-16' }, check: close('Next full moon', '2026-12-24T01:28Z') },
  { item: 1, args: { date: '1500-01-01' }, fails: 'from 1800 to 2200' },
]
