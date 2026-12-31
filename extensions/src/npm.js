const TOOLS = { npm: 'npm install', pnpm: 'pnpm add', yarn: 'yarn add', bun: 'bun add' }

export default {
  id: 'npm',
  title: 'npm Packages',
  about: 'Search npm and copy the install command for your package manager.',
  icon: 'package',
  tags: ['Developer'],
  prefs: [{ name: 'tool', label: 'Package manager', type: 'select', value: 'npm', options: Object.keys(TOOLS) }],
  items: [
    {
      title: 'Search npm',
      keywords: ['node', 'library', 'install', 'javascript'],
      run: ({ prefs }) => ({
        title: 'npm',
        placeholder: 'Package name or keyword',
        empty: 'Type a package name',
        split: true,
        wait: 200,
        async list(query, { signal }) {
          if (!query.trim()) return []
          const res = await fetch(`https://registry.npmjs.org/-/v1/search?size=20&text=${encodeURIComponent(query)}`, { signal })
          if (!res.ok) throw new Error('npm is not answering. Try again in a minute.')
          return (await res.json()).objects.map(({ package: p, downloads }) => {
            // Anyone can publish a description, so a picture in it is not loaded.
            const install = (tool) => `${TOOLS[tool]} ${p.name}`
            const weekly = downloads?.weekly
            const { npm, homepage, repository } = p.links
            const repo = repository?.replace(/^git\+|\.git$/g, '')
            const facts = [
              ['Version', p.version],
              ['Published', new Date(p.date).toLocaleDateString()],
              ['License', p.license],
              ['Weekly downloads', weekly?.toLocaleString()],
              ['Homepage', homepage],
            ]
            return {
              title: p.name,
              subtitle: p.description,
              icon: 'package',
              hint: weekly && weekly.toLocaleString(undefined, { notation: 'compact' }),
              detail: `# ${p.name}\n\n${(p.description ?? '').replaceAll('![', '[')}\n\n\`\`\`sh\n${install(prefs.tool)}\n\`\`\`\n\n${facts.filter((f) => f[1]).map(([k, v]) => `- **${k}:** ${v}`).join('\n')}`,
              copy: install(prefs.tool),
              actions: [
                { title: 'Open on npm', icon: 'external', run: (ctx) => ctx.go(npm) },
                ...(/^https:/.test(repo) ? [{ title: 'Open Repository', icon: 'git', run: (ctx) => ctx.go(repo) }] : []),
                ...Object.keys(TOOLS).filter((t) => t !== prefs.tool).map((t) => ({ title: `Copy ${t} Command`, icon: 'copy', run: () => ({ copy: install(t) }) })),
              ],
            }
          })
        },
      }),
    },
  ],
}

export const demo = 'search npm'
export const live = 'https://registry.npmjs.org/-/v1/search?size=1&text=react'

const mock = {
  'https://registry.npmjs.org/-/v1/search?size=20&text=react': {
    objects: [
      { downloads: { weekly: 279727122 }, package: { name: 'react', version: '19.3.1', description: 'A library for user interfaces.', license: 'MIT', date: '2026-10-14T16:47:15Z', links: { npm: 'https://www.npmjs.com/package/react', homepage: 'https://react.dev/', repository: 'git+https://github.com/react/react.git' } } },
      { package: { name: '@x/react', version: '1.0.0', description: 'See ![x](https://t.example/x.png)', date: '2026-10-14T16:47:15Z', links: { npm: 'https://www.npmjs.com/package/@x/react' } } },
    ],
  },
}
export const tests = [
  {
    mock: {
      'https://registry.npmjs.org/': {
        objects: [
          { downloads: { weekly: 38000000 }, package: { name: 'date-fns', version: '4.1.0', description: 'Modern JavaScript date utility library', license: 'MIT', date: '2024-09-17T12:00:00Z', links: { homepage: 'https://date-fns.org' } } },
          { downloads: { weekly: 32000000 }, package: { name: 'dayjs', version: '1.11.19', description: '2KB immutable date time library alternative to Moment.js with the same modern API', license: 'MIT', date: '2025-10-31T12:00:00Z', links: { homepage: 'https://day.js.org' } } },
          { downloads: { weekly: 16000000 }, package: { name: 'luxon', version: '3.7.2', description: 'Immutable date wrapper', license: 'MIT', date: '2025-09-05T12:00:00Z', links: { homepage: 'https://moment.github.io/luxon' } } },
          { downloads: { weekly: 24000000 }, package: { name: 'moment', version: '2.30.1', description: 'Parse, validate, manipulate, and display dates', license: 'MIT', date: '2023-12-27T12:00:00Z', links: { homepage: 'https://momentjs.com' } } },
        ],
      },
    },
    item: 0,
    type: 'date',
    rows: 4,
    shows: ['npm install date-fns', '38,000,000'],
    preview: true,
  },
  { item: 0, rows: 0, shows: 'Type a package name' },
  { mock, item: 0, type: 'react', rows: 2, shows: ['280M', 'npm install react', '**Published:** 10/14/2026', '279,727,122'], then: { pick: 'react', copies: 'npm install react' } },
  { mock, prefs: { tool: 'bun' }, item: 0, type: 'react', pick: '@x/react', copies: 'bun add @x/react' },
  { mock, item: 0, type: 'react', select: '@x/react', check: ({ rows }) => rows[1].detail.includes('[x](') && !rows[1].detail.includes('![') },
  { mock, item: 0, type: 'react', action: 'Open Repository', opens: 'https://github.com/react/react' },
  { mock: { 'https:': 500 }, item: 0, type: 'react', fails: 'npm is not answering' },
]
