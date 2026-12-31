const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`).replace(/\s+/g, ' ').trim()
const web = (v) => (!v || /^https:\/\/./.test(v) ? '' : 'Start with https://')

function tags({ title, description, url, image, alt, site, twitter, article }) {
  const og = { 'og:type': article ? 'article' : 'website', 'og:title': title, 'og:description': description, 'og:url': url, 'og:site_name': site, 'og:image': image, 'og:image:alt': image && alt }
  const x = { 'twitter:card': image ? 'summary_large_image' : 'summary', 'twitter:site': twitter && '@' + twitter.trim().replace(/\/$/, '').replace(/^@|.*\//g, '') }
  const meta = (kind, all) => Object.entries(all).flatMap(([k, v]) => (v ? [`<meta ${kind}="${k}" content="${escape(v)}">`] : []))
  return [`<title>${escape(title)}</title>`, ...meta('name', { description }), ...(url ? [`<link rel="canonical" href="${escape(url)}">`] : []), ...meta('property', og), ...meta('name', x)].join('\n')
}

export default {
  id: 'meta-tags-generator',
  title: 'Meta Tag Generator',
  about: 'Write title, description, Open Graph and X tags for a page.',
  icon: 'code',
  tags: ['Developer'],
  items: [
    {
      title: 'Generate Meta Tags',
      keywords: ['seo', 'open graph', 'og', 'twitter card', 'social preview', 'description', 'html'],
      run: () => ({
        title: 'Meta Tags',
        button: 'Generate Tags',
        form: [
          { name: 'title', label: 'Title', help: 'Search results cut titles at about 60 characters.' },
          { name: 'description', label: 'Description', type: 'textarea', help: 'About 155 characters are shown.' },
          { name: 'url', label: 'Page address', type: 'url', placeholder: 'https://example.com/page', optional: true, check: web },
          { name: 'image', label: 'Image address', type: 'url', placeholder: 'https://example.com/share.png', help: '1200 × 630 pixels fit everywhere.', optional: true, check: web },
          { name: 'alt', label: 'What the image shows', optional: true },
          { name: 'site', label: 'Site name', optional: true },
          { name: 'twitter', label: 'X account', placeholder: '@example', optional: true },
          { name: 'article', label: 'This page is an article', type: 'checkbox' },
        ],
        submit(values) {
          const copy = tags(values)
          const long = Object.entries({ title: 60, description: 155 }).filter(([k, max]) => values[k].length > max)
          return { title: 'Result', copy, detail: '```html\n' + copy + '\n```\n\n' + long.map(([k, max]) => `The ${k} has ${values[k].length} characters. Search results may cut it at about ${max}.`).join('\n\n') }
        },
      }),
    },
  ],
}

export const demo = 'meta tags'
export const tests = [
  { item: 0, then: [{ submit: { title: 'Green Tea Guide', description: 'How to brew green tea at home, step by step.', url: 'https://tea.example/green', image: 'https://tea.example/green.jpg' } }, { enter: true, copies: /^<title>Green Tea Guide<\/title>/, preview: true }] },
  {
    item: 0,
    then: [
      { submit: { title: 'Tea & Toast', description: 'Say "hi"\nto tea.', url: 'https://tea.example/', image: 'https://tea.example/a.png', alt: 'A cup', twitter: 'https://x.com/tea/' }, hides: 'may cut' },
      {
        enter: true,
        copies: `<title>Tea &#38; Toast</title>
<meta name="description" content="Say &#34;hi&#34; to tea.">
<link rel="canonical" href="https://tea.example/">
<meta property="og:type" content="website">
<meta property="og:title" content="Tea &#38; Toast">
<meta property="og:description" content="Say &#34;hi&#34; to tea.">
<meta property="og:url" content="https://tea.example/">
<meta property="og:image" content="https://tea.example/a.png">
<meta property="og:image:alt" content="A cup">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@tea">`,
      },
    ],
  },
  { item: 0, then: { submit: { title: 'Everything about brewing a decent cup of tea in a small kitchen', description: 'Short', article: true }, shows: ['The title has 63 characters', 'content="article"', 'content="summary"'], hides: ['canonical', 'og:image', 'twitter:site', 'The description has'] } },
  { item: 0, then: { submit: { title: 'a', description: 'b', image: 'http://x.example/a.png' }, shows: 'Start with https://' } },
]
