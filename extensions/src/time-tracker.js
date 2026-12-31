const all = (ctx) => ctx.store.get('log') ?? []
const span = (ms) => `${Math.floor(ms / 36e5)}h ${String(Math.floor(ms / 6e4) % 60).padStart(2, '0')}m`
const local = (t) => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace('T', ' ')

/** Time spent on a task since a moment. */
const spent = (log, task, since) => log.reduce((sum, e) => (e.task === task ? sum + Math.max(0, (e.to ?? Date.now()) - Math.max(e.from, since)) : sum), 0)

/** Stop what runs. Then start the task, unless it was the one that ran. */
function toggle(ctx, task) {
  const log = all(ctx)
  const running = log.find((e) => !e.to)
  if (running) running.to = Date.now()
  if (task && running?.task !== task) log.unshift({ task, from: Date.now() })
  ctx.store.set('log', log)
  return running
}

const again = (ctx) => (ctx.render(view), false)
const csv = (ctx) => ({
  copy: 'Task,Start,End,Hours\n' + all(ctx).map((e) => [`"${e.task.replace(/"/g, '""')}"`, local(e.from), e.to ? local(e.to) : '', (((e.to ?? Date.now()) - e.from) / 36e5).toFixed(2)].join()).join('\n'),
  toast: 'Time log copied as CSV',
})

function rows(query, ctx) {
  const q = query.trim().slice(0, 100)
  const log = all(ctx)
  const today = new Date().setHours(0, 0, 0, 0)
  const tasks = [...new Set(log.map((e) => e.task))]
  const list = tasks
    .filter((task) => task.toLowerCase().includes(q.toLowerCase()))
    .map((task) => {
      const on = log.find((e) => e.task === task && !e.to)
      return {
        title: task,
        icon: on ? 'stop' : 'play',
        subtitle: `${span(spent(log, task, today))} today, ${span(spent(log, task, today - 6 * 864e5))} in 7 days`,
        hint: on ? `${span(Date.now() - on.from)} ${String(Math.floor((Date.now() - on.from) / 1000) % 60).padStart(2, '0')}s` : '',
        run: (c) => (toggle(c, task), again(c)),
        actions: [
          { title: 'Copy Log as CSV', icon: 'table', run: csv },
          {
            title: 'Delete Task', icon: 'trash', danger: true,
            run(c) {
              c.store.set('log', all(c).filter((e) => e.task !== task))
              c.toast({ title: 'Task deleted', undo: () => (c.store.set('log', log), again(c)) })
              return again(c)
            },
          },
        ],
      }
    })
  if (q && !tasks.includes(q)) list.push({ id: '+', title: `Start “${q}”`, icon: 'plus', run: (c) => (toggle(c, q), c.setQuery(''), false) })
  return list
}

const view = {
  title: 'Time Tracker',
  placeholder: 'What are you working on?',
  empty: 'Type a task to start the clock',
  wait: 0,
  async *list(query, ctx) {
    yield rows(query, ctx)
    // Only a running clock changes the list.
    while (all(ctx).some((e) => !e.to)) {
      await new Promise((done) => setTimeout(done, 1000))
      if (ctx.signal.aborted) return
      yield rows(query, ctx)
    }
  },
}

export default {
  id: 'time-tracker',
  title: 'Time Tracker',
  about: 'Log time on tasks and copy it as CSV. It keeps counting while the page is closed.',
  icon: 'clock',
  tags: ['Productivity'],
  items: [
    { title: 'Track Time', keywords: ['timesheet', 'hours', 'log', 'clock in', 'work', 'time tracker'], run: () => view },
    {
      title: 'Stop Tracking Time',
      icon: 'stop',
      quiet: true,
      keywords: ['clock out', 'time tracker'],
      run(ctx) {
        const e = toggle(ctx)
        return { toast: e ? `${e.task}: ${span(Date.now() - e.from)}` : 'Nothing is being tracked' }
      },
    },
  ],
}

export const demo = 'track time'

const at = (d, h, m = 0) => Date.UTC(2026, 0, d, h, m)
const log = [{ task: 'Report', from: at(15, 11, 15) }, { task: 'Mail "in"', from: at(14, 23), to: at(15, 1) }, { task: 'Report', from: at(9, 8), to: at(9, 10) }, { task: 'Report', from: at(8, 8), to: at(8, 10) }]
const week = [['Website redesign', 15, 10, 35], ['Client call', 15, 9, 45, 10, 30], ['Emails', 15, 9, 0, 9, 40], ['Website redesign', 14, 13, 0, 17, 30], ['Invoices', 13, 9, 0, 10, 15], ['Client call', 12, 14, 0, 15, 0]].map(([task, d, h, m, h2, m2]) => ({ task, from: at(d, h, m), to: h2 && at(d, h2, m2) }))
export const tests = [
  { item: 'Track', rows: 0, shows: 'Type a task', then: { type: 'Design', pick: 'Start', rows: 1, stores: { log: [{ task: 'Design', from: at(15, 12) }] } } },
  { store: { log }, item: 'Track', rows: 2, shows: ['0h 45m today, 2h 45m in 7 days', '0h 45m 00s', '1h 00m today, 2h 00m in 7 days'], then: { wait: 1000, shows: '0h 45m 01s' } },
  { store: { log }, item: 'Track', pick: 'Mail', stores: { log: [{ task: 'Mail "in"', from: at(15, 12) }, { task: 'Report', to: at(15, 12) }, {}, {}, {}] } },
  { store: { log }, item: 'Track', pick: 'Report', stores: { log: [{ to: at(15, 12) }, {}, {}, {}] }, hides: '00s' },
  { store: { log }, item: 'Track', action: 'CSV', copies: 'Task,Start,End,Hours\n"Report",2026-01-15 11:15,,0.75\n"Mail ""in""",2026-01-14 23:00,2026-01-15 01:00,2.00\n"Report",2026-01-09 08:00,2026-01-09 10:00,2.00\n"Report",2026-01-08 08:00,2026-01-08 10:00,2.00' },
  { store: { log }, item: 'Track', action: 'Delete', rows: 1, then: { undo: true, rows: 2 } },
  { store: { log }, item: 'Stop', shows: 'Report: 0h 45m', stores: { log: [{ to: at(15, 12) }, {}, {}, {}] } },
  { item: 'Stop', shows: 'Nothing is being tracked' },
  { store: { log: week }, item: 'Track', rows: 4, first: 'Website redesign', shows: ['1h 25m today, 5h 55m in 7 days', '1h 25m 00s'], preview: true },
]
