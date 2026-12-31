// Crawlers known to collect training data. Search crawlers such as Googlebot are not here.
const AI = 'GPTBot ClaudeBot Google-Extended Applebot-Extended CCBot meta-externalagent Bytespider Amazonbot'.split(' ')
const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean)

function build({ rule, paths, ai, sitemap }) {
  const closed = rule !== 'All pages'
  const groups = [`User-agent: *\n${closed ? 'Disallow: /' : lines(paths).map((p) => `Disallow: ${p}`).join('\n') || 'Disallow:'}`]
  if (ai && !closed) groups.push(AI.map((b) => `User-agent: ${b}\n`).join('') + 'Disallow: /')
  if (sitemap) groups.push(`Sitemap: ${sitemap}`)
  return groups.join('\n\n') + '\n'
}

export default {
  id: 'robots-txt-generator',
  title: 'robots.txt Generator',
  about: 'Write a robots.txt that says what search engines and AI crawlers may read.',
  icon: 'robot',
  tags: ['Developer'],
  items: [
    {
      title: 'Generate robots.txt',
      keywords: ['crawler', 'seo', 'disallow', 'sitemap', 'gptbot', 'ai'],
      run: () => ({
        title: 'robots.txt',
        button: 'Generate',
        form: [
          { name: 'rule', label: 'Crawlers may read', type: 'select', value: 'All pages', options: ['All pages', 'Nothing'] },
          { name: 'paths', label: 'Except these paths', type: 'textarea', placeholder: '/admin/\n/search', help: 'One per line. * matches anything.', optional: true, check: (v) => (lines(v).every((l) => /^[/*]\S*$/.test(l)) ? '' : 'Start each path with / and leave out spaces') },
          { name: 'ai', label: 'Keep AI training crawlers out', type: 'checkbox' },
          { name: 'sitemap', label: 'Sitemap', type: 'url', placeholder: 'https://example.com/sitemap.xml', optional: true },
        ],
        submit(values) {
          const copy = build(values)
          return {
            title: 'Result',
            detail: '```\n' + copy + '```\n\nPut it at the top level of the site, as `/robots.txt`. It is a request, not a lock: protect private pages with a login. A blocked page can still be listed in search if others link to it.',
            copy,
            actions: [
              {
                title: 'Download File',
                icon: 'download',
                run() {
                  Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([copy], { type: 'text/plain' })), download: 'robots.txt' }).click()
                  return { toast: 'Saved robots.txt' }
                },
              },
            ],
          }
        },
      }),
    },
  ],
}

export const demo = 'generate robots.txt'
export const tests = [
  { item: 0, then: [{ submit: {}, shows: 'not a lock' }, { enter: true, copies: 'User-agent: *\nDisallow:\n' }] },
  {
    item: 0,
    then: [
      { submit: { paths: '/admin/\n\n /*?sort= ', ai: true, sitemap: 'https://a.example/sitemap.xml' } },
      { action: 'Download', downloads: { name: 'robots.txt', text: /^User-agent: \*\nDisallow: \/admin\/\nDisallow: \/\*\?sort=\n\nUser-agent: GPTBot\n(User-agent: \S+\n){7}Disallow: \/\n\nSitemap: https:\/\/a\.example\/sitemap\.xml\n$/ }, shows: 'Saved robots.txt' },
    ],
  },
  { item: 0, then: [{ submit: { rule: 'Nothing', paths: '/x', ai: true } }, { enter: true, copies: 'User-agent: *\nDisallow: /\n' }] },
  { item: 0, then: { submit: { paths: 'admin' }, shows: 'Start each path with /' } },
]
