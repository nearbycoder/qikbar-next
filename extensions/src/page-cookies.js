const all = () => document.cookie.split('; ').filter(Boolean).map((c) => [c.split('=')[0], c.slice(c.indexOf('=') + 1)])

const decode = (text) => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

/** A page can't see where a cookie was set, so this tries every domain and path that can reach here. */
function remove(name) {
  const labels = location.hostname.split('.')
  // Without it, browsers ignore changes to cookies named __Secure-…
  const secure = location.protocol === 'https:' ? '; secure' : ''
  const paths = location.pathname.split('/').map((_, i, p) => p.slice(0, i + 1).join('/') || '/')
  for (const domain of ['', ...labels.map((_, i) => '; domain=' + labels.slice(i).join('.'))])
    for (const path of paths.flatMap((p) => [p, p.replace(/\/?$/, '/')])) document.cookie = `${name}=; max-age=-1; path=${path}${domain}${secure}`
  return !all().some(([n]) => n === name)
}

const view = () => ({
  title: 'Cookies',
  placeholder: 'Find a cookie',
  empty: 'No cookies that scripts can read. Cookies marked HttpOnly stay hidden.',
  split: true,
  multi: true,
  list: all().map(([name, value], i) => ({ id: `${i} ${name}`, title: name, subtitle: decode(value).slice(0, 80), icon: '🍪', copy: value, detail: '```\n' + (decode(value) || '(empty)') + '\n```' })),
  actions: [{ title: 'Delete', icon: 'trash', shortcut: 'mod+backspace', danger: true, run: (ctx, row) => drop(ctx, [row]), many: (rows, ctx) => drop(ctx, rows) }],
})

async function drop(ctx, rows) {
  const what = rows[1] ? `${rows.length} cookies` : `“${rows[0].title}”`
  if (!(await ctx.confirm({ title: `Delete ${what}?`, message: 'You may be signed out or lose settings of this site.', yes: 'Delete', danger: true }))) return false
  const left = rows.filter((r) => !remove(r.title))
  ctx.render(view())
  ctx.toast(left[0] ? { title: `Could not delete ${left.map((r) => r.title).join(', ')}`, kind: 'error' } : `Deleted ${what}`)
  return false
}

export default {
  id: 'page-cookies',
  title: 'Page Cookies',
  about: 'See, copy and delete the cookies of this site that scripts can read.',
  icon: '🍪',
  tags: ['Page'],
  items: [{ title: 'Page Cookies', keywords: ['delete cookies', 'clear', 'session', 'privacy'], run: view }],
}

export const demo = 'page cookies'
export const allow = ['cookie']

const before = ({ document }) => {
  document.cookie = 'theme=dark%20blue; path=/'
  document.cookie = 'token=a=b==; path=/'
}
export const tests = [
  {
    before({ document }) {
      for (const c of ['theme=dark', 'language=en-US', 'consent=%7B%22analytics%22%3Afalse%2C%22ads%22%3Afalse%7D', 'last_visit=2026-01-14']) document.cookie = c + '; path=/'
    },
    item: 0,
    rows: 4,
    shows: '{"analytics":false,"ads":false}',
    preview: true,
  },
  { before, item: 0, rows: 2, first: 'theme', shows: 'dark blue', then: { pick: 'token', copies: 'a=b==' } },
  { before, item: 0, action: 'Delete', rows: 1, first: 'token', shows: ['Deleted “theme”', 'signed out'] },
  { before, item: 0, mark: ['theme', 'token'], action: 'Delete', rows: 0, shows: 'Deleted 2 cookies' },
  { before, item: 0, confirm: false, action: 'Delete', rows: 2 },
  // One name can be set twice, for two paths.
  { before: ({ document }) => void Object.defineProperty(document, 'cookie', { get: () => 'id=1; id=2', set() {} }), item: 0, rows: 2, then: { action: 'Delete', shows: 'Could not delete id' } },
  { item: 0, rows: 0, shows: 'HttpOnly' },
]
