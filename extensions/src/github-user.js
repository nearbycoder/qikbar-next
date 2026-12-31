async function get(path, signal) {
  const res = await fetch('https://api.github.com/' + path, { signal })
  if (res.status === 404) throw new Error('GitHub has no user or organization with that name')
  if (!res.ok) throw new Error('GitHub is not answering. It allows about 60 requests an hour.')
  return res.json()
}

const count = (n) => n.toLocaleString(undefined, { notation: 'compact' })

export default {
  id: 'github-user',
  title: 'GitHub Profile',
  about: 'Look up a GitHub user or organization and their most starred repositories.',
  icon: 'user',
  tags: ['Live'],
  items: [
    {
      title: 'Show GitHub Profile',
      keywords: ['user', 'organization', 'followers'],
      args: [{ name: 'name', placeholder: 'Name, such as octocat' }],
      async run({ args, signal }) {
        const name = args.name.trim().replace(/^.*github\.com\/|^@/, '').split('/')[0]
        if (!/^[a-z\d-]+$/i.test(name)) throw new Error('Enter a name, such as octocat')
        const user = await get('users/' + name, signal)
        // The search sorts by stars, which the list of repositories can't, and leaves out forks.
        // It refuses some accounts and has its own limit, and the profile is useful without it.
        const { items } = await get(`search/repositories?per_page=8&sort=stars&q=user:${user.login}`, signal).catch(() => ({ items: [] }))
        const meta = [
          ['Followers', count(user.followers)],
          ['Public repositories', count(user.public_repos)],
          ['Company', user.company],
          ['Location', user.location],
          ['Website', user.blog],
          ['Joined', new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: 'long' })],
        ]
        return {
          title: user.login,
          detail: `# ${user.name || user.login}\n\n${user.bio ?? ''}\n\n${items.map((r) => `- [${r.name}](${r.html_url}) ★ ${count(r.stargazers_count)} ${r.description ?? ''}`).join('\n')}`,
          meta: meta.filter((m) => m[1]).map(([label, value]) => ({ label, value })),
          copy: user.html_url,
          actions: [{ title: 'Open on GitHub', icon: 'external', run: (ctx) => ctx.go(user.html_url) }],
        }
      },
    },
  ],
}

export const demo = 'github profile'
export const live = 'https://api.github.com/users/octocat'

const user = { login: 'octocat', name: 'The Octocat', bio: null, company: '@github', blog: 'github.blog', location: null, followers: 26936, public_repos: 8, created_at: '2011-01-25T18:44:36Z', html_url: 'https://github.com/octocat' }
const repo = (name, stars, more) => ({ name, stargazers_count: stars, html_url: 'https://github.com/octocat/' + name, description: null, ...more })
const mock = {
  'https://api.github.com/search/repositories?per_page=8&sort=stars&q=user:octocat': { items: [repo('Spoon-Knife', 13000, { description: 'A repo to fork' }), repo('Hello-World', 1200, { description: 'My first repository on GitHub!' }), repo('git-consortium', 480, { description: 'This repo is for demonstration purposes only.' })] },
  'https://api.github.com/search/repositories?per_page=8&sort=stars&q=user:hidden': 422,
  'https://api.github.com/users/octocat': user,
  'https://api.github.com/users/hidden': { ...user, login: 'hidden', name: 'Hidden' },
  'https://api.github.com/users/': 404,
}
export const tests = [
  {
    mock, item: 0, args: { name: '@octocat' }, shows: ['# The Octocat', '27K', 'January 25, 2011', /Spoon-Knife.*★ 13K A repo to fork\n.*Hello-World.*★ 1.2K/], hides: 'Location',
    then: { action: 'Open on GitHub', opens: 'https://github.com/octocat' },
  },
  { mock, item: 0, args: { name: 'https://github.com/octocat/Hello-World' }, then: { enter: true, copies: 'https://github.com/octocat' } },
  { mock, item: 0, args: { name: 'hidden' }, shows: ['# Hidden', '27K'] },
  { mock, item: 0, args: { name: 'nobody-here' }, fails: 'no user or organization' },
  { item: 0, args: { name: 'two words' }, fails: 'such as octocat' },
  { mock: { 'https:': 403 }, item: 0, args: { name: 'octocat' }, fails: '60 requests an hour' },
]
