const STORES = { Local: () => localStorage, Session: () => sessionStorage }
const size = (text) => (text.length < 1000 ? `${text.length} character${text.length === 1 ? '' : 's'}` : `${(text.length / 1000).toFixed(1)}k characters`)

const pretty = (text) => {
  try {
    return '```json\n' + JSON.stringify(JSON.parse(text), null, 2) + '\n```'
  } catch {
    return '```\n' + text + '\n```'
  }
}

/** Set or remove an entry, and offer to undo it. */
function change(ctx, area, key, value) {
  const store = STORES[area]()
  const old = store.getItem(key)
  const put = (v) => {
    v === undefined ? store.removeItem(key) : store.setItem(key, v)
    ctx.render(view())
  }
  put(value)
  ctx.toast({ title: value === undefined ? `Deleted ${key}` : `Saved ${key}`, undo: () => put(old) })
  return false
}

const view = () => ({
  title: 'Page Storage',
  placeholder: 'Find a key',
  empty: 'This site keeps nothing in local or session storage',
  split: true,
  list: Object.entries(STORES).flatMap(([area, get]) =>
    Object.keys(get()).sort().map((key) => {
      const value = get().getItem(key)
      return {
        id: `${area} ${key}`,
        title: key,
        section: `${area} storage`,
        subtitle: value.slice(0, 60),
        hint: size(value),
        icon: 'database',
        copy: value,
        detail: () => pretty(value),
        actions: [
          {
            title: 'Edit',
            icon: 'edit',
            run: () => ({
              title: key,
              form: [{ name: 'value', label: 'Value', type: 'textarea', value, optional: true }],
              submit(values, ctx) {
                ctx.pop()
                return change(ctx, area, key, values.value)
              },
            }),
          },
          { title: 'Delete', icon: 'trash', shortcut: 'mod+backspace', danger: true, run: (ctx) => change(ctx, area, key) },
        ],
      }
    }),
  ),
})

export default {
  id: 'page-storage',
  title: 'Page Storage',
  about: 'Search, read, edit and delete what this site keeps in local and session storage.',
  icon: 'database',
  tags: ['Page'],
  items: [{ title: 'Page Storage', keywords: ['localstorage', 'sessionstorage', 'local storage', 'session storage', 'keys', 'clear'], run: view }],
}

export const demo = 'page storage'
export const allow = ['localStorage', 'sessionStorage']

const before = ({ window }) => {
  window.localStorage.setItem('user', '{"id":7}')
  window.localStorage.setItem('theme', 'dark')
  window.sessionStorage.setItem('step', '2')
}
export const tests = [
  { before, item: 0, rows: 3, first: 'theme', shows: ['Local storage', 'Session storage', '8 characters'], then: [{ select: 'user', shows: '"id": 7' }, { pick: 'user', copies: '{"id":7}' }] },
  { before, item: 0, action: 'Delete', rows: 2, shows: 'Deleted theme', check: ({ window }) => window.localStorage.getItem('theme') === null, then: { undo: true, rows: 3, check: ({ window }) => window.localStorage.getItem('theme') === 'dark' } },
  { before, item: 0, select: 'step', action: 'Edit', shows: '2', then: { submit: { value: '3' }, rows: 3, shows: 'Saved step', check: ({ window }) => window.sessionStorage.getItem('step') === '3' } },
  { item: 0, rows: 0, shows: 'keeps nothing' },
  {
    before: ({ window }) => {
      window.localStorage.setItem('cart', '{"items":[{"name":"Desk lamp","quantity":2}],"currency":"EUR"}')
      window.localStorage.setItem('language', 'en-US')
      window.localStorage.setItem('theme', 'dark')
      window.sessionStorage.setItem('last-search', 'desk lamp')
    },
    item: 0, preview: true, rows: 4, first: 'cart', shows: ['"quantity": 2', 'last-search'],
  },
]
