async function get(query, signal) {
  const res = await fetch('https://en.wikibooks.org/w/api.php?format=json&formatversion=2&origin=*&' + query, { signal })
  if (!res.ok) throw new Error('Wikibooks is not answering. Try again in a minute.')
  return res.json()
}

const text = (el) => el.textContent.trim().replace(/\s+/g, ' ')

/** The text of a list item without the lists inside it. */
const own = (li) => [...li.childNodes].filter((n) => !/^[UO]L$/.test(n.nodeName)).map((n) => n.textContent).join('').trim().replace(/\s+/g, ' ')

/** The page as Markdown, and the lines of the part called “Ingredients”. */
function read(html) {
  const page = new DOMParser().parseFromString(html, 'text/html')
  for (const el of page.querySelectorAll('style, sup.reference')) el.remove()
  const needs = []
  const out = []
  let part = ''
  for (const el of page.querySelector('.mw-parser-output')?.children ?? []) {
    const head = el.matches('h2, h3, h4') ? el : el.querySelector(':scope > h2, :scope > h3, :scope > h4')
    if (head) {
      if (head.matches('h2')) part = text(head)
      out.push(`${head.matches('h2') ? '##' : '###'} ${text(head)}`)
    } else if (el.matches('ul, ol') || (part && el.matches('table'))) {
      // Tables above the first heading are about servings and nutrition.
      const lines = [...el.querySelectorAll('li, tr:has(td)')].map((x) => (x.cells ? [...x.cells].map(text).filter(Boolean).join(' ') : own(x))).filter(Boolean)
      if (/^ingredients/i.test(part)) needs.push(...lines)
      out.push(lines.map((line, i) => (el.matches('ol') ? `${i + 1}. ` : '- ') + line).join('\n'))
    } else if (el.matches('p, dl') && text(el) && !/^Cookbook \|/.test(text(el))) out.push(text(el))
  }
  return { needs, markdown: out.join('\n\n') }
}

async function open(title, signal) {
  const { needs, markdown } = read((await get(`action=parse&prop=text&disableeditsection=1&page=${encodeURIComponent(title)}`, signal)).parse.text)
  const name = title.replace('Cookbook:', '')
  const link = 'https://en.wikibooks.org/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'))
  return {
    title: name,
    detail: `# ${name}\n\n${markdown}`,
    meta: [{ label: 'Source', value: 'Wikibooks, CC BY-SA 4.0', href: link }],
    copy: needs.join('\n') || link,
    actions: [{ title: 'Open on Wikibooks', icon: 'external', run: (ctx) => ctx.go(link) }],
  }
}

export default {
  id: 'recipes',
  title: 'Recipes',
  about: 'Find a dish in the Wikibooks Cookbook, and copy its ingredients.',
  icon: 'food',
  tags: ['Live'],
  items: [
    {
      title: 'Find a Recipe',
      keywords: ['cooking', 'meal', 'dinner', 'food', 'cookbook'],
      run: () => ({
        title: 'Wikibooks Cookbook',
        placeholder: 'Dish or ingredient',
        empty: 'Type a dish, such as lasagne, or an ingredient, such as salmon',
        wait: 400,
        async list(query, { signal }) {
          if (!query.trim()) return []
          const { query: found } = await get(`action=query&list=search&srnamespace=102&srlimit=30&srprop=&srsearch=${encodeURIComponent(query.trim() + ' incategory:Recipes')}`, signal)
          return found.search.map((r) => ({ id: r.title, title: r.title.replace('Cookbook:', ''), run: (ctx) => open(r.title, ctx.signal) }))
        },
      }),
    },
  ],
}

export const demo = 'find a recipe'
export const live = 'https://en.wikibooks.org/w/api.php?format=json&origin=*&action=query&list=search&srnamespace=102&srlimit=1&srsearch=lasagne'

const html = `<div class="mw-parser-output"><style>.a{}</style><table class="infobox"><tbody><tr><th>Servings</th><td>2</td></tr></tbody></table>
<p><a>Cookbook</a> | <a>Recipes</a></p><p>A quick
dish.<sup class="reference">[1]</sup></p>
<div class="mw-heading mw-heading2"><h2>Ingredients</h2></div><div class="mw-heading mw-heading3"><h3>Sauce</h3></div>
<ul><li>1 <a>tbsp</a> oil</li><li>Herbs<ul><li>dill</li></ul></li></ul>
<table><tbody><tr><th>Ingredient</th><th>Weight</th></tr><tr><td>Flour</td><td>300 g</td></tr></tbody></table>
<div class="mw-heading mw-heading2"><h2>Procedure</h2></div><ol><li>Heat the oil.</li><li>Serve.</li></ol></div>`
const mock = {
  '/list=search.+&srsearch=salmon%20incategory/': { query: { search: [{ title: 'Cookbook:Salmon Spaghetti' }, { title: 'Cookbook:Plain' }] } },
  '/list=search/': { query: { search: [] } },
  '/action=parse.+&page=Cookbook%3ASalmon%20Spaghetti$/': { parse: { text: html } },
  '/action=parse.+&page=Cookbook%3APlain$/': { parse: { text: '<div class="mw-parser-output"><p>Boil an egg.</p></div>' } },
}
export const tests = [
  {
    mock, item: 0, rows: 0, shows: 'such as lasagne',
    then: [
      { type: 'salmon', rows: 2, first: 'Salmon Spaghetti' },
      { pick: 0, shows: ['# Salmon Spaghetti\n\nA quick dish.\n\n## Ingredients\n\n### Sauce\n\n- 1 tbsp oil\n- Herbs\n- dill\n\n- Flour 300 g\n\n## Procedure\n\n1. Heat the oil.\n2. Serve.', 'CC BY-SA 4.0'] },
      { enter: true, copies: '1 tbsp oil\nHerbs\ndill\nFlour 300 g' },
    ],
  },
  { mock, item: 0, type: 'salmon', pick: 1, then: { action: 'Open on Wikibooks', opens: 'https://en.wikibooks.org/wiki/Cookbook%3APlain' } },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'x', fails: 'Wikibooks is not answering' },
  {
    mock: {
      '/list=search/': { query: { search: [{ title: 'Cookbook:Banana Pancakes' }] } },
      '/action=parse/': { parse: { text: '<div class="mw-parser-output"><p>Soft pancakes for two, ready in 20 minutes.</p><h2>Ingredients</h2><ul><li>2 ripe bananas</li><li>2 eggs</li><li>100 g flour</li><li>150 ml milk</li><li>Butter for the pan</li></ul><h2>Procedure</h2><ol><li>Mash the bananas and beat in the eggs.</li><li>Stir in the flour and the milk.</li><li>Fry small pancakes in butter, 2 minutes on each side.</li></ol></div>' } },
    },
    item: 0, type: 'pancakes', then: [{ pick: 0, shows: '- 2 ripe bananas' }, { enter: true, preview: true, copies: /^2 ripe bananas\n2 eggs\n/ }],
  },
]
