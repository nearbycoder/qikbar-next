import { qikbar } from '/dist/index.js'

const log = (window.log = [])
const icons = ['file', 'user', 'chart', 'folder', 'mail', 'package']
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

window.make = (config) => {
  window.bar?.destroy()
  return (window.bar = qikbar({ on: (e) => log.push(e), navigate: (href) => log.push({ type: 'navigate', href }), ...config }))
}

window.items = [
  { title: 'Create invoice', subtitle: 'Bill a customer', icon: 'plus', section: 'Billing', shortcut: 'c i', keywords: ['new'], run: () => ({ toast: 'Invoice created' }) },
  { title: 'Billing settings', icon: 'settings', section: 'Billing', href: '/settings/billing' },
  { title: 'Refund payment', icon: 'dollar', section: 'Billing', hint: '3 open', args: [{ name: 'id', placeholder: 'Payment' }, { name: 'reason', options: ['Duplicate', 'Fraud'] }], run: (ctx) => { log.push({ type: 'refund', args: ctx.args }); return { toast: 'Refunded' } } },
  { title: 'Invite teammate', subtitle: 'Send an email', icon: 'users', section: 'Team', shortcut: 'mod+shift+i', run: () => { log.push({ type: 'invite' }) } },
  { title: 'Members', icon: 'user', section: 'Team', run: () => ({ title: 'Members', multi: true, list: ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Katherine Johnson'].map((title) => ({ title, subtitle: title.split(' ')[0].toLowerCase() + '@acme.test', icon: 'user' })),
    actions: [{ title: 'Remove', icon: 'trash', danger: true, run: () => false, many: (rows, ctx) => { log.push({ type: 'removed', titles: rows.map((r) => r.title) }); ctx.toast({ title: `Removed ${rows.length}`, undo: () => { log.push({ type: 'undone' }) } }); return false } }] }) },
  { title: 'Copy API key', icon: 'key', section: 'Developer', run: () => ({ copy: 'sk-123' }) },
  { title: 'Delete workspace', icon: 'trash', section: 'Developer', run: async (ctx) => { log.push({ type: 'confirmed', yes: await ctx.confirm({ title: 'Delete the workspace?', message: 'Every project in it goes too.', yes: 'Delete', danger: true }) }); return false } },
  { title: 'Release notes', icon: 'book', section: 'Developer', run: () => ({ title: 'Release notes', detail: '# 1.0\n\nThe **smallest** bar yet. See [the docs](https://example.com).\n\n- Fast\n- Small\n\n```js\nqikbar()\n```' }) },
  { title: 'Rockets', icon: 'rocket', section: 'Views', run: () => ({ title: 'Rockets', split: true, list: ['Saturn V', 'Falcon 9', 'Ariane 6'].map((title) => ({ title, icon: 'rocket', detail: `## ${title}\n\nA rocket called **${title}**.` })) }) },
  { title: 'Icons', icon: 'grid', section: 'Views', run: () => ({ title: 'Icons', grid: [...icons, ...icons, ...icons].map((icon, i) => ({ id: `${i}`, title: icon, icon })), columns: 5 }) },
  { title: 'Slow search', icon: 'search', section: 'Views', run: () => ({ title: 'Slow', wait: 10, list: async function* (q, ctx) { await wait(q == 'a' ? 300 : 30); yield [{ title: `first ${q}` }]; await wait(20); yield [{ title: `first ${q}` }, { title: `second ${q}` }] } }) },
  { title: 'New project', icon: 'folder', section: 'Views', run: () => ({ title: 'New project', form: [{ name: 'name', label: 'Name' }, { name: 'kind', label: 'Kind', type: 'select', options: ['Web', 'App'] }, { name: 'note', label: 'Note', type: 'textarea', optional: true }], submit: (values) => { log.push({ type: 'project', values }); return { toast: 'Created' } } }) },
  { title: 'Broken', icon: 'bug', section: 'Views', run: () => { throw new Error('It broke') } },
  { title: '<img src=x onerror=alert(1)>', section: 'Views', icon: '🧨', run() {} },
]
if (!location.search.includes('bare')) make({ items })
