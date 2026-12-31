const DAYS = { 'Last 7 days': 7, 'Last 24 hours': 1, 'Last 30 days': 30, 'Last 12 months': 365 }

export default {
  id: 'github-trending',
  title: 'GitHub Trending',
  about: 'New GitHub repositories that got the most stars, by age and language.',
  icon: 'star',
  tags: ['Live'],
  items: [
    {
      title: 'Show New Popular Repositories',
      keywords: ['trending', 'open source'],
      args: [
        { name: 'since', options: Object.keys(DAYS), optional: true },
        { name: 'language', placeholder: 'Language (any)', optional: true },
      ],
      run({ args }) {
        const { language } = args
        return {
          title: `${args.since}${language && `, ${language}`}`,
          placeholder: 'Filter by name or topic',
          empty: 'No repositories found. Check the spelling',
          filter: true,
          async list(_, { signal }) {
            const from = new Date(Date.now() - DAYS[args.since] * 864e5).toISOString().slice(0, 10)
            const q = `created:>=${from}${language && ` language:"${language}"`}`
            const res = await fetch(`https://api.github.com/search/repositories?per_page=50&sort=stars&q=${encodeURIComponent(q)}`, { signal })
            // GitHub refuses a search for a language it doesn't know.
            if (res.status === 422) return []
            if (!res.ok) throw new Error('GitHub is not answering. It allows 10 searches a minute.')
            return (await res.json()).items.map((r) => ({
              title: r.full_name,
              subtitle: [r.language, r.description].filter(Boolean).join(', '),
              icon: r.owner.avatar_url,
              keywords: r.topics,
              hint: `★ ${r.stargazers_count.toLocaleString()}`,
              href: r.html_url,
              actions: [{ title: 'Copy Clone Command', icon: 'copy', run: () => ({ copy: 'git clone ' + r.clone_url }) }],
            }))
          },
        }
      },
    },
  ],
}

export const demo = 'github trending'
export const live = 'https://api.github.com/search/repositories?per_page=1&sort=stars&q=created%3A%3E%3D2026-12-24'
export const net = ['avatars.githubusercontent.com']

const repo = (full_name, stars, more) => ({
  full_name, stargazers_count: stars, language: 'Zig', description: 'Fast', topics: ['compiler'], html_url: 'https://github.com/' + full_name, clone_url: `https://github.com/${full_name}.git`,
  owner: { avatar_url: 'https://avatars.githubusercontent.com/u/1' }, ...more,
})
const url = (q) => `https://api.github.com/search/repositories?per_page=50&sort=stars&q=${encodeURIComponent(q)}`
const mock = {
  [url('created:>=2026-01-08 language:"zig"')]: { items: [repo('a/fast', 1500)] },
  [url('created:>=2026-01-08 language:"zug"')]: 422,
  [url('created:>=2026-01-08')]: { items: [repo('a/fast', 1500), repo('b/ui', 900, { language: null, description: null, topics: [] })] },
  [url('created:>=2025-12-16')]: 500,
}
export const tests = [
  { mock, item: 0, rows: 2, first: 'a/fast', shows: ['Zig, Fast', '★ 1,500'], then: [{ type: 'compiler', rows: 1 }, { pick: 0, opens: 'https://github.com/a/fast' }] },
  { mock, item: 0, args: { language: 'zig' }, rows: 1, shows: 'Last 7 days, zig', then: { action: 'Clone', copies: 'git clone https://github.com/a/fast.git' } },
  { mock, item: 0, args: { language: 'zug' }, rows: 0, shows: 'Check the spelling' },
  { mock, item: 0, args: { since: 'Last 30 days' }, fails: 'GitHub is not answering' },
  {
    mock: {
      [url('created:>=2026-01-08')]: {
        items: [
          repo('tidewater-dev/pocket-search', 4812, { language: 'Rust', description: 'A search engine for your documents in a single file' }),
          repo('papertrail-kit/receipts', 3270, { language: 'TypeScript', description: 'Scan, sort and export receipts on your own server' }),
          repo('plainforms/plainforms', 2145, { language: 'JavaScript', description: 'Accessible forms without a framework' }),
          repo('slowmaps/slowmaps', 1690, { language: 'Python', description: 'Walking maps for any city, made for printing' }),
          repo('quietterm/quietterm', 1204, { language: 'Go', description: 'A terminal that shows less' }),
        ],
      },
    },
    item: 0,
    rows: 5,
    shows: ['★ 4,812', 'TypeScript, Scan'],
    preview: true,
  },
]
