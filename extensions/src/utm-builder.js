const FIELDS = [
  ['source', 'Source', 'newsletter, google, linkedin', 'Where the visitors come from.'],
  ['medium', 'Medium', 'email, cpc, social', 'The kind of link.'],
  ['campaign', 'Campaign', 'spring-sale', 'Capitals count: Sale and sale are two campaigns in reports.'],
  ['term', 'Term', 'running shoes', 'The keyword of a paid search.'],
  ['content', 'Content', 'top-banner', 'Tells two links to the same page apart.'],
]

export default {
  id: 'utm-builder',
  title: 'UTM Link Builder',
  about: 'Add campaign tags to a link, so analytics knows where visitors come from.',
  icon: 'tag',
  tags: ['Data'],
  items: [
    {
      title: 'Build UTM Link',
      keywords: ['campaign', 'tracking', 'analytics', 'marketing', 'utm_source', 'url'],
      run: ({ store }) => ({
        title: 'UTM Link',
        button: 'Copy Link',
        form: [
          { name: 'url', label: 'Link', type: 'url', value: location.href, check: (v) => (/^https?:/i.test(v) ? '' : 'Start the link with https://') },
          ...FIELDS.map(([name, label, placeholder, help], i) => ({ name, label, placeholder, help, optional: i > 2, value: i < 3 ? (store.get('last')?.[name] ?? '') : '' })),
        ],
        submit(values) {
          const url = new URL(values.url)
          for (const [name] of FIELDS) {
            const value = values[name].trim()
            if (value) url.searchParams.set('utm_' + name, value)
            else url.searchParams.delete('utm_' + name)
          }
          const { source, medium, campaign } = values
          store.set('last', { source, medium, campaign })
          return { copy: url.href, toast: 'Link with UTM tags copied' }
        },
      }),
    },
  ],
}

export const demo = 'utm link'
export const tests = [
  { url: 'https://shop.example/running-shoes', item: 0, submit: { source: 'newsletter', medium: 'email', campaign: 'spring-sale', term: 'running shoes' }, preview: true, copies: 'https://shop.example/running-shoes?utm_source=newsletter&utm_medium=email&utm_campaign=spring-sale&utm_term=running+shoes' },
  {
    item: 0,
    shows: 'https://site.example/page',
    then: [
      { submit: { url: 'https://shop.example/a?x=1&utm_term=old#top', source: 'news letter', medium: ' email ', campaign: 'spring' }, copies: 'https://shop.example/a?x=1&utm_source=news+letter&utm_medium=email&utm_campaign=spring#top', stores: { last: { medium: ' email ' } } },
      { item: 0, shows: ['news letter', 'spring'] },
    ],
  },
  { item: 0, submit: { source: 'a', medium: 'b', campaign: 'c', content: 'd' }, copies: 'https://site.example/page?utm_source=a&utm_medium=b&utm_campaign=c&utm_content=d' },
  { item: 0, submit: { url: 'mailto:x@y.example', source: 'a', medium: 'b', campaign: 'c' }, shows: 'Start the link with https://' },
  { item: 0, submit: { medium: 'b', campaign: 'c' }, shows: 'Source: Required' },
]
