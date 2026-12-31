/** Reads 1,234.50 and 10,99. */
const number = (text) => +text.replace(/[$€£\s]|,(?=\d{3}(\D|$))/g, '').replace(',', '.')
const show = (n) => n.toLocaleString(undefined, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })

/** `gap` keeps charm prices just under the next round number. */
function rows(price) {
  const size = 10 ** Math.floor(Math.log10(price))
  const step = price < 10 ? 1 : price < 100 ? 10 : size / 10
  const round = Math.max(step, Math.round(price / step) * step)
  const whole = Math.max(1, Math.round(price))
  const first = (n) => String(n)[0]
  const ideas = [
    ['Charm price', whole - 0.01, 'Reads as cheaper. Good for everyday goods.'],
    ['Charm price, larger step', round - (step < 10 ? 0.01 : 1), first(Math.floor(round - 0.01)) < first(round) ? 'The first digit drops, which people notice most.' : 'Just below a round number.'],
    ['Round price', round, 'Feels like quality. Good for gifts and premium goods.'],
    ['Per day', (price * 12) / 365, `For a monthly price: ${price < 100 ? 'less than a coffee?' : 'a smaller number to weigh up.'}`],
    ['Yearly plan', price * 10, 'For a monthly price: “two months free”.'],
    ['High anchor', Math.round((price * 2.5) / step) * step, 'A larger plan shown first makes yours look reasonable.'],
  ]
  return ideas.map(([hint, n, subtitle]) => ({ id: hint, title: show(n), hint, subtitle, icon: 'tag', copy: String(+n.toFixed(2)) }))
}

export default {
  id: 'pricing-psychology',
  title: 'Price Ideas',
  about: 'Charm, round and per-day versions of a price, with when to use each.',
  icon: 'tag',
  tags: ['Money'],
  items: [
    {
      title: 'Price Ideas',
      keywords: ['pricing psychology', 'charm', '.99', 'round', 'anchor'],
      run: () => ({
        title: 'Price Ideas',
        placeholder: 'A price, such as 52',
        empty: 'Type the price you have in mind, such as 52',
        wait: 0,
        list(query) {
          const price = number(query)
          return price >= 1 && price < 1e12 ? rows(price) : []
        },
      }),
    },
  ],
}

export const demo = 'price ideas'
export const tests = [
  { item: 0, rows: 0, shows: 'Type the price', then: [{ type: '52', rows: 6, first: '51.99', shows: ['49\n', 'The first digit drops', '50\n', '1.71', '520', '130'] }, { pick: 1, copies: '49' }] },
  { item: 0, type: '$1,240', first: '1,239.99', hides: 'coffee', shows: ['1,199', 'Just below', '1,200', '12,400', '3,100'] },
  { item: 0, type: '7.40', first: '6.99', shows: ['7\n', '74', '19\n'] },
  { item: 0, type: '1', first: '0.99' },
  { item: 0, type: 'free', rows: 0 },
]
