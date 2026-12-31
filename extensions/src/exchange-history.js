const DAYS = { 'Last 3 months': 91, 'Last 30 days': 30, 'Last 12 months': 365, 'Last 5 years': 1826 }
const BARS = '▁▂▃▄▅▆▇█'

export default {
  id: 'exchange-history',
  title: 'Exchange Rate History',
  about: 'How the rate of two currencies moved, with the high, the low and the average.',
  icon: 'chart',
  tags: ['Live'],
  items: [
    {
      title: 'Show Exchange Rate History',
      keywords: ['currency', 'forex', 'fx', 'trend', 'chart', 'euro', 'dollar'],
      args: [
        { name: 'pair', placeholder: 'Two currencies, such as EUR USD' },
        { name: 'period', options: Object.keys(DAYS), optional: true },
      ],
      async run({ args, signal }) {
        const [, from, to] = args.pair.trim().toUpperCase().match(/^([A-Z]{3})(?: ?\/ ?|[ -]| TO | IN )?([A-Z]{3})$/) ?? []
        if (!from || from === to) throw new Error('Enter two currency codes, such as EUR USD')
        const start = new Date(Date.now() - DAYS[args.period] * 864e5).toISOString().slice(0, 10)
        const res = await fetch(`https://api.frankfurter.dev/v1/${start}..?base=${from}&symbols=${to}`, { signal })
        if (res.status === 404 || res.status === 422) throw new Error(`No rates for ${from} and ${to}. About 30 major currencies are covered.`)
        if (!res.ok) throw new Error('Frankfurter is not answering. Try again in a minute.')
        const days = Object.entries((await res.json()).rates).map(([day, rate]) => [day, rate[to]])
        const sorted = days.toSorted((a, b) => a[1] - b[1])
        const [low, high] = [sorted[0], sorted.at(-1)]
        const [day, now] = days.at(-1)
        const show = (n) => +n.toPrecision(5)
        const date = (d) => new Date(d + 'T12:00').toLocaleDateString(undefined, { dateStyle: 'medium' })
        // At most 32 bars, each for one day out of its part of the period.
        const step = Math.max(1, days.length / 32)
        const chart = Array.from({ length: Math.min(32, days.length) }, (_, i) => days[Math.floor((i + 1) * step) - 1][1]).map((n) => BARS[Math.round(((n - low[1]) / (high[1] - low[1] || 1)) * 7)])
        const change = (now / days[0][1] - 1).toLocaleString(undefined, { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 1 })
        return {
          title: `${from} to ${to}, ${args.period.toLowerCase()}`,
          detail: `# 1 ${from} = ${show(now)} ${to}\n\n${chart.join('')}\n\n| | Rate | Date |\n| --- | ---: | --- |\n| High | ${show(high[1])} | ${date(high[0])} |\n| Low | ${show(low[1])} | ${date(low[0])} |\n| Average | ${show(days.reduce((sum, d) => sum + d[1], 0) / days.length)} | |\n| First | ${show(days[0][1])} | ${date(days[0][0])} |\n| Last | ${show(now)} | ${date(day)} |\n\n${change} since the first day. Daily reference rates of the European Central Bank.`,
          copy: `1 ${from} = ${show(now)} ${to} on ${date(day)}, ${change} since ${date(days[0][0])}`,
        }
      },
    },
  ],
}

export const demo = 'exchange rate history'
export const live = 'https://api.frankfurter.dev/v1/2026-12-01..2026-12-04?base=USD&symbols=EUR'

const F = 'https://api.frankfurter.dev/v1/'
const month = /* @__PURE__ */ (() => {
  const rates = [1.1752, 1.1741, 1.1718, 1.1709, 1.1734, 1.1768, 1.1787, 1.1772, 1.1756, 1.1747, 1.1721, 1.1698, 1.1683, 1.1671, 1.1654, 1.1668, 1.1692, 1.1701, 1.1694, 1.1715]
  const days = '12-16 12-17 12-18 12-19 12-22 12-23 12-24 12-29 12-30 12-31 01-02 01-05 01-06 01-07 01-08 01-09 01-12 01-13 01-14 01-15'.split(' ')
  return Object.fromEntries(days.map((day, i) => [`${day < '02' ? 2026 : 2025}-${day}`, { USD: rates[i] }]))
})()
const mock = {
  [F + '2025-12-16..?base=USD&symbols=EUR']: { rates: { '2026-01-12': { EUR: 0.9 }, '2026-01-13': { EUR: 0.95 }, '2026-01-14': { EUR: 0.8 }, '2026-01-15': { EUR: 0.918 } } },
  [F + '2025-12-16..?base=EUR&symbols=USD']: { rates: month },
  [F + '2025-10-16..?base=EUR&symbols=JPY']: { rates: { '2026-01-15': { JPY: 184.5678 } } },
  [F + '2025-10-16..?base=EUR&symbols=XYZ']: 404,
  [F]: 500,
}
export const tests = [
  {
    // (0.95 + 0.9 + 0.8 + 0.918) ÷ 4 = 0.892, and 0.918 ÷ 0.9 = 1.02. Bars: 4.67, 7, 0 and 5.5 of 7.
    mock, item: 0, args: { pair: 'usd to eur', period: 'Last 30 days' },
    shows: ['# 1 USD = 0.918 EUR\n\n▆█▁▇', '| High | 0.95 | Jan 13, 2026 |\n| Low | 0.8 | Jan 14, 2026 |\n| Average | 0.892 | |', '+2% since the first day'],
    then: { enter: true, copies: '1 USD = 0.918 EUR on Jan 15, 2026, +2% since Jan 12, 2026' },
  },
  { mock, item: 0, args: { pair: 'EURJPY' }, shows: ['# 1 EUR = 184.57 JPY\n\n▁\n', '0% since'] },
  { mock, item: 0, args: { pair: 'eur/xyz' }, fails: 'No rates for EUR and XYZ' },
  { item: 0, args: { pair: 'euro' }, fails: 'such as EUR USD' },
  { mock, item: 0, args: { pair: 'GBP USD' }, fails: 'Frankfurter is not answering' },
  { mock, item: 0, args: { pair: 'EUR USD', period: 'Last 30 days' }, shows: '# 1 EUR = 1.1715 USD', then: { enter: true, copies: /^1 EUR = 1.1715 USD on Jan 15, 2026/, preview: true } },
]
