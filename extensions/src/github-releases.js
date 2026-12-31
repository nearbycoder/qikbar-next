const day = (date) => new Date(date).toLocaleDateString(undefined, { dateStyle: 'medium' })
/** Release notes without pictures, comments and layout tags, which the side pane doesn't show. */
const clean = (text) => text.replace(/<!--[^]*?-->|!\[.*?\]\(.*?\)|<\/?(img|p|br|div|details|summary|picture|source|a|h\d)\b.*?>/gi, '')

export default {
  id: 'github-releases',
  title: 'GitHub Releases',
  about: 'Read the release notes of a public GitHub repository and download files.',
  icon: 'rocket',
  tags: ['Live'],
  items: [
    {
      title: 'Show GitHub Releases',
      keywords: ['changelog', 'version', 'notes', 'latest', 'download'],
      args: [{ name: 'repo', placeholder: 'Repository, such as preactjs/preact' }],
      run({ args }) {
        const [owner, name] = args.repo.trim().replace(/^.*github\.com\/|\.git$/g, '').split('/')
        if (!name) throw new Error('Enter the owner and the name, such as preactjs/preact')
        const repo = `${owner}/${name}`
        return {
          title: `Releases of ${repo}`,
          placeholder: 'Filter by version',
          empty: 'This repository has no releases that match',
          split: true,
          filter: true,
          async list(_, { signal }) {
            const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=30`, { signal })
            if (res.status === 404) throw new Error(`GitHub has no public repository ${repo}`)
            if (!res.ok) throw new Error('GitHub is not answering. It allows 60 requests an hour.')
            return (await res.json()).map((r) => ({
              id: String(r.id),
              title: r.name || r.tag_name,
              subtitle: r.prerelease ? 'Pre-release' : undefined,
              icon: 'tag',
              hint: day(r.published_at),
              href: r.html_url,
              detail: `# ${r.name || r.tag_name}\n\n${r.tag_name}, ${day(r.published_at)}\n\n${clean(r.body || 'No release notes.')}`,
              actions: [
                { title: 'Copy Tag', icon: 'copy', run: () => ({ copy: r.tag_name }) },
                ...r.assets.slice(0, 20).map((a) => ({
                  title: `Download ${a.name} (${(a.size / 1e6).toFixed(1)} MB)`,
                  icon: 'download',
                  run: (ctx) => ctx.go(a.browser_download_url),
                })),
              ],
            }))
          },
        }
      },
    },
  ],
}

export const demo = 'github releases'
export const live = 'https://api.github.com/repos/preactjs/preact/releases?per_page=1'

const release = {
  id: 1, tag_name: 'v2.1.0', name: 'Two point one', prerelease: false, published_at: '2026-12-05T04:49:52Z', html_url: 'https://github.com/a/b/releases/tag/v2.1.0',
  body: '## Fixes\n\n<!-- hidden -->!' + '[shot](/shot.png)<p align="center">Faster `Map<K, V>`</p>', assets: [{ name: 'app.zip', size: 2500000, browser_download_url: 'https://github.com/a/b/releases/download/v2.1.0/app.zip' }],
}
const mock = {
  'https://api.github.com/repos/a/b/releases?per_page=30': [release, { ...release, id: 2, tag_name: 'v2.0.0', name: '', prerelease: true, body: null, assets: [] }],
  'https://api.github.com/repos/lantern-docs/lantern/': [
    ['v3.2.0', '2026-01-13', 'Lantern 3.2', '## New\n\n- Dark mode follows the system\n- `lantern build` is twice as fast\n\n## Fixed\n\n- Links with spaces open again'],
    ['v3.2.0-beta.1', '2025-12-18', 'Lantern 3.2 Beta', 'Try dark mode early.'],
    ['v3.1.4', '2025-11-27', 'Lantern 3.1.4', 'Fixes a crash on start.'],
    ['v3.1.3', '2025-11-06', 'Lantern 3.1.3', 'Smaller downloads.'],
  ].map(([tag, day, name, body], id) => ({ ...release, id, tag_name: tag, name, body, prerelease: tag.includes('beta'), published_at: day + 'T10:00:00Z', html_url: 'https://github.com/lantern-docs/lantern/releases/tag/' + tag })),
  'https://api.github.com/repos/no/repo/': 404,
}
export const tests = [
  { mock, item: 0, args: { repo: 'lantern-docs/lantern' }, preview: true, rows: 4, first: 'Lantern 3.2', shows: ['Jan 13, 2026', 'Pre-release', 'Dark mode follows the system'] },
  { mock, item: 0, args: { repo: 'a/b' }, rows: 2, first: 'Two point one', shows: ['Dec 5, 2026', '## Fixes\n\nFaster `Map<K, V>`'], hides: ['hidden', 'shot.png', 'center'], then: { pick: 0, opens: release.html_url } },
  { mock, item: 0, args: { repo: 'github.com/a/b/issues' }, select: 'v2.0.0', shows: ['Pre-release', 'No release notes.'], then: { action: 'Copy Tag', copies: 'v2.0.0' } },
  { mock, item: 0, args: { repo: 'a/b' }, action: 'Download app.zip (2.5 MB)', opens: /app\.zip$/ },
  { mock, item: 0, args: { repo: 'no/repo' }, fails: 'no public repository no/repo' },
  { mock: { 'https:': 403 }, item: 0, args: { repo: 'a/b' }, fails: '60 requests an hour' },
  { item: 0, args: { repo: 'react' }, fails: 'owner and the name' },
]
