const QUERY = /^timer(?: for)? (.*\d.*)$/i
const SIZES = { h: 3600, m: 60, s: 1 }

/** "1h 30m", "90 sec" or "10" (minutes) in seconds. */
function seconds(text) {
  const t = text.trim().toLowerCase()
  if (/^\d+(\.\d+)?$/.test(t)) return t * 60
  if (!/^(\d+(\.\d+)?\s*(h((ou)?rs?)?|m(in(ute)?s?)?|s(ec(ond)?s?)?)(?![a-z])[\s,]*)+$/.test(t.replace(/(\d[hms])(?=\d)/g, '$1 '))) return 0
  return [...t.matchAll(/([\d.]+)\s*(h|m|s)/g)].reduce((sum, [, n, unit]) => sum + n * SIZES[unit], 0)
}

const clock = (s) => [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':').replace(/^00:/, '')
const all = (ctx) => (ctx.store.get('timers') ?? []).filter((t) => t.end > 0)

let wait
let known = []
/** The end times are saved, so timers survive a reload. A timeout stands still while the computer sleeps, so look every few seconds. */
function schedule(ctx) {
  clearTimeout(wait)
  known = all(ctx)
  if (known.length) wait = setTimeout(ring, Math.min(5000, ...known.map((t) => t.end - Date.now())), ctx)
}

function ring(ctx) {
  const timers = all(ctx)
  const over = (t) => t.end <= Date.now()
  // Every open tab tells, so also look at timers that another tab has just taken off the list.
  for (const t of [...timers, ...known.filter((k) => !timers.some((x) => x.end === k.end))].filter(over)) ctx.toast({ title: `Time’s up: ${t.name}`, time: 0 })
  if (timers.some(over)) ctx.store.set('timers', timers.filter((t) => !over(t)))
  schedule(ctx)
}

function start(ctx, text) {
  const s = seconds(text)
  if (!(s >= 1 && s <= 86400)) throw new Error('Enter a time such as 10, 90s or 1h 30m, up to a day')
  ctx.store.set('timers', [...all(ctx), { end: Date.now() + s * 1000, name: clock(s) }])
  schedule(ctx)
  return { toast: `Timer set for ${clock(s)}` }
}

export default {
  id: 'timer',
  title: 'Timer',
  about: 'Count down and get a message when the time is up.',
  icon: 'clock',
  tags: ['Productivity'],
  items: [
    {
      title: 'Start Timer',
      icon: 'play',
      keywords: ['countdown', 'alarm', 'remind', 'pomodoro'],
      args: [{ name: 'time', placeholder: '10, 90s or 1h 30m' }],
      run: (ctx) => start(ctx, ctx.args.time),
    },
    {
      title: 'Running Timers',
      keywords: ['countdown', 'cancel', 'stop'],
      quiet: true,
      run: () => ({
        title: 'Timers',
        empty: 'No timers are running',
        filter: true,
        async *list(_, ctx) {
          while (!ctx.signal.aborted) {
            yield all(ctx).map((t) => ({
              id: String(t.end),
              title: clock(Math.max(0, Math.ceil((t.end - Date.now()) / 1000))),
              subtitle: `of ${t.name}`,
              icon: 'clock',
              actions: [
                {
                  title: 'Cancel Timer',
                  icon: 'x',
                  run(c) {
                    c.store.set('timers', all(c).filter((x) => x.end !== t.end))
                    schedule(c)
                    return { toast: 'Timer canceled' }
                  },
                },
              ],
            }))
            await new Promise((done) => setTimeout(done, 1000))
          }
        },
      }),
    },
  ],
  sources: [
    {
      match: QUERY,
      top: true,
      search(query) {
        const time = query.match(QUERY)[1]
        const s = seconds(time)
        return s >= 1 && s <= 86400 ? [{ id: 'start', title: `Start a timer for ${clock(s)}`, icon: 'play', run: (ctx) => start(ctx, time) }] : []
      },
    },
  ],
  setup(ctx) {
    schedule(ctx)
    return () => clearTimeout(wait)
  },
}

export const demo = 'timer 10 min'

const end = Date.parse('2026-01-15T12:05:00Z')
const slept = () => {
  const now = Date.now
  Date.now = () => now() + 18e5
}
export const tests = [
  { item: 'Start', args: { time: '1h 30m' }, shows: 'Timer set for 01:30:00', stores: { timers: [{ end: end + 85 * 60000 }] } },
  { item: 'Start', args: { time: '2s' }, wait: 1000, hides: 'Time’s up', then: { wait: 1000, shows: 'Time’s up: 00:02', stores: { timers: [] } } },
  { item: 'Start', args: { time: 'soon' }, fails: 'Enter a time such as' },
  { store: { timers: [{ end, name: '10:00' }] }, wait: 300000, shows: 'Time’s up: 10:00' },
  { store: { timers: [{ end, name: '10:00' }] }, item: 'Running', first: '05:00', then: [{ wait: 1000, first: '04:59' }, { enter: true, stores: { timers: [] }, shows: 'canceled' }] },
  { item: 'Running', rows: 0, shows: 'No timers are running' },
  { query: 'timer 10 min', first: 'Start a timer for 10:00', then: { pick: 0, shows: 'Timer set for 10:00', preview: true } },
  { query: 'timer 3 cats', rows: 0 },
  { query: 'timer 3 months', rows: 0 },
  { query: 'timer for 1h30m', first: 'Start a timer for 01:30:00' },
  { query: 'timer 2 hours, 5 mins 10 secs', first: 'Start a timer for 02:05:10' },
  // The computer sleeps for half an hour.
  { item: 'Start', args: { time: '20' }, then: [{ check: slept }, { wait: 5000, shows: 'Time’s up: 20:00', stores: { timers: [] } }] },
]
