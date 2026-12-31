/** Size in the first unit of each kind, and the unit the price is shown in. US gallons, quarts, pints and fluid ounces. */
const UNITS = { g: ['w', 1, 'kg'], kg: ['w', 1000, 'kg'], oz: ['w', 28.349523125, 'oz'], lb: ['w', 453.59237, 'lb'], ml: ['v', 1, 'l'], cl: ['v', 10, 'l'], l: ['v', 1000, 'l'], floz: ['v', 29.5735295625, 'floz'], pt: ['v', 473.176473, 'pt'], qt: ['v', 946.352946, 'qt'], gal: ['v', 3785.411784, 'gal'], '': ['n', 1, ''] }
const PACK = /^[$€£]?(\d+(?:\.\d+)?) *(?: |for|per|\/|:) *(?:(\d+) ?x ?)?(\d+(?:\.\d+)?) ?(kg|g|oz|lb|ml|cl|l|fl ?oz|pt|qt|gal|)s?(?: ?(?:pcs|pieces|pack))?$/i

const packs = (text) =>
  text
    .replace(/(\d),(\d)/g, '$1.$2')
    .split(/\s+vs?\b\.?|[,;]/i)
    .map((t) => t.trim())
    // A price without a size is still being typed.
    .filter((t) => !/^[$€£]?[\d.]*$/.test(t))
    .map((pack) => {
      const [, price, count = 1, size, unit] = pack.match(PACK) ?? []
      if (!+size || !+count) throw new Error(`“${pack}” is not a price and a size. Type it like 3.99 500g or 5.40 6x330ml.`)
      const [kind, factor, shown] = UNITS[unit.toLowerCase().replace(' ', '')]
      return { pack, price: +price, amount: count * size * factor, kind, shown }
    })

function rows(text) {
  const all = packs(text)
  if (all.some((p) => p.kind !== all[0].kind)) throw new Error('Compare weights with weights and volumes with volumes')
  // Every price is per the unit of the first pack.
  const { shown } = all[0] ?? {}
  const cost = (p) => (p.price / p.amount) * UNITS[shown][1]
  const best = Math.min(...all.map(cost))
  return all.sort((a, b) => cost(a) - cost(b)).map((p, i) => {
    const each = `${cost(p).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: cost(p) < 1 ? 4 : 2 })} per ${shown === 'floz' ? 'fl oz' : shown || 'piece'}`
    const more = best && (cost(p) / best - 1) * 100
    return {
      id: String(i),
      title: p.pack,
      subtitle: each,
      hint: all.length < 2 ? undefined : more < 0.05 ? 'Cheapest' : `${more.toFixed(1)}% more`,
      icon: more < 0.05 ? 'check' : 'tag',
      copy: `${p.pack}: ${each}`,
    }
  })
}

export default {
  id: 'unit-price',
  title: 'Unit Price',
  about: 'Find out which pack is cheaper by weight, volume or piece.',
  icon: 'cart',
  tags: ['Money'],
  items: [
    {
      title: 'Compare Unit Prices',
      keywords: ['cheaper', 'pack', 'grocery', 'shopping', 'per kg', 'value', 'supermarket'],
      run: () => ({
        title: 'Unit Price',
        placeholder: '3.99 500g vs 5.49 750g',
        empty: 'Type a price and a size for each pack, such as 3.99 500g vs 5.49 750g',
        list: rows,
      }),
    },
  ],
}

export const demo = 'unit price'
export const tests = [
  { item: 0, type: '$3.99 500g vs $5.49 750g vs $9.75 1.5kg', rows: 3, first: '$9.75 1.5kg', shows: ['6.50 per kg', '7.98 per kg'], preview: true },
  { item: 0, rows: 0, shows: 'Type a price and a size', then: [{ type: '3.99 500g vs $5.49 750 g', rows: 2, first: '$5.49 750 g', shows: ['7.32 per kg', 'Cheapest', '7.98 per kg', '9.0% more'] }, { pick: 0, copies: '$5.49 750 g: 7.32 per kg' }] },
  { item: 0, type: '5.40 6x330ml, 1.20 for 500ml', first: '1.20 for 500ml', shows: ['2.40 per l', '2.73 per l', '13.6% more'] },
  { item: 0, type: '4 16oz vs 7 2lb', first: '7 2lb', shows: ['0.2188 per oz', '0.25 per oz'] },
  { item: 0, type: '1,20 500g vs', rows: 1, shows: '2.40 per kg', then: { type: '1,20 500g vs 2', rows: 1 } },
  { item: 0, type: '3 12 pcs vs 2.50 6 pieces', first: '3 12 pcs', shows: '66.7% more' },
  { item: 0, type: '1.28 16 fl oz', shows: '0.08 per fl oz' },
  { item: 0, type: '3.99/500g', shows: '7.98 per kg' },
  { item: 0, type: '555g', fails: 'is not a price and a size' },
  { item: 0, type: '3 for 12', shows: '0.25 per piece', hides: 'Cheapest' },
  { item: 0, type: '3 500g vs 2 1l', fails: 'Compare weights with weights' },
  { item: 0, type: 'cheap milk', fails: 'is not a price and a size' },
]
