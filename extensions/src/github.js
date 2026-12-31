export default {
  id: 'github',
  title: 'GitHub Repositories',
  about: 'Search public GitHub repositories, open them or copy the clone command.',
  icon: 'git',
  tags: ['Developer'],
  prefs: [{ name: 'token', label: 'Access token', type: 'password', optional: true, help: 'Raises the limit from 10 to 30 searches a minute.' }],
  items: [
    {
      title: 'Search GitHub',
      keywords: ['repository', 'repo', 'code', 'open source'],
      run: ({ prefs }) => ({
        title: 'GitHub',
        placeholder: 'Repository or topic',
        empty: 'Type a name, or filters such as language:zig stars:>500',
        wait: 300,
        async list(query, { signal }) {
          if (!query.trim()) return []
          const res = await fetch(`https://api.github.com/search/repositories?per_page=20&q=${encodeURIComponent(query)}`, {
            signal,
            headers: prefs.token ? { authorization: `Bearer ${prefs.token}` } : {},
          })
          if (res.status === 401) throw new Error('GitHub refused the access token. Check it in the settings of this extension.')
          if (res.status === 403 || res.status === 429) throw new Error('GitHub’s search limit is reached. Wait a minute, or add an access token.')
          if (res.status === 422) throw new Error('GitHub can’t read that search')
          if (!res.ok) throw new Error('GitHub is not answering. Try again in a minute.')
          return (await res.json()).items.map((r) => ({
            title: r.full_name,
            subtitle: [r.language, r.description].filter(Boolean).join(', '),
            icon: r.owner.avatar_url,
            hint: `★ ${r.stargazers_count.toLocaleString(undefined, { notation: 'compact' })}`,
            href: r.html_url,
            actions: [
              { title: 'Copy Clone Command', icon: 'terminal', run: () => ({ copy: `git clone ${r.clone_url}` }) },
              { title: 'Open Issues', icon: 'bug', run: (ctx) => ctx.go(r.html_url + '/issues') },
              { title: 'Copy Link', icon: 'link', run: () => ({ copy: r.html_url }) },
            ],
          }))
        },
      }),
    },
  ],
}

export const demo = 'search github'
export const live = 'https://api.github.com/search/repositories?per_page=1&q=preact'
export const net = ['avatars.githubusercontent.com']

const repo = {
  full_name: 'preactjs/preact', description: 'Fast 3kB alternative to React', language: 'JavaScript', stargazers_count: 38123,
  html_url: 'https://github.com/preactjs/preact', clone_url: 'https://github.com/preactjs/preact.git', owner: { avatar_url: 'https://avatars.githubusercontent.com/u/1' },
}
export const tests = [
  {
    mock: {
      'https://api.github.com/': {
        items: [
          repo,
          { ...repo, full_name: 'preactjs/wmr', description: 'The tiny all-in-one development tool for modern web apps', language: 'JavaScript', stargazers_count: 4900 },
          { ...repo, full_name: 'preactjs/preact-cli', description: 'Your next Preact PWA starts in 30 seconds', language: 'JavaScript', stargazers_count: 4700 },
          { ...repo, full_name: 'preactjs/signals', description: 'Manage state with style in every framework', language: 'TypeScript', stargazers_count: 4300 },
          { ...repo, full_name: 'preactjs/preact-router', description: 'URL router for Preact', language: 'JavaScript', stargazers_count: 1000 },
        ],
      },
    },
    item: 0,
    type: 'preact',
    rows: 5,
    shows: 'TypeScript, Manage state',
    preview: true,
  },
  { item: 0, rows: 0, shows: 'language:zig' },
  {
    mock: { 'https://api.github.com/search/repositories?per_page=20&q=preact': (url, init) => (init.headers.authorization ? 400 : { items: [repo, { ...repo, full_name: 'a/b', description: null, language: null }] }) },
    item: 0,
    type: 'preact',
    rows: 2,
    shows: ['JavaScript, Fast 3kB', '★ 38K'],
    then: { pick: 0, opens: 'https://github.com/preactjs/preact' },
  },
  { mock: { 'https:': { items: [repo] } }, item: 0, type: 'x', action: 'Clone', copies: 'git clone https://github.com/preactjs/preact.git' },
  { prefs: { token: 'bad' }, mock: { 'https:': (url, init) => (init.headers.authorization === 'Bearer bad' ? 401 : 500) }, item: 0, type: 'x', fails: 'refused the access token' },
  { mock: { 'https:': 403 }, item: 0, type: 'x', fails: 'limit is reached' },
]
