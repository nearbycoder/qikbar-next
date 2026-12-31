const day = () => new Date().toDateString()
/** Pomodoros finished today. */
const done = (ctx) => (ctx.store.get('day') === day() ? ctx.store.get('done') : 0)
const clock = (ms) => [ms / 6e4, (ms / 1000) % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':')

let wait
/** The end is saved, so it survives a reload. A timeout stands still while the computer sleeps, so look every few seconds. */
function schedule(ctx) {
  clearTimeout(wait)
  const now = ctx.store.get('now')
  const left = now?.end - Date.now()
  if (now) wait = setTimeout(left > 0 ? schedule : finish, Math.min(left, 5000), ctx)
}

function finish(ctx) {
  const now = ctx.store.get('now')
  // Another tab may have been first.
  if (!now) return
  ctx.store.set('now', undefined)
  if (now.rest) return void ctx.toast({ title: 'The break is over', time: 0, action: { title: 'Start Pomodoro', run: () => void start(ctx) } })
  const n = done(ctx) + 1
  ctx.store.set('done', n)
  ctx.store.set('day', day())
  const minutes = n % 4 ? ctx.prefs.rest : ctx.prefs.long
  ctx.toast({ title: `Pomodoro ${n} is done. Take ${minutes} min off.`, time: 0, action: { title: 'Start Break', run: () => void start(ctx, minutes) } })
}

/** Work, or a break of some minutes. */
function start(ctx, rest) {
  const minutes = Number(rest ?? ctx.prefs.work)
  if (!(minutes > 0 && minutes <= 600)) throw new Error('Set the lengths to 1 to 600 minutes')
  ctx.store.set('now', { rest: !!rest, end: Date.now() + minutes * 6e4 })
  schedule(ctx)
  return { toast: `${rest ? 'Break' : 'Focus'} for ${minutes} min` }
}

const status = {
  title: 'Pomodoro',
  empty: 'Loading',
  async *list(_, ctx) {
    while (!ctx.signal.aborted) {
      const now = ctx.store.get('now')
      const today = `${done(ctx)} done today`
      yield now
        ? [{ id: 'now', title: clock(Math.max(0, now.end - Date.now())), subtitle: `${now.rest ? 'Break' : 'Focus'}, ${today}`, hint: 'Press ↵ to stop', icon: 'stop', run: (c) => (c.store.set('now', undefined), schedule(c), { toast: 'Pomodoro stopped' }) }]
        : [
            { id: 'work', title: 'Start Working', subtitle: today, hint: `${ctx.prefs.work} min`, icon: 'play', run: (c) => start(c) },
            { id: 'rest', title: 'Take a Break', hint: `${ctx.prefs.rest} min`, icon: 'coffee', run: (c) => start(c, c.prefs.rest) },
          ]
      await new Promise((next) => setTimeout(next, 1000))
    }
  },
}

export default {
  id: 'pomodoro',
  title: 'Pomodoro',
  about: 'Work in focused blocks with breaks, and count how many you finish today.',
  icon: 'clock',
  tags: ['Time', 'Productivity'],
  prefs: [
    { name: 'work', label: 'Work (minutes)', type: 'number', value: 25 },
    { name: 'rest', label: 'Break (minutes)', type: 'number', value: 5 },
    { name: 'long', label: 'Every fourth break (minutes)', type: 'number', value: 15 },
  ],
  items: [{ title: 'Pomodoro', keywords: ['focus', 'timer', 'break', 'work', 'productivity', 'technique'], run: () => status }],
  setup(ctx) {
    schedule(ctx)
    return () => clearTimeout(wait)
  },
}

export const demo = 'pomodoro'
const end = Date.parse('2026-01-15T12:25:00Z')
const today = new Date(end).toDateString()
const slept = () => {
  const now = Date.now
  Date.now = () => now() + 18e5
}
export const tests = [
  { item: 0, rows: 2, first: 'Start Working', shows: ['0 done today', '25 min'], then: [{ pick: 0, shows: 'Focus for 25 min', stores: { now: { rest: false, end } }, closed: true }, { item: 0, rows: 1, first: '25:00' }, { wait: 1000, first: '24:59' }, { wait: 1499000, shows: 'Pomodoro 1 is done. Take 5 min off.', stores: { done: 1, now: undefined } }] },
  { store: { now: { rest: false, end }, done: 3, day: today }, wait: 1500000, shows: 'Pomodoro 4 is done. Take 15 min off.' },
  { store: { now: { rest: true, end }, done: 3, day: today }, wait: 1500000, shows: 'The break is over', stores: { done: 3 } },
  { store: { now: { rest: false, end }, done: 7, day: 'Wed Jan 14 2026' }, item: 0, shows: '0 done today', then: [{ pick: 0, shows: 'stopped', stores: { now: undefined } }, { wait: 1500000, hides: 'is done' }] },
  { item: 0, pick: 'Take a Break', stores: { now: { rest: true, end: end - 1200000 } } },
  // The computer sleeps for half an hour.
  { item: 0, pick: 0, then: [{ check: slept }, { wait: 5000, shows: 'Pomodoro 1 is done' }] },
  { prefs: { work: 0 }, item: 0, pick: 0, fails: '1 to 600 minutes' },
  { store: { done: 3, day: today }, item: 0, rows: 2, shows: '3 done today', preview: true },
]
