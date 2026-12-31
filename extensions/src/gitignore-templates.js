const RAW = 'https://raw.githubusercontent.com/github/gitignore/main/'
// These are in a folder of their own, and missing in GitHub's list.
const GLOBAL = ['macOS', 'Windows', 'Linux', 'VisualStudioCode', 'JetBrains', 'Vim']

async function get(url) {
  const res = await fetch(url)
  if (res.status === 403 || res.status === 429) throw new Error('GitHub allows 60 requests an hour, and they are used up. Try again later.')
  if (!res.ok) throw new Error('GitHub is not answering. Try again in a minute.')
  return res
}

async function load(name) {
  const text = await (await get(`${RAW}${GLOBAL.includes(name) ? 'Global/' : ''}${encodeURIComponent(name)}.gitignore`)).text()
  // Some are links to another one: all that Fortran holds is "C++.gitignore".
  const other = text.match(/^(\S+)\.gitignore\s*$/)?.[1]
  return other ? load(other) : text
}

async function copy(items) {
  const files = await Promise.all(items.map((i) => load(i.title)))
  return { copy: files.map((text, i) => `### ${items[i].title} ###\n${text.trim()}\n`).join('\n'), toast: `.gitignore for ${items.map((i) => i.title).join(', ')} copied` }
}

export default {
  id: 'gitignore-templates',
  title: '.gitignore Templates',
  about: 'Copy a .gitignore from GitHub’s collection, or join several into one.',
  icon: 'git',
  tags: ['Developer'],
  items: [
    {
      title: 'Create .gitignore',
      keywords: ['git', 'ignore', 'template', 'node', 'python', 'java', 'macos'],
      run: async () => ({
        title: '.gitignore Templates',
        placeholder: 'Language, framework or system',
        multi: true,
        split: true,
        list: [...(await (await get('https://api.github.com/gitignore/templates')).json()), ...GLOBAL].map((title) => ({
          title,
          icon: 'file',
          detail: async () => `~~~~\n${await load(title)}\n~~~~`,
        })),
        actions: [{ title: 'Copy .gitignore', icon: 'copy', run: (_, item) => copy([item]), many: copy }],
      }),
    },
  ],
}

export const demo = 'gitignore'
export const live = ['https://api.github.com/gitignore/templates', RAW + 'Node.gitignore']

const mock = { 'https://api.github.com/gitignore/templates': ['C++', 'Fortran', 'Node'], [RAW + 'Fortran.gitignore']: 'C++.gitignore', [RAW + 'Node.gitignore']: 'node_modules/\n', [RAW + 'C%2B%2B.gitignore']: '*.o\n', [RAW + 'Global/macOS.gitignore']: '.DS_Store\n' }
export const tests = [
  { mock, item: 0, rows: 9, select: 'Node', shows: 'node_modules/', then: { enter: true, copies: '### Node ###\nnode_modules/\n', shows: '.gitignore for Node copied' } },
  { mock, item: 0, mark: ['C++', 'macOS'], action: 'Copy', copies: '### C++ ###\n*.o\n\n### macOS ###\n.DS_Store\n' },
  { name: 'follows a link to another template', mock, item: 0, select: 'Fortran', shows: '*.o', then: { enter: true, copies: '### Fortran ###\n*.o\n' } },
  { mock: { 'https:': 403 }, item: 0, fails: '60 requests an hour' },
  { mock: { 'https:': 500 }, item: 0, fails: 'GitHub is not answering' },
  {
    mock: { 'https://api.github.com/gitignore/templates': ['Node', 'Python', 'Rails', 'Rust', 'Swift', 'Unity'], [RAW + 'Node.gitignore']: '# Logs\nlogs\n*.log\nnpm-debug.log*\n\n# Dependency directories\nnode_modules/\n\n# Output of npm pack\n*.tgz\n\n# dotenv environment variable files\n.env\n.env.*\n!.env.example\n' },
    item: 0, rows: 12, shows: ['Python', 'node_modules/', '!.env.example'], then: { enter: true, preview: true, copies: /^### Node ###\n# Logs\n/ },
  },
]
