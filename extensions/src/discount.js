const money = (v) => v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'tag', copy: title })

/** `25% off 80`, several discounts in a row, or two prices: `was 80 now 60`. */
function rows(query) {
  const text = query.replace(/,(?=\d{3}(\D|$))/g, '').replace(/(\d),(\d)/g, '$1.$2')
  const off = [...text.matchAll(/(\d*\.?\d+)\s*%/g)].map((m) => +m[1])
  const [price, now] = (text.replace(/\d*\.?\d+\s*%/g, '').match(/\d*\.?\d+/g) ?? []).map(Number)
  if (!(price > 0) || (!off.length && now === undefined)) return []
  if (off.some((p) => p > 100)) throw new Error('A discount can’t be more than 100%')
  const pay = off.length ? off.reduce((v, p) => v * (1 - p / 100), price) : now
  if (pay > price) throw new Error('Type the old price first, then the new one')
  const saved = `${+(100 - (100 * pay) / price).toFixed(1)}%`
  const list = [row('You pay', money(pay)), row('You save', money(price - pay), off.length > 1 ? `${saved} in all` : undefined)]
  return off.length ? list : [row('Discount', saved), list[1]]
}

export default {
  id: 'discount',
  title: 'Discount Calculator',
  about: 'The price after one or more discounts, or the discount between two prices.',
  icon: 'tag',
  tags: ['Money'],
  items: [
    {
      title: 'Discount Calculator',
      keywords: ['sale', 'percent off', 'price', 'save', 'coupon', 'reduction'],
      run: () => ({ title: 'Discount Calculator', placeholder: '25% off 80, or 80 60', empty: 'Type 25% off 80, 80 30% 10% for two discounts, or an old and a new price', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Discount', match: /^(\d+(\.\d+)?% off \D?\d[\d.,]*|was \D?\d[\d.,]*,? now \D?\d[\d.,]*)$/i, top: true, search: rows }],
}

export const demo = '25% off 80'
export const tests = [
  { query: '25% off 80', rows: 2, first: '60.00', shows: '20.00', then: { pick: 0, copies: '60.00' } },
  { query: '25% off 49,99', first: '37.49' },
  { query: 'was $80 now $60', first: '25%', shows: ['Discount', '20.00'] },
  { item: 0, type: '1,200 30% 10%', first: '756.00', shows: ['444.00', '37% in all'] },
  { item: 0, type: '80 80', first: '0%' },
  { item: 0, type: '60 80', fails: 'old price first' },
  { item: 0, type: '120% off 80', fails: 'more than 100%' },
  { item: 0, type: '80', rows: 0, shows: 'Type 25% off 80' },
  { query: '25% off everything', rows: 0 },
]
