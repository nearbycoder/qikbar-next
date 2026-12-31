const code = (value) => JSON.stringify(value, null, 2)

/** Rows for one JSON-LD value: a thing, a list of things, or a @graph of them. */
function things(value) {
  if (Array.isArray(value)) return value.flatMap(things)
  if (Array.isArray(value?.['@graph'])) return value['@graph'].flatMap(things)
  const type = [value?.['@type'] ?? 'No type'].flat().join(', ')
  return { title: type, subtitle: (['name', 'headline', 'url'].map((key) => value?.[key]).find((v) => typeof v === 'string') ?? '').slice(0, 150), hint: 'JSON-LD', icon: value?.['@type'] ? 'braces' : 'alert', detail: '```json\n' + code(value) + '\n```', copy: code(value) }
}

function rows() {
  const scripts = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((el) => {
    try {
      return things(JSON.parse(el.textContent))
    } catch (e) {
      return { title: 'Broken JSON-LD', subtitle: e.message, hint: 'JSON-LD', icon: 'alert', detail: `${e.message}\n\n\`\`\`json\n${el.textContent.trim()}\n\`\`\``, copy: el.textContent }
    }
  })
  const micro = [...document.querySelectorAll('[itemscope][itemtype]')].map((el) => {
    const props = [...el.querySelectorAll('[itemprop]')].filter((p) => p.parentElement.closest('[itemscope]') === el)
    const value = {}
    for (const p of props) {
      const name = p.getAttribute('itemprop')
      const v = p.hasAttribute('itemscope') ? '(another item)' : p.getAttribute('content') || p.href || p.src || p.dateTime || p.textContent.trim()
      // A recipe has many ingredients.
      value[name] = name in value ? [value[name], v].flat() : v
    }
    return { title: el.getAttribute('itemtype').split('/').pop(), subtitle: `${value.name ?? value.headline ?? ''}`, hint: 'Microdata', icon: 'tag', detail: '```json\n' + code(value) + '\n```', copy: code(value) }
  })
  return [...scripts, ...micro].map((row, i) => ({ id: String(i), ...row }))
}

export default {
  id: 'page-structured-data',
  title: 'Structured Data',
  about: 'Read the schema.org data of this page and find broken JSON-LD.',
  icon: 'braces',
  tags: ['Page'],
  items: [
    {
      title: 'Structured Data on This Page',
      keywords: ['json-ld', 'schema.org', 'microdata', 'rich results', 'seo', 'snippets', 'google'],
      run: () => ({
        title: 'Structured Data',
        empty: 'This page has no JSON-LD or microdata that matches',
        split: true,
        list: rows(),
        actions: [{ title: 'Test with Google', icon: 'external', run: (ctx) => ctx.go('https://search.google.com/test/rich-results?url=' + encodeURIComponent(location.href)) }],
      }),
    },
  ],
}

export const demo = 'structured data'

const html = `<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Article","headline":"Hello"},{"@type":["Person","Author"],"name":"Ann"}]}</script>
<script type="application/ld+json">[{"@type":"Product","name":{"@value":"Cup"},"url":"/cup"},{"name":"?"}]</script><script type="application/ld+json">{oops}</script>
<div itemscope itemtype="https://schema.org/Recipe"><h2 itemprop="name">Soup</h2><meta itemprop="yield" content="4"><i itemprop="food" content="onion">Onions</i><i itemprop="food">salt</i><div itemprop="author" itemscope itemtype="https://schema.org/Person"><b itemprop="name">Bo</b></div></div>`
export const tests = [
  {
    html: `<script type="application/ld+json">[{"@type":"Recipe","name":"Tomato Soup","totalTime":"PT35M","recipeYield":4,"aggregateRating":{"ratingValue":4.8,"ratingCount":127}},{"@type":"BreadcrumbList","name":"Recipes, Soups"},{"@type":"Organization","name":"Weeknight Kitchen"},{"@type":"WebSite","url":"https://kitchen.example/"}]</script>`,
    item: 0,
    rows: 4,
    first: 'Recipe',
    shows: ['Tomato Soup', '"ratingValue": 4.8'],
    preview: true,
  },
  {
    html,
    item: 0,
    rows: 7,
    first: 'Article',
    shows: ['Hello\nJSON-LD', 'Person, Author\nAnn', 'Product\n/cup', 'No type', 'Broken JSON-LD', 'Recipe\nSoup\nMicrodata', 'Person\nBo', '"headline": "Hello"'],
    then: { pick: 0, copies: '{\n  "@type": "Article",\n  "headline": "Hello"\n}' },
  },
  { html, item: 0, pick: 'Recipe', copies: '{\n  "name": "Soup",\n  "yield": "4",\n  "food": [\n    "onion",\n    "salt"\n  ],\n  "author": "(another item)"\n}' },
  { html, item: 0, select: 'Broken', shows: '{oops}', then: { action: 'Google', opens: 'https://search.google.com/test/rich-results?url=https%3A%2F%2Fsite.example%2Fpage' } },
  { item: 0, rows: 0, shows: 'no JSON-LD' },
]
