const get = (name) => document.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.content.trim() || ''
const plain = (text) => text.replace(/[\\`*_[\]<>#|]/g, '\\$&')

function card() {
  const image = get('og:image') || get('twitter:image')
  const title = get('og:title') || document.title || 'No title'
  const about = get('og:description') || get('description')
  const problems = [
    !image && 'No og:image, so most apps show a bare link. Use 1200 × 630 px.',
    image && !/^https?:/.test(image) && 'og:image must be a full address that starts with the protocol.',
    !get('og:title') && 'No og:title. Apps fall back to the page title.',
    !get('og:description') && `No og:description. ${about ? 'Some apps fall back to the meta description.' : 'There is no meta description either.'}`,
    !get('og:url') && 'No og:url. Links with tracking codes count as different pages.',
    image && get('twitter:card') !== 'summary_large_image' && 'No twitter:card with summary_large_image, so X shows a small picture.',
    image && !get('og:image:alt') && 'No og:image:alt to describe the picture.',
  ].filter(Boolean)
  return [
    image && `![](${new URL(image, location.href).href.replace(/[()]/g, (c) => (c === '(' ? '%28' : '%29'))})`,
    `${plain(get('og:site_name') || location.host)}\n\n## ${plain(title)}\n\n${plain(about)}`,
    '---',
    problems.length ? '**To improve**\n\n' + problems.map((p) => '- ' + p).join('\n') : 'All important tags are set.',
  ]
    .filter(Boolean)
    .join('\n\n')
}

const tags = () =>
  [...document.querySelectorAll('meta[property^="og:"], meta[property^="article:"], meta[name^="twitter:"]')].map((el) => `<meta ${el.hasAttribute('property') ? 'property' : 'name'}="${el.getAttribute('property') ?? el.name}" content="${el.content.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">`).join('\n')

export default {
  id: 'page-social-preview',
  title: 'Social Preview',
  about: 'See how a link to this page looks in chats and social apps, and what is missing.',
  icon: 'share',
  tags: ['Page'],
  items: [
    {
      title: 'Preview Link Card',
      keywords: ['open graph', 'og image', 'twitter card', 'social', 'facebook', 'linkedin', 'slack', 'seo', 'unfurl'],
      run: () => ({
        title: 'Social Preview',
        detail: card(),
        copy: tags() || 'This page has no Open Graph tags',
        actions: [{ title: 'Copy Tags', icon: 'code', run: () => (tags() ? { copy: tags() } : { toast: 'This page has no Open Graph tags' }) }],
      }),
    },
  ],
}

export const demo = 'preview link card'

const head = (inner) => `<html><head><title>Page title</title>${inner}</head><body></body></html>`
const html = /* @__PURE__ */ head(`<meta property="og:title" content="Big *news*"><meta property="og:description" content="Read &quot;it&quot;"><meta property="og:image" content="/card_(1).png"><meta name="twitter:card" content="summary">`)
export const tests = [
  {
    html,
    item: 0,
    shows: ['![](https://site.example/card_%281%29.png)', 'site.example\n\n## Big \\*news\\*\n\nRead "it"', 'must be a full address', 'No og:url', 'X shows a small picture'],
    hides: ['No og:title', 'No og:description'],
    then: { action: 'Copy Tags', copies: /^<meta property="og:title" content="Big \*news\*">\n.*Read &quot;it&quot;">\n.*\n<meta name="twitter:card" content="summary">$/ },
  },
  { html: /* @__PURE__ */ head(''), item: 0, shows: ['## Page title', 'No og:image', 'no meta description either'], then: { action: 'Copy Tags', shows: 'no Open Graph tags' } },
  {
    html: /* @__PURE__ */ head('<meta property="og:title" content="T"><meta property="og:description" content="D"><meta property="og:image" content="https://cdn.example/c.png"><meta property="og:image:alt" content="A"><meta property="og:url" content="https://site.example/"><meta name="twitter:card" content="summary_large_image">'),
    item: 0,
    shows: 'All important tags are set',
  },
  {
    html: /* @__PURE__ */ head('<meta property="og:site_name" content="The Plant Guide"><meta property="og:title" content="How to Repot a Monstera"><meta property="og:description" content="Five steps, the right soil and the best time of year."><meta property="og:image" content="https://cdn.example/monstera.jpg"><meta property="og:url" content="https://site.example/monstera">'),
    item: 0,
    shows: ['The Plant Guide', 'X shows a small picture', 'No og:image:alt'],
    then: { action: 'Copy Tags', copies: /^<meta property="og:site_name" content="The Plant Guide">/, preview: true },
  },
]
