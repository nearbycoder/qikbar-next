/** Limits of good and poor, from Google's Web Vitals. */
const LIMITS = {
  LCP: ['Largest Contentful Paint', 2500, 4000],
  INP: ['Interaction to Next Paint', 200, 500],
  CLS: ['Cumulative Layout Shift', 0.1, 0.25],
  FCP: ['First Contentful Paint', 1800, 3000],
  TTFB: ['Time to First Byte', 800, 1800],
}
const time = (ms) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`)

/** What the browser remembers of one kind of event since the page opened. */
const events = (type) =>
  // Firefox and Safari don't know layout shifts, which must not look like a page without any.
  window.PerformanceObserver.supportedEntryTypes.includes(type) &&
  new Promise((done) => {
    const watch = new window.PerformanceObserver((list) => finish(list.getEntries()))
    const finish = (list) => {
      watch.disconnect()
      done(list)
    }
    watch.observe({ type, buffered: true, durationThreshold: 16 })
    // Browsers that saw nothing stay silent.
    setTimeout(finish, 150, [])
  })

/** The worst burst of shifts: less than 1 s apart, 5 s at most. */
function shifts(list) {
  let worst = 0
  let sum = 0
  let start
  let last
  for (const { startTime, value, hadRecentInput } of list) {
    if (hadRecentInput) continue
    if (!sum || startTime - last > 1000 || startTime - start > 5000) (sum = 0), (start = startTime)
    last = startTime
    worst = Math.max(worst, (sum += value))
  }
  return worst
}

async function rows() {
  const [paint, layout, input] = await Promise.all(['largest-contentful-paint', 'layout-shift', 'event'].map(events))
  const { performance } = window
  const [page] = performance.getEntriesByType('navigation')
  const clicks = (input || []).filter((e) => e.interactionId).map((e) => e.duration)
  const values = {
    LCP: (paint || []).at(-1)?.startTime,
    INP: clicks[0] && Math.max(...clicks),
    CLS: layout ? shifts(layout) : undefined,
    FCP: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
    TTFB: page?.responseStart,
  }
  const vitals = Object.entries(LIMITS).flatMap(([id, [name, good, poor]]) => {
    const v = values[id]
    if (v === undefined) return []
    const text = id === 'CLS' ? v.toFixed(3) : time(v)
    return { id, title: `${id}  ${text}`, subtitle: name, hint: v <= good ? 'Good' : v <= poor ? 'Needs work' : 'Poor', icon: v <= good ? '🟢' : v <= poor ? '🟡' : '🔴', section: 'Web Vitals of this visit', copy: `${id} ${text}` }
  })
  const row = (title, hint) => ({ title, hint, section: 'Loading', copy: `${title}: ${hint}` })
  return [
    ...vitals,
    ...(page?.loadEventEnd ? [row('Document ready', time(page.domContentLoadedEventEnd)), row('Everything loaded', time(page.loadEventEnd)), row('HTML', `${(page.encodedBodySize / 1000).toFixed(1)} kB as sent`)] : []),
  ].map((r, _, all) => ({ ...r, actions: [{ title: 'Copy All', icon: 'copy', run: () => ({ copy: `${location.href}\n${all.map((x) => x.copy).join('\n')}` }) }] }))
}

export default {
  id: 'page-performance',
  title: 'Page Speed',
  about: 'See how fast the page loaded for you, with Web Vitals and their limits.',
  icon: 'bolt',
  tags: ['Page'],
  items: [
    {
      title: 'Page Speed',
      keywords: ['performance', 'web vitals', 'lcp', 'cls', 'inp', 'ttfb', 'fcp', 'load time', 'lighthouse'],
      run: async () => ({ title: 'Page Speed', list: await rows() }),
    },
  ],
}

export const demo = 'page speed'

const data = {
  'largest-contentful-paint': [{ startTime: 900 }, { startTime: 2600 }],
  'layout-shift': [{ startTime: 100, value: 0.05 }, { startTime: 600, value: 0.03 }, { startTime: 4000, value: 0.06 }, { startTime: 4100, value: 0.9, hadRecentInput: true }],
  event: [{ duration: 48, interactionId: 1 }, { duration: 700, interactionId: 0 }, { duration: 96, interactionId: 2 }],
}
const browser = (known) => ({ window }) => {
  const PerformanceObserver = class {
    static supportedEntryTypes = known
    constructor(done) {
      this.done = done
    }
    observe({ type }) {
      if (data[type]) this.done({ getEntries: () => data[type] })
    }
    disconnect() {}
  }
  Object.assign(window, { PerformanceObserver })
  const performance = {
    getEntriesByType: () => [{ responseStart: 120, domContentLoadedEventEnd: 800, loadEventEnd: 1500, encodedBodySize: 14200 }],
    getEntriesByName: () => [{ startTime: 640 }],
  }
  Object.defineProperty(window, 'performance', { value: performance })
}
export const tests = [
  { before: browser(['largest-contentful-paint', 'event']), item: 0, rows: 7, hides: 'CLS' },
  {
    before: browser(Object.keys(data)),
    item: 0,
    rows: 8,
    preview: true,
    first: 'LCP  2.60 s',
    shows: ['Needs work', 'INP  96 ms', 'CLS  0.080', 'FCP  640 ms', 'TTFB  120 ms', 'Document ready', '800 ms', '1.50 s', '14.2 kB'],
    then: { action: 'Copy All', copies: /^https:\/\/site\.example\/page\nLCP 2\.60 s\nINP 96 ms/ },
  },
]
