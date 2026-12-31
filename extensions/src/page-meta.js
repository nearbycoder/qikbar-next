/** Not the "none" of max-image-preview:none, which is about pictures only. */
const HIDDEN = /(?<!:\s*)\b(noindex|none)\b/i
const get = (selector, name = 'content') => document.querySelector(selector)?.[name]?.trim() || ''

function rows() {
  const title = document.title.trim()
  const about = get('meta[name="description" i]')
  const canonical = get('link[rel=canonical]', 'href')
  const robots = get('meta[name="robots" i]')
  const long = (text, max) => `${text.length} characters` + (text.length > max ? `. Search results cut it off at about ${max}.` : '')
  // Label, value, note, whether something is wrong, and the tag to add when it is missing.
  return [
    ['Title', title, long(title, 60), title.length > 60, '<title></title>'],
    ['Description', about, long(about, 160), about.length > 160, '<meta name="description" content="">'],
    ['Canonical', canonical, canonical === location.href.split('#')[0] ? 'This page' : 'Another address: search engines list that one', canonical !== location.href.split('#')[0], `<link rel="canonical" href="${location.origin + location.pathname}">`],
    ['Robots', robots || 'index, follow', robots ? (HIDDEN.test(robots) ? 'Search engines leave this page out' : 'Set by the page') : 'Not set, so this is the default', HIDDEN.test(robots)],
    ['Language', document.documentElement.lang, 'Used by screen readers and translation', false, '<html lang="en">'],
    ['Viewport', get('meta[name=viewport]'), 'How the page fits phones', false, '<meta name="viewport" content="width=device-width, initial-scale=1">'],
    ['Character set', document.characterSet, '', document.characterSet !== 'UTF-8'],
    ['Theme color', get('meta[name=theme-color]')],
    ['Author', get('meta[name=author]')],
    ['Generator', get('meta[name=generator]')],
    ['Icon', get('link[rel~=icon]', 'href')],
    ['Feed', get('link[type="application/rss+xml"], link[type="application/atom+xml"]', 'href')],
  ].flatMap(([hint, value, note, bad, tag]) =>
    value || tag ? { id: hint, title: value.slice(0, 250) || 'Missing', subtitle: value ? note : `↵ copies ${tag}`, hint, keywords: [hint], icon: bad || !value ? 'alert' : 'check', copy: value || tag } : [],
  )
}

export default {
  id: 'page-meta',
  title: 'Page Meta Tags',
  about: 'Check the title, description, canonical address and robots rules of this page.',
  icon: 'search',
  tags: ['Page'],
  items: [
    {
      title: 'Meta Tags on This Page',
      keywords: ['seo', 'title', 'description', 'canonical', 'robots', 'noindex', 'head', 'viewport', 'audit'],
      run: () => ({ title: 'Page Meta Tags', empty: 'No tag matches', list: rows() }),
    },
  ],
}

export const demo = 'meta tags on this page'

const html = `<html lang="en"><head><title>Guide</title><meta name="description" content="${/* @__PURE__ */ 'a'.repeat(161)}">
<link rel="canonical" href="https://site.example/page"><meta name="robots" content="noindex"><meta name="author" content="Ann"></head><body></body></html>`
export const tests = [
  {
    html,
    url: 'https://site.example/page#x',
    item: 0,
    shows: ['Guide\n5 characters\nTitle', '161 characters. Search results cut it off at about 160.', 'https://site.example/page\nThis page', 'noindex\nSearch engines leave this page out', 'en\n', 'Missing\n↵ copies <meta name="viewport"', 'Ann\nAuthor'],
    hides: ['Generator', 'Feed'],
    then: { pick: 'Missing', copies: '<meta name="viewport" content="width=device-width, initial-scale=1">' },
  },
  { item: 0, shows: ['Missing\n↵ copies <title></title>', 'index, follow\nNot set', '<link rel="canonical" href="https://site.example/page">'] },
  { html: '<html><head><meta name="robots" content="index, max-image-preview:none"></head><body></body></html>', item: 0, shows: 'Set by the page', hides: 'leave this page out' },
  { html, url: 'https://site.example/page?ref=1', item: 0, type: 'canonical', rows: 1, shows: 'Another address', then: { enter: true, copies: 'https://site.example/page' } },
  {
    html: '<html lang="en"><head><title>Sourdough for beginners</title><meta name="description" content="Make your first loaf with four ingredients and no mixer. With a timeline for a weekend, and what to do when the dough is too wet."><link rel="canonical" href="https://site.example/page"></head><body></body></html>',
    item: 0, first: 'Sourdough for beginners', shows: ['129 characters', 'Missing'], preview: true,
  },
]
