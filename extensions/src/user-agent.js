// The first that fits wins: every browser also claims to be the ones below it.
const BROWSERS = [
  ['Edge', /Edg(?:e|A|iOS)?\/([\d.]+)/], ['Opera', /(?:OPR|OPiOS|OPT)\/([\d.]+)/], ['Samsung Internet', /SamsungBrowser\/([\d.]+)/], ['Vivaldi', /Vivaldi\/([\d.]+)/], ['Yandex', /YaBrowser\/([\d.]+)/],
  ['DuckDuckGo', /(?:Ddg|DuckDuckGo)\/([\d.]+)/], ['Electron app', /Electron\/([\d.]+)/], ['Headless Chrome', /HeadlessChrome\/([\d.]+)/], ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/],
  ['Android WebView', /; wv\).*Chrome\/([\d.]+)/], ['Chrome', /(?:Chrome|CriOS)\/([\d.]+)/], ['Safari', /Version\/([\d.]+).*Safari/], ['Internet Explorer', /(?:MSIE |Trident.*rv:)([\d.]+)/], ['curl', /^curl\/([\d.]+)/],
]
const WINDOWS = { '10.0': '10 or 11, browsers don’t tell which', 6.3: '8.1', 6.2: '8', 6.1: '7', '6.0': 'Vista', 5.1: 'XP' }

function system(ua) {
  const ios = ua.match(/(iPhone|iPad|iPod).*? OS ([\d_]+)/)
  if (ios) {
    // Since 26, Safari says 18.6 or so for the system, whatever it runs on.
    const safari = parseInt(ua.match(/Version\/(\d+)/)?.[1])
    return `${ios[1] === 'iPad' ? 'iPadOS' : 'iOS'} ${safari >= 26 && parseInt(ios[2]) < 26 ? `${safari} or newer` : ios[2].replaceAll('_', '.')}`
  }
  if (/Windows Phone/.test(ua)) return 'Windows Phone'
  const windows = ua.match(/Windows NT ([\d.]+)/)?.[1]
  if (windows) return `Windows ${WINDOWS[windows] ?? 'NT ' + windows}`
  if (/Android 10; K\)/.test(ua)) return 'Android, version hidden'
  const android = ua.match(/Android ?([\d.]*)/)
  if (android) return `Android ${android[1]}`.trim()
  const mac = ua.match(/Mac OS X ([\d_.]+)/)?.[1].replaceAll('_', '.')
  if (mac) return mac === '10.15.7' || mac === '10.15' ? 'macOS, version hidden' : `macOS ${mac}`
  return /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : ''
}

function explain(ua) {
  const [name, re] = BROWSERS.find((b) => b[1].test(ua)) ?? []
  const bot = ua.match(/[\w.-]*(?:(?<!cu)bot|spider|slurp|preview|externalhit|externalagent|archiver|inspectiontool|lighthouse|mediapartners|googleother)[\w.-]*(?=[/;) ]|$)|[A-Z]\w+-User(?=\/)|[\w.-]*crawl[\w.-]*/i)?.[0]
  const apple = /iPhone|iPad|iPod/.test(ua)
  const model = ua.match(/Android [\d.]+;(?: [a-z]{2}-[a-z]{2};)? (?!K\)|wv|Mobile|Tablet|rv|Microsoft)([^;)]+?)(?: Build[^)]*)?[;)]/)?.[1]
  const rows = [
    ['Robot', bot],
    ['Browser', name && `${name} ${ua.match(re)[1].replace(/(\.0)+$/, '')}`],
    ['System', system(ua)],
    ['Device', model ?? (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'Tablet' : /Mobile/.test(ua) ? 'Phone' : /Windows|Mac OS|Linux|CrOS/.test(ua) && !bot && 'Computer')],
    ['Engine', /Edge\//.test(ua) ? 'EdgeHTML' : /Chrome\//.test(ua) && !apple ? 'Blink' : /AppleWebKit/.test(ua) ? 'WebKit' : /Gecko\//.test(ua) ? 'Gecko' : /Trident/.test(ua) && 'Trident'],
  ]
  return rows.filter((r) => r[1]).map(([hint, title]) => ({ id: hint, title, hint, icon: { Robot: 'robot', Browser: 'globe', Engine: 'cpu' }[hint] ?? 'monitor', copy: title }))
}

export default {
  id: 'user-agent',
  title: 'User Agent',
  about: 'Read a browser’s user agent: which browser, system and device, or which robot.',
  icon: 'monitor',
  tags: ['Developer'],
  items: [
    {
      title: 'Explain User Agent',
      keywords: ['browser', 'version', 'ua', 'device', 'bot', 'crawler', 'parse'],
      run: () => ({
        title: 'User Agent',
        placeholder: 'Paste a user agent. Empty: this browser',
        empty: 'This is not a user agent of a known browser or robot',
        wait: 0,
        list(query) {
          const ua = query.trim() || navigator.userAgent
          return [...explain(ua), ...(query.trim() ? [] : [{ id: 'ua', title: ua.slice(0, 290), hint: 'Whole text', icon: 'text', copy: ua }])]
        },
      }),
    },
  ],
  sources: [{ title: 'User Agent', match: /^Mozilla\/\d\.\d \(.{10,}$/, search: explain }],
}

export const demo = 'user agent'
const ua = (type, ...shows) => ({ item: 0, type, shows })
export const tests = [
  { item: 0, min: 1, shows: 'Whole text' },
  { query: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.86', rows: 4, first: 'Edge 131.0.2903.86', shows: ['Windows 10 or 11', 'Computer', 'Blink'], then: { pick: 0, copies: 'Edge 131.0.2903.86' } },
  ua('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.35 Mobile/15E148 Safari/604.1', 'Chrome 126', 'iOS 17.5.1', 'Phone', 'WebKit'),
  ua('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15', 'Safari 17.4', 'macOS, version hidden', 'Computer'),
  ua('Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.6422.113 Mobile Safari/537.36', 'Android 14', 'SM-S918B', 'Chrome 125.0.6422.113'),
  ua('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', 'Android, version hidden', 'Chrome 131\n', 'Phone'),
  ua('Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0', 'Firefox 133\n', 'Linux', 'Gecko'),
  ua('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'Googlebot', 'Robot'),
  ua('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1', 'Safari 26.1', 'iOS 26 or newer'),
  ua('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/64.0.3282.140 Safari/537.36 Edge/18.17763', 'Edge 18.17763', 'EdgeHTML'),
  ua('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot', 'ChatGPT-User'),
  ua('meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)', 'meta-externalagent'),
  { ...ua('Mozilla/5.0 (Linux; U; Android 11; en-us; CUBOT NOTE 20) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36', 'CUBOT NOTE 20'), hides: 'Robot' },
  { item: 0, type: 'hello', rows: 0, shows: 'not a user agent' },
  { query: 'Mozilla Firefox', rows: 0 },
]
