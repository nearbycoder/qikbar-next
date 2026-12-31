// Label=property. "?" is optional, "[]" one per line. Properties with a dot are in an object of their own.
const TYPES = `Article|Headline=headline,Author=author.name,Published=datePublished,Changed=dateModified?,Image address=image?
Product|Name=name,Description=description?,Image address=image?,Brand=brand.name?,Price=offers.price,Currency=offers.priceCurrency
FAQPage|Questions with the answer on the next line=faq[]
BreadcrumbList|Name and address of each page=trail[]
Organization|Name=name,Site address=url,Logo address=logo?,Profiles on other sites=sameAs[]?
LocalBusiness|Name=name,Phone=telephone?,Site address=url?,Street=address.streetAddress,City=address.addressLocality,Postal code=address.postalCode?,Country=address.addressCountry,Image address=image?
Event|Name=name,Starts=startDate,Ends=endDate?,Venue=location.name,Address=location.address,Image address=image?,Ticket page=offers.url?
Recipe|Name=name,Image address=image,Ingredients=recipeIngredient[],Steps=recipeInstructions[],Servings=recipeYield?
Person|Name=name,Job title=jobTitle?,Site address=url?,Profiles on other sites=sameAs[]?
WebSite|Name=name,Site address=url`
const PARTS = { author: 'Person', brand: 'Brand', offers: 'Offer', address: 'PostalAddress', location: 'Place' }
const HINTS = { datePublished: '2026-01-31', dateModified: '2026-01-31', startDate: '2026-05-01T19:30', endDate: '2026-05-01T22:00', priceCurrency: 'USD', price: '19.99', addressCountry: 'US', faq: 'Do you ship abroad?\nYes, to all of Europe.', trail: 'Home https://example.com/\nBooks https://example.com/books' }
const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean)

function build(type, fields, values) {
  const out = { '@context': 'https://schema.org', '@type': type }
  for (const { name, type: kind } of fields) {
    const value = kind ? lines(values[name]) : values[name].trim()
    if (!value.length) continue
    if (/price$/.test(name) && !/^\d+(\.\d+)?$/.test(value)) throw new Error('Write the price as digits with a point, such as 1299.95')
    if (name === 'faq') {
      if (value.length % 2) throw new Error('Each question needs one line with its answer')
      out.mainEntity = value.flatMap((q, i) => (i % 2 ? [] : [{ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: value[i + 1] } }]))
    } else if (name === 'trail')
      out.itemListElement = value.map((line, i) => {
        const [, text, item] = line.match(/^(.+?)\s+(https?:\/\/\S+)$/) ?? []
        if (!item) throw new Error(`Write “${line}” as a name, a space and an address`)
        return { '@type': 'ListItem', position: i + 1, name: text, item }
      })
    else if (name === 'recipeInstructions') out[name] = value.map((text) => ({ '@type': 'HowToStep', text }))
    else {
      const [part, key] = name.split('.')
      if (key) (out[part] ??= { '@type': PARTS[part] })[key] = value
      else out[name] = value
    }
  }
  // "</script>" inside a text must not end the tag.
  return `<script type="application/ld+json">\n${JSON.stringify(out, null, 2).replaceAll('<', '\\u003c')}\n</script>`
}

export default {
  id: 'json-ld-generator',
  title: 'JSON-LD Generator',
  about: 'Write structured data for articles, products, events, FAQs and more.',
  icon: 'braces',
  tags: ['Developer'],
  items: [
    {
      title: 'Generate JSON-LD',
      keywords: ['schema.org', 'structured data', 'rich results', 'seo', 'faq', 'breadcrumb'],
      run: () => ({
        title: 'JSON-LD',
        placeholder: 'What is the page about?',
        list: TYPES.split('\n').map((line) => {
          const [type, spec] = line.split('|')
          const form = spec.split(',').map((f) => {
            const [, label, name, many, optional] = f.match(/^(.+)=([\w.]+)(\[])?(\?)?$/)
            return { name, label, type: many && 'textarea', optional: !!optional, placeholder: HINTS[name.split('.').pop()] ?? (/address$/.test(label) && !name.includes('.') ? 'https://' : undefined) }
          })
          return {
            title: type.replace(/\B[A-Z][a-z]/g, ' $&'),
            subtitle: form.map((f) => f.label).join(', '),
            run: () => ({
              title: type,
              form,
              button: 'Generate',
              submit(values) {
                const copy = build(type, form, values)
                return { title: type, detail: '```html\n' + copy + '\n```\n\n[Check it with Google](https://search.google.com/test/rich-results)', copy }
              },
            }),
          }
        }),
      }),
    },
  ],
}

export const demo = 'json-ld'
const data = (text, want) => {
  const got = JSON.parse(text.match(/^<script type="application\/ld\+json">\n([^]*)\n<\/script>$/)[1])
  return JSON.stringify(got) === JSON.stringify({ '@context': 'https://schema.org', ...want })
}
export const tests = [
  { item: 0, rows: 10, shows: ['Local Business', 'FAQ Page', 'Breadcrumb List'] },
  {
    item: 0,
    then: [
      { pick: 'Product' },
      { submit: { name: 'Mug </script>', 'offers.price': '9.5', 'offers.priceCurrency': 'EUR' }, hides: 'Mug </script>' },
      { enter: true, copies: (text) => data(text, { '@type': 'Product', name: 'Mug </script>', offers: { '@type': 'Offer', price: '9.5', priceCurrency: 'EUR' } }) },
    ],
  },
  { item: 0, then: [{ pick: 'FAQ' }, { submit: { faq: 'Do you ship abroad?\nYes, to most countries.\n\nCan I return an order?\nWithin 30 days, free of charge.' } }, { enter: true, copies: /"name": "Can I return an order\?",\s+"acceptedAnswer": \{\s+"@type": "Answer",\s+"text": "Within 30 days, free of charge\."/, preview: true }] },
  { item: 0, then: [{ pick: 'Product' }, { submit: { name: 'Mug', 'offers.price': '$1,299', 'offers.priceCurrency': 'USD' }, fails: 'digits with a point' }] },
  { item: 0, then: [{ pick: 'FAQ' }, { submit: { faq: 'Why?' }, fails: 'Each question needs' }] },
  { item: 0, then: [{ pick: 'Breadcrumb' }, { submit: { trail: 'Home https://a.example/\nOld Books https://a.example/b' } }, { enter: true, copies: /"position": 2,\s+"name": "Old Books",\s+"item": "https:\/\/a\.example\/b"/ }] },
  { item: 0, then: [{ pick: 'Breadcrumb' }, { submit: { trail: 'Home' }, fails: 'Write “Home” as' }] },
  { item: 0, then: [{ pick: 'Event' }, { submit: { name: 'x' }, shows: 'Starts: Required' }] },
]
