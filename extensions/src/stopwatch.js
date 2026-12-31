const read = (ctx) => ctx.store.get('watch') ?? { total: 0, laps: [] }
/** Milliseconds so far. The start is saved, so it goes on while the bar is closed. */
const elapsed = (w) => w.total + (w.start ? Date.now() - w.start : 0)
const two = (n) => String(Math.floor(n)).padStart(2, '0')
const show = (ms) => `${ms >= 36e5 ? `${Math.floor(ms / 36e5)}:` : ''}${two((ms / 6e4) % 60)}:${two((ms / 1000) % 60)}.${Math.floor((ms / 100) % 10)}`

function change(ctx, watch) {
  ctx.store.set('watch', watch)
  ctx.render(view)
  return false
}

const toggle = (ctx) => {
  const w = read(ctx)
  return change(ctx, w.start ? { ...w, total: elapsed(w), start: undefined } : { ...w, start: Date.now() })
}

const view = {
  title: 'Stopwatch',
  async *list(_, ctx) {
    for (;;) {
      const w = read(ctx)
      const laps = w.laps.map((at, i) => ({ id: `${i}`, title: show(at - (w.laps[i - 1] ?? 0)), subtitle: `Lap ${i + 1}`, hint: show(at), icon: 'flag', copy: show(at - (w.laps[i - 1] ?? 0)) }))
      yield [
        {
          id: 'time',
          title: show(elapsed(w)),
          subtitle: w.start ? 'Press ↵ to stop' : 'Press ↵ to start',
          icon: w.start ? 'pause' : 'play',
          run: toggle,
          actions: [
            { title: 'Lap', icon: 'flag', run: (c) => change(c, { ...read(c), laps: [...read(c).laps, elapsed(read(c))] }) },
            { title: 'Copy Time', icon: 'copy', run: (c) => ({ copy: show(elapsed(read(c))) }) },
            { title: 'Reset', icon: 'undo', run: (c) => change(c) },
          ],
        },
        ...laps.reverse(),
      ]
      // A change opens the view again, so there is nothing to wait for when it is stopped.
      if (!w.start || ctx.signal.aborted) return
      await new Promise((done) => setTimeout(done, 100))
    }
  },
  empty: 'Not started',
}

export default {
  id: 'stopwatch',
  title: 'Stopwatch',
  about: 'Measure time with laps. It goes on while the bar is closed.',
  icon: 'clock',
  tags: ['Time'],
  items: [
    {
      title: 'Stopwatch',
      keywords: ['timer', 'lap', 'measure', 'elapsed', 'chronometer'],
      run(ctx) {
        if (!ctx.store.get('watch')) ctx.store.set('watch', { total: 0, laps: [], start: Date.now() })
        return view
      },
    },
  ],
}

export const demo = 'stopwatch'
const start = Date.parse('2026-01-15T12:00:00Z')
export const tests = [
  {
    item: 0,
    first: '00:00.0',
    shows: '↵ to stop',
    then: [
      { wait: 1500, first: '00:01.5' },
      { action: 'Lap', rows: 2, shows: 'Lap 1' },
      { wait: 2000, first: '00:03.5' },
      { action: 'Lap', rows: 3, shows: ['Lap 2', '00:02.0'] },
      { pick: 0, first: '00:03.5', shows: '↵ to start', stores: { watch: { total: 3500, laps: [1500, 3500], start: undefined } } },
      { wait: 5000, first: '00:03.5' },
      { pick: 0, wait: 500, first: '00:04.0' },
      { action: 'Reset', rows: 1, first: '00:00.0', stores: { watch: undefined } },
    ],
  },
  { store: { watch: { start: start - 3725400, total: 0, laps: [] } }, item: 0, first: '1:02:05.4', then: { action: 'Copy', copies: '1:02:05.4' } },
  { store: { watch: { start: start - 754300, total: 0, laps: [181200, 369500, 551900] } }, item: 0, rows: 4, first: '12:34.3', shows: ['Lap 3', '03:02.4'], preview: true },
]
