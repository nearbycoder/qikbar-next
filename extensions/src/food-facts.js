const FIELDS = 'fields=code,product_name,brands,quantity,nutriments,nutriscore_grade,nova_group'
const ROWS = { Energy: 'energy-kcal', Fat: 'fat', 'Saturated fat': 'saturated-fat', Carbohydrates: 'carbohydrates', Sugars: 'sugars', Fiber: 'fiber', Protein: 'proteins', Salt: 'salt' }

async function get(url, signal) {
  const res = await fetch(url, { signal })
  if (res.status === 404) return {}
  if (!res.ok) throw new Error('Open Food Facts is not answering. Try again in a minute.')
  return res.json()
}

export default {
  id: 'food-facts',
  title: 'Food Facts',
  about: 'Calories and nutrients of packaged food, by name or barcode.',
  icon: 'food',
  tags: ['Live'],
  items: [
    {
      title: 'Look Up Food',
      keywords: ['nutrition', 'calories', 'barcode', 'sugar', 'protein', 'nutri-score', 'product'],
      run: () => ({
        title: 'Open Food Facts',
        placeholder: 'Product or barcode',
        empty: 'Type a product, a brand or the digits of a barcode',
        split: true,
        wait: 500,
        async list(query, { signal }) {
          const q = query.trim()
          if (!q) return []
          const products = /^\d{8,14}$/.test(q)
            ? [(await get(`https://world.openfoodfacts.org/api/v2/product/${q}?${FIELDS}`, signal)).product]
            : (await get(`https://search.openfoodfacts.org/search?page_size=25&${FIELDS}&q=${encodeURIComponent(q)}`, signal)).hits
          return products.filter((p) => p?.product_name).map((p) => {
            const value = (key) => p.nutriments?.[key + '_100g']
            const kcal = value('energy-kcal')
            const table = Object.entries(ROWS).filter(([, key]) => value(key) != null).map(([name, key], i) => `| ${name} | ${+value(key).toFixed(i ? 1 : 0)} ${key === 'energy-kcal' ? 'kcal' : 'g'} |`)
            // One service sends brands as a list with a language in front, the other as text.
            const brand = [p.brands ?? []].flat().map((b) => b.replace(/^xx:/, '')).join(', ')
            const score = /^[a-e]$/.test(p.nutriscore_grade) ? `Nutri-Score ${p.nutriscore_grade.toUpperCase()}. ` : ''
            return {
              id: p.code,
              title: p.product_name,
              subtitle: [brand, p.quantity].filter(Boolean).join(', '),
              icon: 'food',
              hint: kcal == null ? '' : `${Math.round(kcal)} kcal`,
              href: `https://world.openfoodfacts.org/product/${p.code}`,
              detail: `# ${p.product_name}\n\n${score}${p.nova_group ? `Processing (NOVA): ${p.nova_group} of 4.` : ''}\n\n${table[0] ? `| | In 100 g or ml |\n| --- | ---: |\n${table.join('\n')}` : 'No nutrition facts yet.'}\n\nEntered by volunteers. The label decides, above all for allergies.`,
            }
          })
        },
      }),
    },
  ],
}

export const demo = 'nutrition calories'
export const live = ['https://search.openfoodfacts.org/search?page_size=1&fields=code&q=nutella', 'https://world.openfoodfacts.org/api/v2/product/3017620422003?fields=code']

const nutella = { code: '3017620422003', product_name: 'Nutella', brands: 'Ferrero, Nutella', quantity: '400 g', nutriscore_grade: 'e', nova_group: 4, nutriments: { 'energy-kcal_100g': 539, fat_100g: 30.9, sugars_100g: 56.3, proteins_100g: 6.3, salt_100g: 0.107, fiber_100g: 0 } }
const mock = {
  'https://search.openfoodfacts.org/search?page_size=25&fields=code,product_name,brands,quantity,nutriments,nutriscore_grade,nova_group&q=nut%20spread': { hits: [{ ...nutella, brands: ['xx:Nutella'] }, { code: '1', product_name: 'Plain', nutriscore_grade: 'unknown' }, { code: '2' }] },
  'https://search.openfoodfacts.org/': { hits: [] },
  'https://world.openfoodfacts.org/api/v2/product/3017620422003': { product: nutella },
  'https://world.openfoodfacts.org/': 404,
}
const food = (code, product_name, quantity, kcal, more) => ({ code, product_name, quantity, nutriments: { 'energy-kcal_100g': kcal, ...more } })
const oats = /* @__PURE__ */ (() => [
  { ...food('10000001', 'Rolled oats', '500 g', 372, { fat_100g: 7, 'saturated-fat_100g': 1.3, carbohydrates_100g: 58.7, sugars_100g: 0.7, fiber_100g: 10, proteins_100g: 13.5 }), nutriscore_grade: 'a', nova_group: 1 },
  food('10000002', 'Oat drink', '1 l', 46), food('10000003', 'Oat bran', '400 g', 338), food('10000004', 'Oat cookies with raisins', '225 g', 451), food('10000005', 'Honey oat granola', '375 g', 437),
])()
export const tests = [
  {
    mock, item: 0, rows: 0, shows: 'digits of a barcode',
    then: [
      { type: 'nut spread', rows: 2, shows: ['Nutella, 400 g', '539 kcal', 'Nutri-Score E. Processing (NOVA): 4 of 4.', '| Energy | 539 kcal |\n| Fat | 30.9 g |\n| Sugars | 56.3 g |\n| Fiber | 0 g |\n| Protein | 6.3 g |\n| Salt | 0.1 g |', 'above all for allergies'] },
      { select: 'Plain', shows: 'No nutrition facts yet.', hides: 'Nutri-Score' },
      { pick: 0, opens: 'https://world.openfoodfacts.org/product/3017620422003' },
    ],
  },
  { mock, item: 0, type: '3017620422003', rows: 1, shows: 'Ferrero, Nutella' },
  { mock, item: 0, type: '12345678', rows: 0 },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'x', fails: 'Open Food Facts is not answering' },
  {
    mock: { 'https://search.openfoodfacts.org/': { hits: oats } },
    item: 0, type: 'oats', rows: 5, first: 'Rolled oats', shows: ['372 kcal', 'Nutri-Score A. Processing (NOVA): 1 of 4.'], preview: true,
  },
]
