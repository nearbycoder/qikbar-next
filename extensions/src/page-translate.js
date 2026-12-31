// Google Translate's own codes.
const CODES = 'en es fr de it pt nl pl sv da no fi cs sk hu ro bg el tr uk ru ar iw fa hi bn ur ta te id ms vi th ko ja zh-CN zh-TW sw hr sr sl lt lv et ca'.split(' ')
/** Chinese is named after its script, not a country. */
const script = (code) => code.replace('CN', 'Hans').replace('TW', 'Hant')
const base = (code) => code.toLowerCase().split('-')[0].replace(/^he$/, 'iw').replace(/^n[bn]$/, 'no')

function rows() {
  const { protocol, hostname, href } = location
  if (!/^https?:$/.test(protocol) || !/\.[a-z]/i.test(hostname) || /\.(local|test|internal)$/.test(hostname)) throw new Error('Google Translate can only open pages that are public on the web')
  const names = new Intl.DisplayNames(undefined, { type: 'language' })
  const mine = navigator.languages.map(base)
  const page = base(document.documentElement.lang)
  const rank = (code) => (mine.indexOf(base(code)) + 1 || 99)
  return CODES.filter((code) => base(code) !== page)
    .sort((a, b) => rank(a) - rank(b))
    .map((code) => ({
      id: code,
      title: names.of(script(code)),
      subtitle: new Intl.DisplayNames(code, { type: 'language' }).of(script(code)),
      icon: 'language',
      href: `https://translate.google.com/translate?sl=auto&tl=${code}&u=${encodeURIComponent(href)}`,
    }))
}

export default {
  id: 'page-translate',
  title: 'Translate Page',
  about: 'Open the page in another language with Google Translate.',
  icon: 'language',
  tags: ['Page'],
  items: [
    {
      title: 'Translate This Page',
      keywords: ['language', 'google translate', 'spanish', 'french', 'german', 'chinese', 'english'],
      run: () => ({ title: 'Translate to', placeholder: 'Find a language', list: rows() }),
    },
  ],
}

export const demo = 'translate this page'
const url = 'https://site.example/a?b=1&c=2'
export const tests = [
  { url, item: 0, first: 'English', min: 40, shows: ['German', 'Deutsch', 'Simplified Chinese'], then: { type: 'spanish', pick: 0, opens: 'https://translate.google.com/translate?sl=auto&tl=es&u=https%3A%2F%2Fsite.example%2Fa%3Fb%3D1%26c%3D2' } },
  { url, before: ({ document }) => void (document.documentElement.lang = 'en-GB'), item: 0, hides: 'English' },
  { url, before: ({ document }) => void (document.documentElement.lang = 'he'), item: 0, hides: 'Hebrew' },
  { url: 'http://localhost:3000/', item: 0, fails: 'public on the web' },
]
