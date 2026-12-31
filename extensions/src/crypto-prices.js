const cache = {}
/** The 250 largest coins. Asking again within a minute reuses the last answer. */
async function load(currency, signal) {
  if (cache[currency]?.until > Date.now()) return cache[currency].coins
  const res = await fetch(`https://api.coingecko.com/api/v3/coins/markets?per_page=250&vs_currency=${currency}`, { signal })
  if (!res.ok) throw new Error('CoinGecko is not answering. It allows a few requests a minute.')
  cache[currency] = { coins: await res.json(), until: Date.now() + 6e4 }
  return cache[currency].coins
}

export default {
  id: 'crypto-prices',
  title: 'Crypto Prices',
  about: 'Prices of the 250 largest cryptocurrencies and how they moved in a day.',
  icon: 'chart',
  tags: ['Live'],
  prefs: [{ name: 'currency', label: 'Prices in', type: 'select', value: 'usd', options: ['usd', 'eur', 'gbp', 'jpy', 'cad', 'aud', 'chf', 'inr'] }],
  items: [
    {
      title: 'Show Crypto Prices',
      keywords: ['bitcoin', 'btc', 'ethereum', 'eth', 'coin'],
      run: ({ prefs: { currency } }) => ({
        title: 'Crypto Prices',
        placeholder: 'Coin or symbol',
        empty: 'Not among the 250 largest coins',
        filter: true,
        async list(_, { signal }) {
          const money = (n, options) => n.toLocaleString(undefined, { style: 'currency', currency, ...options })
          return (await load(currency, signal)).filter((c) => c.current_price != null).map((c) => {
            const change = c.price_change_percentage_24h ?? 0
            return {
              id: c.id,
              section: 'Powered by CoinGecko',
              title: c.name,
              subtitle: `${c.symbol.toUpperCase()}, ${change < 0 ? '▼' : '▲'} ${Math.abs(change).toFixed(1)}% in 24 hours, worth ${money(c.market_cap, { notation: 'compact' })}`,
              icon: c.image,
              hint: money(c.current_price, c.current_price < 1 ? { maximumSignificantDigits: 4 } : {}),
              copy: String(c.current_price),
              actions: [{ title: 'Open on CoinGecko', icon: 'external', run: (ctx) => ctx.go(`https://www.coingecko.com/en/coins/${c.id}`) }],
            }
          })
        },
      }),
    },
  ],
}

export const demo = 'crypto prices'
export const live = 'https://api.coingecko.com/api/v3/coins/markets?per_page=1&vs_currency=usd'
export const net = ['api.coingecko.com', 'coin-images.coingecko.com']

const coin = (id, symbol, name, price, change, cap) => ({ id, symbol, name, image: `https://coin-images.coingecko.com/${id}.png`, current_price: price, price_change_percentage_24h: change, market_cap: cap })
const mock = {
  'https://api.coingecko.com/api/v3/coins/markets?per_page=250&vs_currency=usd': [coin('bitcoin', 'btc', 'Bitcoin', 49064, 1.35318, 987390763353), coin('pepe', 'pepe', 'Pepe', 0.0000041234, -2.04, 1700000000), coin('gone', 'x', 'Gone', null, null, 0)],
  'https://api.coingecko.com/api/v3/coins/markets?per_page=250&vs_currency=eur': [coin('bitcoin', 'btc', 'Bitcoin', 46352.5, null, 1e12)],
}
const coins = {
  'https://api.coingecko.com/': [
    coin('bitcoin', 'btc', 'Bitcoin', 96420, 1.84, 1.927e12), coin('ethereum', 'eth', 'Ethereum', 3331.52, -0.92, 4.02e11), coin('ripple', 'xrp', 'XRP', 2.09, 0.41, 1.27e11),
    coin('solana', 'sol', 'Solana', 142.35, 3.27, 8.05e10), coin('dogecoin', 'doge', 'Dogecoin', 0.1407, -1.63, 2.37e10), coin('cardano', 'ada', 'Cardano', 0.3921, 0.78, 1.41e10),
  ],
}
export const tests = [
  {
    mock, item: 0, rows: 2, shows: ['Powered by CoinGecko', 'BTC, ▲ 1.4% in 24 hours, worth $987B', '$49,064.00', 'PEPE, ▼ 2.0%', '$0.000004123'],
    then: [{ type: 'btc', rows: 1 }, { pick: 0, copies: '49064' }, { item: 0, rows: 2, check: ({ requests }) => requests.length === 1 }],
  },
  { mock, prefs: { currency: 'eur' }, item: 0, shows: ['€46,352.50', '▲ 0.0%'], then: { action: 'CoinGecko', opens: 'https://www.coingecko.com/en/coins/bitcoin' } },
  { mock, item: 0, type: 'zzz', rows: 0, shows: 'Not among' },
  { mock: { 'https:': 429 }, item: 0, fails: 'a few requests a minute' },
  { mock: coins, item: 0, rows: 6, first: 'Bitcoin', shows: 'ETH, ▼ 0.9% in 24 hours, worth $402B', preview: true },
]
