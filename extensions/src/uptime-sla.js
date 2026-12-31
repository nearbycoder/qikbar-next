const TARGETS = [90, 95, 99, 99.5, 99.9, 99.95, 99.99, 99.995, 99.999, 99.9999]
const PERIODS = { year: 365, quarter: 91.25, 'month of 30 days': 30, week: 7, day: 1 }

function time(seconds) {
  if (seconds < 60) return `${+seconds.toPrecision(3)} s`
  const s = Math.round(seconds)
  return [[Math.floor(s / 86400), 'd'], [Math.floor(s / 3600) % 24, 'h'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 's']].filter(([n]) => n).map((p) => p.join(' ')).join(' ')
}

/** Allowed downtime in seconds. */
const down = (percent, days) => ((100 - percent) / 100) * days * 86400

function rows(percent) {
  return Object.entries(PERIODS).map(([name, days]) => ({ id: name, title: time(down(percent, days)), hint: `per ${name}`, icon: 'clock', copy: `${percent}% uptime allows ${time(down(percent, days))} of downtime per ${name}` }))
}

export default {
  id: 'uptime-sla',
  title: 'Uptime Calculator',
  about: 'How much downtime 99.9% or any other uptime target allows.',
  icon: 'clock',
  tags: ['Developer'],
  items: [
    {
      title: 'Uptime Calculator',
      keywords: ['sla', 'slo', 'downtime', 'availability', 'nines', '99.9', 'error budget'],
      run: () => ({
        title: 'Uptime',
        placeholder: 'Uptime in percent, such as 99.95',
        empty: 'Type an uptime such as 99.95',
        wait: 0,
        list(query) {
          const q = query.replace(/[%\s]/g, '').replace(',', '.')
          if (!q) return TARGETS.map((t) => ({ title: `${t}%`, subtitle: `${time(down(t, 30))} per month`, hint: `${time(down(t, 365))} per year`, run: () => ({ title: `${t}% uptime`, list: rows(t) }) }))
          if (!(q >= 0 && q < 100)) throw new Error('Enter an uptime from 0 up to, but not including, 100')
          return rows(+q)
        },
      }),
    },
  ],
  sources: [{ title: 'Uptime', match: /^(uptime |sla )?\d\d(\.\d+)?%?( uptime| sla)$|^(uptime|sla) \d\d(\.\d+)?%?$/i, top: true, search: (query) => rows(+query.match(/[\d.]+/)[0]) }],
}

export const demo = '99.9% uptime'
export const tests = [
  { query: '99.9% uptime', rows: 5, first: '8 h 45 min 36 s', shows: ['43 min 12 s', '10 min 5 s', '1 min 26 s'], then: { pick: 2, copies: '99.9% uptime allows 43 min 12 s of downtime per month of 30 days' } },
  { query: 'sla 99.999', first: '5 min 15 s', shows: '0.864 s' },
  { query: '99.9%', rows: 0 },
  { query: 'uptime', rows: 0 },
  { item: 0, rows: 10, shows: ['99.95%', '4 h 22 min 48 s per year'], then: { pick: '99.99%', shows: '52 min 34 s' } },
  { item: 0, type: '99,5', first: '1 d 19 h 48 min' },
  { item: 0, type: '100', fails: 'not including, 100' },
  { item: 0, type: 'always', fails: 'Enter an uptime' },
]
