const KINDS = { 'Open issues': 'is:issue is:open', 'Open pull requests': 'is:pr is:open', 'Closed issues': 'is:issue is:closed', 'Merged pull requests': 'is:pr is:merged' }

export default {
  id: 'github-issues',
  title: 'GitHub Issues',
  about: 'Search the issues and pull requests of a public GitHub repository.',
  icon: 'bug',
  tags: ['Live'],
  items: [
    {
      title: 'Search GitHub Issues',
      keywords: ['pull request', 'pr', 'repository', 'ticket'],
      args: [
        { name: 'repo', placeholder: 'Such as preactjs/preact' },
        { name: 'kind', options: Object.keys(KINDS), optional: true },
      ],
      run({ args }) {
        const [owner, name] = args.repo.trim().replace(/^.*github\.com\/|\.git$/g, '').split('/')
        if (!name) throw new Error('Enter the owner and the name, such as preactjs/preact')
        const repo = `${owner}/${name}`
        return {
          title: `${args.kind} of ${repo}`,
          placeholder: 'Words in the title or text',
          empty: 'Nothing found',
          wait: 400,
          async list(query, { signal }) {
            const q = `repo:${repo} ${KINDS[args.kind]} ${query}`.trim()
            const res = await fetch(`https://api.github.com/search/issues?per_page=30${query.trim() ? '' : '&sort=updated'}&q=${encodeURIComponent(q)}`, { signal })
            if (res.status === 422) throw new Error(`GitHub has no public repository ${repo}`)
            if (!res.ok) throw new Error('GitHub is not answering. It allows 10 searches a minute.')
            return (await res.json()).items.map((i) => ({
              id: String(i.number),
              title: i.title,
              subtitle: [...i.labels.map((l) => l.name), `comments: ${i.comments}`].join(', '),
              icon: 'bug',
              hint: `#${i.number}`,
              href: i.html_url,
              actions: [
                { title: 'Copy Link', icon: 'link', run: () => ({ copy: i.html_url }) },
                { title: 'Copy as Markdown', icon: 'copy', run: () => ({ copy: `[${i.title} #${i.number}](${i.html_url})` }) },
              ],
            }))
          },
        }
      },
    },
  ],
}

export const demo = 'github issues'
export const live = 'https://api.github.com/search/issues?per_page=1&q=repo%3Apreactjs%2Fpreact%20is%3Aissue%20is%3Aopen'

const issue = { number: 12, title: 'Hooks crash', labels: [{ name: 'bug' }], comments: 3, html_url: 'https://github.com/preactjs/preact/issues/12' }
const url = (q, more = '') => `https://api.github.com/search/issues?per_page=30${more}&q=${encodeURIComponent(q)}`
const mock = {
  [url('repo:preactjs/preact is:issue is:open hooks')]: { items: [issue] },
  [url('repo:preactjs/preact is:issue is:open zzz')]: { items: [] },
  [url('repo:preactjs/preact is:issue is:open', '&sort=updated')]: { items: [issue, { ...issue, number: 13, title: 'Docs', labels: [] }] },
  [url('repo:preactjs/preact is:pr is:merged', '&sort=updated')]: { items: [issue] },
  [url('repo:no/such is:issue is:open', '&sort=updated')]: 422,
}
const vite = {
  'https://api.github.com/': {
    items: [
      [2830, 'CSS sourcemaps', 27, 'enhancement', 'feat: css'],
      [2076, 'Show browser error overlay for runtime errors', 22, 'has workaround'],
      [5196, 'Vite Preview Watch Mode', 29, 'enhancement', 'contribution welcome'],
      [10447, 'Better (package-based) monorepo support', 21, 'enhancement'],
      [2377, 'Add native support for SRI', 38, 'enhancement', 'has workaround'],
    ].map(([number, title, comments, ...labels]) => ({ number, title, comments, labels: labels.map((name) => ({ name })), html_url: `https://github.com/vitejs/vite/issues/${number}` })),
  },
}
export const tests = [
  { mock, item: 0, args: { repo: 'preactjs/preact' }, rows: 2, shows: ['#12', 'bug, comments: 3'], then: [{ type: 'hooks', rows: 1 }, { pick: 0, opens: issue.html_url }] },
  { mock, item: 0, args: { repo: 'https://github.com/preactjs/preact.git' }, type: 'zzz', rows: 0, shows: 'Nothing found' },
  { mock, item: 0, args: { repo: 'preactjs/preact', kind: 'Merged pull requests' }, action: 'Markdown', copies: '[Hooks crash #12](https://github.com/preactjs/preact/issues/12)' },
  { mock, item: 0, args: { repo: 'no/such' }, fails: 'no public repository no/such' },
  { item: 0, args: { repo: 'preact' }, fails: 'owner and the name' },
  { item: 0, args: { repo: 'preact/' }, fails: 'owner and the name' },
  { mock: { 'https:': 403 }, item: 0, args: { repo: 'a/b' }, fails: '10 searches a minute' },
  { mock: vite, item: 0, args: { repo: 'vitejs/vite' }, rows: 5, shows: ['#2830', 'feat: css, comments: 27'], preview: true },
]
