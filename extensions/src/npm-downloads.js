const count = (n) => n.toLocaleString(undefined, { notation: 'compact', maximumFractionDigits: 1 })
const sum = (days) => days.reduce((n, d) => n + d.downloads, 0)

export default {
  id: 'npm-downloads',
  title: 'npm Downloads',
  about: 'See how often an npm package was downloaded, by week and by month.',
  icon: 'chart',
  tags: ['Live'],
  items: [
    {
      title: 'Show npm Downloads',
      keywords: ['package', 'popularity', 'stats', 'weekly', 'trend'],
      args: [{ name: 'name', placeholder: 'Package, such as preact' }],
      async run({ args, signal }) {
        const load = (name) => fetch(`https://api.npmjs.org/downloads/range/last-year/${encodeURI(name)}`, { signal })
        let name = args.name.trim()
        let res = await load(name)
        // Only old packages such as JSONStream have capitals, and React means react.
        if (res.status === 404 && name !== name.toLowerCase()) res = await load((name = name.toLowerCase()))
        if (res.status === 404) throw new Error(`npm has no package called ${name}`)
        if (!res.ok) throw new Error('npm is not answering. Try again in a minute.')
        const { downloads } = await res.json()
        const months = Object.entries(Object.groupBy(downloads, (d) => d.day.slice(0, 7))).slice(-12)
        // Averages make the current month, which isn't over, comparable.
        const daily = months.map(([month, days]) => [month, sum(days) / days.length, sum(days)])
        const most = Math.max(...daily.map((m) => m[1]), 1)
        const week = sum(downloads.slice(-7))
        const before = sum(downloads.slice(-14, -7))
        const change = before && (week / before - 1).toLocaleString(undefined, { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 1 })
        const page = `https://www.npmjs.com/package/${name}`
        return {
          title: name,
          detail: `# ${count(week)} a week\n\n${change ? `${change} on the week before. ` : ''}${count(sum(downloads))} in the last year.\n\n| Month | Downloads | A day |  |\n| --- | ---: | ---: | --- |\n${daily
            .reverse()
            .map(([month, avg, all]) => `| ${month} | ${count(all)} | ${count(avg)} | ${'█'.repeat(Math.round((avg / most) * 16))} |`)
            .join('\n')}`,
          copy: `${name}: ${week.toLocaleString()} downloads a week`,
          actions: [{ title: 'Open on npm', icon: 'external', run: (ctx) => ctx.go(page) }],
        }
      },
    },
  ],
}

export const demo = 'npm downloads'
export const live = 'https://api.npmjs.org/downloads/range/last-week/preact'

// 60 days from November 17: 100 a day, and 200 a day in January.
const downloads = Array.from({ length: 60 }, (_, i) => {
  const day = new Date(Date.UTC(2025, 10, 17 + i)).toISOString().slice(0, 10)
  return { day, downloads: day < '2026' ? 100 : 200 }
})
// A year that grows, with quiet weekends.
const year = Array.from({ length: 365 }, (_, i) => {
  const at = new Date(Date.UTC(2025, 0, 15 + i))
  return { day: at.toISOString().slice(0, 10), downloads: Math.round((8e5 + i * 1700) * (at.getUTCDay() % 6 ? 1.1 : 0.6)) }
})
const mock = {
  'https://api.npmjs.org/downloads/range/last-year/@scope/kit': { downloads },
  'https://api.npmjs.org/downloads/range/last-year/preact': { downloads: year },
  'https://api.npmjs.org/downloads/range/last-year/new': { downloads: downloads.map((d) => ({ ...d, downloads: 0 })) },
  'https://api.npmjs.org/downloads/range/last-year/OldName': { downloads },
  'https://api.npmjs.org/downloads/range/last-year/New': 404,
  'https://api.npmjs.org/downloads/range/last-year/Nope': 404,
  'https://api.npmjs.org/downloads/range/last-year/nope': 404,
}
export const tests = [
  { mock, item: 0, args: { name: 'preact' }, shows: ['# 9.5M a week', '% on the week before'], then: { enter: true, preview: true, copies: /^preact: 9,\d{3},\d{3} downloads a week$/ } },
  {
    // January 9 to 15 is 7 × 200; January 2 to 8 is the same.
    mock, item: 0, args: { name: '@scope/kit' }, shows: ['# 1.4K a week', '0% on the week before. 7.5K in the last year', '| 2026-01 | 3K | 200 | ████████████████ |\n| 2025-12 | 3.1K | 100 | ████████ |\n| 2025-11 | 1.4K | 100 | ████████ |'],
    then: { enter: true, copies: '@scope/kit: 1,400 downloads a week' },
  },
  { mock, item: 0, args: { name: 'new' }, shows: '# 0 a week', then: { action: 'Open on npm', opens: 'https://www.npmjs.com/package/new' } },
  { mock, item: 0, args: { name: 'New' }, shows: '# 0 a week' },
  { mock, item: 0, args: { name: 'OldName' }, then: { enter: true, copies: 'OldName: 1,400 downloads a week' } },
  { mock, item: 0, args: { name: 'Nope' }, fails: 'no package called nope' },
  { mock: { 'https:': 500 }, item: 0, args: { name: 'x' }, fails: 'npm is not answering' },
]
