const TOOLS = { pip: 'pip install', uv: 'uv add', poetry: 'poetry add', pipx: 'pipx install' }

export default {
  id: 'pypi-package',
  title: 'PyPI Packages',
  about: 'Look up a Python package: version, license, links and install command.',
  icon: 'package',
  tags: ['Live'],
  prefs: [{ name: 'tool', label: 'Package manager', type: 'select', value: 'pip', options: Object.keys(TOOLS) }],
  items: [
    {
      title: 'Look Up Python Package',
      keywords: ['pypi', 'pip', 'uv', 'library'],
      args: [{ name: 'name', placeholder: 'Exact name, such as requests' }],
      async run({ args, prefs, signal }) {
        const res = await fetch(`https://pypi.org/pypi/${encodeURIComponent(args.name.trim())}/json`, { signal })
        if (res.status === 404) throw new Error(`PyPI has no package called ${args.name}`)
        if (!res.ok) throw new Error('PyPI is not answering. Try again in a minute.')
        const { info, urls } = await res.json()
        const copy = `${TOOLS[prefs.tool]} ${info.name}`
        // Extras are optional, so they don't count as dependencies.
        const needs = (info.requires_dist ?? []).filter((d) => !/;.*\bextra\b/.test(d))
        const meta = {
          Version: info.version,
          Released: urls[0] && new Date(urls[0].upload_time_iso_8601).toLocaleDateString(undefined, { dateStyle: 'long' }),
          Python: info.requires_python,
          License: info.license_expression || info.license?.split('\n')[0].slice(0, 60),
        }
        return {
          title: info.name,
          detail: `# ${info.name}\n\n${info.summary ?? ''}\n\n\`\`\`sh\n${copy}\n\`\`\`\n\n${Object.entries(info.project_urls ?? {}).map(([k, v]) => `- [${k}](${v})`).join('\n')}\n\n${needs.length ? `**Needs** ${needs.map((d) => `\`${d}\``).join(', ')}` : 'No dependencies.'}`,
          meta: Object.entries(meta).filter((m) => m[1]).map(([label, value]) => ({ label, value })),
          copy,
          actions: [{ title: 'Open on PyPI', icon: 'external', run: (ctx) => ctx.go(info.package_url) }],
        }
      },
    },
  ],
}

export const demo = 'python package'
export const live = 'https://pypi.org/pypi/requests/json'

const info = {
  name: 'requests', summary: 'Python HTTP for Humans.', version: '2.34.2', requires_python: '>=3.10', license: 'Apache-2.0', license_expression: null, package_url: 'https://pypi.org/project/requests/',
  project_urls: { Source: 'https://github.com/psf/requests' }, requires_dist: ['idna<4,>=2.5', 'PySocks!=1.5.7; extra == "socks"'],
}
const mock = {
  'https://pypi.org/pypi/requests/json': { info, urls: [{ upload_time_iso_8601: '2026-05-14T10:00:00Z' }] },
  'https://pypi.org/pypi/tiny/json': { info: { name: 'tiny', version: '0.1', summary: null, project_urls: null, requires_dist: null, license: 'MIT License\n\nCopyright' }, urls: [] },
  'https://pypi.org/pypi/nope/json': 404,
}
export const tests = [
  { mock, item: 0, args: { name: ' requests ' }, shows: ['Python HTTP for Humans.', '[Source](https://github.com/psf/requests)', '**Needs** `idna<4,>=2.5`', '>=3.10', 'May 14, 2026', 'Apache-2.0'], hides: 'PySocks', then: { enter: true, copies: 'pip install requests' } },
  { mock, prefs: { tool: 'uv' }, item: 0, args: { name: 'tiny' }, shows: ['uv add tiny', 'No dependencies.', 'MIT License'], hides: ['Copyright', 'Released'] },
  { mock, item: 0, args: { name: 'requests' }, action: 'Open on PyPI', opens: 'https://pypi.org/project/requests/' },
  { mock, item: 0, args: { name: 'nope' }, fails: 'no package called nope' },
  { mock: { 'https:': 503 }, item: 0, args: { name: 'x' }, fails: 'PyPI is not answering' },
]
