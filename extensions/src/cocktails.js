async function get(query, signal) {
  const res = await fetch('https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&' + query, { signal })
  if (!res.ok) throw new Error('Wikipedia is not answering. Try again in a minute.')
  return res.json()
}

/** Articles with a box about a drink. Brands have that box too, but no list of ingredients. */
async function find(words, sort, signal) {
  const search = encodeURIComponent(`${words} hastemplate:"Infobox drink" insource:"ingredients"`)
  const { query } = await get(`action=query&generator=search&gsrlimit=20&gsrsort=${sort}&prop=revisions%7Cdescription&rvprop=content&rvslots=main&rvsection=0&gsrsearch=${search}`, signal)
  return (query?.pages ?? []).filter((p) => /\|\s*ingredients\s*=\s*\{\{/i.test(p.revisions?.[0].slots.main.content)).sort((a, b) => a.index - b.index)
}

const name = (title) => title.replace(/ \((cocktail|drink)\)$/, '')
/** "45 ml" gets its ounces: a US fluid ounce is 29.57 ml. */
const ounces = (text) =>
  /oz|tsp/i.test(text) ? text : text.replace(/^(\d[\d.]*)(?:[–-](\d[\d.]*))?\s*([mc])l\b/i, (all, a, b, unit) => `${all} (${[a, b].filter(Boolean).map((n) => +((n * (unit.toLowerCase() === 'c' ? 10 : 1)) / 29.57).toFixed(1)).join('–')} oz)`)

async function show(title, signal) {
  const { parse } = await get(`action=parse&section=0&prop=text&disableeditsection=1&page=${encodeURIComponent(title)}`, signal)
  const box = {}
  const page = new DOMParser().parseFromString(parse.text, 'text/html')
  for (const el of page.querySelectorAll('style, sup.reference, [style*="display:none"]')) el.remove()
  const text = (el) => el.textContent.trim().replace(/\s+/g, ' ')
  for (const row of page.querySelectorAll('.infobox tr')) {
    const [label, cell] = [row.querySelector('th'), row.querySelector('td')]
    if (label && cell) box[text(label)] ??= cell
  }
  const needs = box.Ingredients
  if (!needs) throw new Error('This article has no recipe any more. Try another drink.')
  const parts = needs.querySelector('li') ? [...needs.querySelectorAll('li')].map(text) : [text(needs)]
  const list = parts.filter(Boolean).map(ounces)
  const link = 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'))
  return {
    title: name(title),
    detail: `# ${name(title)}\n\n${list.map((n) => `- ${n}`).join('\n')}\n\n${box.Preparation ? text(box.Preparation) : 'The article does not say how to mix it.'}`,
    meta: [
      ...Object.entries({ Glass: 'Standard drinkware', Garnish: 'Standard garnish', Served: 'Served' }).filter(([, key]) => box[key]).map(([label, key]) => ({ label, value: text(box[key]) })),
      { label: 'Source', value: 'Wikipedia, CC BY-SA 4.0', href: link },
    ],
    copy: `${name(title)}\n${list.join('\n')}`,
  }
}

export default {
  id: 'cocktails',
  title: 'Cocktails',
  about: 'Look up how to mix a drink, with the recipe from Wikipedia.',
  icon: '🍸',
  tags: ['Live'],
  items: [
    {
      title: 'Find a Cocktail',
      keywords: ['drink', 'recipe', 'bar', 'mix', 'margarita', 'mojito'],
      run: () => ({
        title: 'Cocktails on Wikipedia',
        placeholder: 'Drink or ingredient',
        empty: 'Type a drink, such as margarita, or an ingredient, such as gin',
        wait: 400,
        list: async (query, { signal }) =>
          query.trim() ? (await find(query.trim(), 'relevance', signal)).map((p) => ({ id: String(p.pageid), title: name(p.title), subtitle: p.description, run: (ctx) => show(p.title, ctx.signal) })) : [],
      }),
    },
    {
      title: 'Random Cocktail',
      quiet: true,
      icon: 'dice',
      keywords: ['surprise', 'drink'],
      async run({ signal }) {
        const [pick] = await find('insource:"list of cocktails"', 'random', signal)
        if (!pick) throw new Error('No cocktail found. Try again.')
        return show(pick.title, signal)
      },
    },
  ],
}

export const demo = 'find a cocktail'
export const live = 'https://en.wikipedia.org/w/api.php?format=json&origin=*&action=query&list=search&srlimit=1&srsearch=margarita'

const page = (pageid, title, index, box) => ({ pageid, title, index, description: 'Type of drink', revisions: [{ slots: { main: { content: `{{Infobox drink\n| name = x\n| ingredients = ${box}\n}}` } } }] })
const rows = (all) => ({ parse: { text: `<style>.a{}</style><table class="infobox"><tbody><tr><td colspan="2">Picture</td></tr>${Object.entries(all).map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</tbody></table>` } })
const mock = {
  '/action=query.+&gsrsearch=russian%20hastemplate/': { query: { pages: [page(3, 'Russian Vodka', 1, '\n| prep ='), page(2, 'Black Russian', 3, '{{plainlist|* 50 ml vodka}}'), page(1, 'White Russian (cocktail)', 2, '{{plainlist|* 5 cl vodka}}')] } },
  '/action=query.+&gsrsort=random/': { query: { pages: [page(2, 'Black Russian', 1, '{{ubl|vodka}}')] } },
  '/action=parse.+&page=White%20Russian%20\\(cocktail\\)$/': rows({
    Type: 'Cocktail',
    Ingredients: '<ul><li>5&nbsp;cl <a href="/wiki/Vodka">vodka</a><sup class="reference">[1]</sup></li><li>10–15 ml syrup</li><li>60 mL (2.0 US fl oz) cream</li><li>2 tsp (10 ml) sugar</li></ul>',
    'Standard drinkware': 'Old fashioned glass<span style="display:none">1</span>',
    Preparation: 'Pour and stir.',
  }),
  '/action=parse.+&page=Black%20Russian$/': rows({ Ingredients: 'Vodka and coffee liqueur' }),
  'https://en.wikipedia.org/': {},
}
export const tests = [
  {
    // 50 ÷ 29.57 = 1.69, 10 ÷ 29.57 = 0.34 and 15 ÷ 29.57 = 0.51.
    mock, item: 0, rows: 0, shows: 'such as margarita',
    then: [
      { type: 'russian', rows: 2, first: 'White Russian', hides: 'Russian Vodka' },
      { pick: 0, shows: ['# White Russian\n\n- 5 cl (1.7 oz) vodka\n- 10–15 ml (0.3–0.5 oz) syrup\n- 60 mL (2.0 US fl oz) cream\n- 2 tsp (10 ml) sugar\n\nPour and stir.', 'Old fashioned glass', 'CC BY-SA 4.0'], hides: ['[1]', 'glass1'] },
      { enter: true, copies: /^White Russian\n5 cl \(1\.7 oz\) vodka\n/ },
    ],
  },
  { mock, item: 1, shows: ['# Black Russian\n\n- Vodka and coffee liqueur', 'does not say how'] },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'x', fails: 'Wikipedia is not answering' },
  {
    mock: {
      '/action=query.+&gsrsearch=margarita/': { query: { pages: [page(4, 'Margarita', 1, '{{plainlist|* 50 ml tequila}}')] } },
      '/action=parse.+&page=Margarita$/': rows({
        Ingredients: '<ul><li>50 ml tequila</li><li>20 ml triple sec</li><li>15 ml freshly squeezed lime juice</li></ul>',
        'Standard drinkware': 'Margarita glass',
        'Standard garnish': 'Slice of lime, salt on the rim',
        Preparation: 'Shake all ingredients with ice. Strain into a chilled cocktail glass with a salted rim.',
      }),
    },
    item: 0, type: 'margarita', pick: 0, shows: ['- 50 ml (1.7 oz) tequila', 'Margarita glass'],
    then: { enter: true, preview: true, copies: /^Margarita\n50 ml/ },
  },
]
